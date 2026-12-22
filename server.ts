import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import {
  UPLOAD_DIR,
  getDb,
  getSessionSecret,
  hydrateServices,
  logAdminActivity,
  logSms,
  pushNotification,
  sanitizeAdmin,
  sanitizeUser,
  saveDb,
} from './server/db';
import { hashPassword, hashValue, verifyPassword } from './server/seedData';
import {
  buildCompletionSms,
  calculateApplicationFees,
  calculateRemainingBalance,
  generateApplicationCode,
  isValidBdPhone,
  isValidOptionalEmail,
  isValidTransactionId,
  normalizeBdPhone,
} from './src/utils/pricing';
import type { ApplicationStatus, PaymentMethod, PaymentType } from './src/types';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = getSessionSecret();
const CUSTOMER_COOKIE = 'dsp_user_session';
const ADMIN_COOKIE = 'dsp_admin_session';

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'application/pdf': '.pdf',
};
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

// In-memory rate limiter for auth & OTP routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({
        error: 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
      });
    }
    bucket.count += 1;
    return next();
  };
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function signToken(payload: { sub: number; role: 'customer' | 'admin'; exp: number }): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string | undefined): { sub: number; role: 'customer' | 'admin'; exp: number } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.sub !== 'number' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function setSessionCookie(res: Response, name: string, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(name, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && process.env.FORCE_INSECURE_COOKIES !== 'true',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearSessionCookie(res: Response, name: string): void {
  res.clearCookie(name, { path: '/' });
}

interface AuthedRequest extends Request {
  customerId?: number;
  adminId?: number;
}

function getCustomerId(req: Request): number | null {
  const cookies = parseCookies(req.headers.cookie);
  const parsed = verifyToken(cookies[CUSTOMER_COOKIE]);
  if (!parsed || parsed.role !== 'customer') return null;
  return parsed.sub;
}

function getAdminId(req: Request): number | null {
  const cookies = parseCookies(req.headers.cookie);
  const parsed = verifyToken(cookies[ADMIN_COOKIE]);
  if (!parsed || parsed.role !== 'admin') return null;
  return parsed.sub;
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction) {
  const id = getCustomerId(req);
  if (!id) {
    return res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন।' });
  }
  const db = getDb();
  const user = db.users.find((u) => u.id === id);
  if (!user || !user.isActive) {
    clearSessionCookie(res, CUSTOMER_COOKIE);
    return res.status(401).json({ error: 'অ্যাকাউন্ট সক্রিয় নেই অথবা পাওয়া যায়নি।' });
  }
  req.customerId = id;
  return next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const id = getAdminId(req);
  if (!id) {
    return res.status(401).json({ error: 'অ্যাডমিন অনুমোদন প্রয়োজন।' });
  }
  const db = getDb();
  const admin = db.admins.find((a) => a.id === id);
  if (!admin) {
    clearSessionCookie(res, ADMIN_COOKIE);
    return res.status(401).json({ error: 'অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি।' });
  }
  req.adminId = id;
  return next();
}

function enrichApplication(db: ReturnType<typeof getDb>, app: ReturnType<typeof getDb>['applications'][number]) {
  const user = db.users.find((u) => u.id === app.userId);
  const service = db.services.find((s) => s.id === app.serviceId);
  return {
    ...app,
    userName: user?.fullName || 'গ্রাহক',
    userPhone: user?.phone || '',
    serviceNameBn: service?.nameBn || 'সেবা',
    serviceNameEn: service?.nameEn || 'Service',
    categoryId: service?.categoryId,
  };
}

function enrichPayment(db: ReturnType<typeof getDb>, p: ReturnType<typeof getDb>['payments'][number]) {
  const user = db.users.find((u) => u.id === p.userId);
  const app = db.applications.find((a) => a.id === p.applicationId);
  const service = app ? db.services.find((s) => s.id === app.serviceId) : undefined;
  return {
    ...p,
    userName: user?.fullName || 'গ্রাহক',
    userPhone: user?.phone || '',
    applicationCode: app?.applicationCode || '',
    serviceNameBn: service?.nameBn || '',
    serviceNameEn: service?.nameEn || '',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16mb' }));

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Same-origin CSRF protection for state-changing API routes
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const csrfHeader = req.headers['x-dsp-csrf'];
    const origin = req.headers.origin;
    if (csrfHeader === '1' || !origin) return next();
    try {
      const host = req.headers.host;
      if (host && new URL(origin).host === host) return next();
    } catch {
      // fall through
    }
    return res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে (CSRF)।' });
  });

  // ---------------- PUBLIC ROUTES ----------------

  app.get('/api/bootstrap', (req, res) => {
    const db = getDb();
    const customerId = getCustomerId(req);
    const adminId = getAdminId(req);
    const customer = customerId ? db.users.find((u) => u.id === customerId && u.isActive) : undefined;
    const admin = adminId ? db.admins.find((a) => a.id === adminId) : undefined;

    res.json({
      categories: db.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      services: hydrateServices(db, false),
      discount: db.discount,
      settings: {
        portalNameBn: db.settings.portalNameBn,
        portalNameEn: db.settings.portalNameEn,
        supportPhone: db.settings.supportPhone,
        supportEmail: db.settings.supportEmail,
        officeAddressBn: db.settings.officeAddressBn,
        officeAddressEn: db.settings.officeAddressEn,
        officeHoursBn: db.settings.officeHoursBn,
        officeHoursEn: db.settings.officeHoursEn,
        bkashMerchantLabel: db.settings.bkashMerchantLabel,
        bkashMerchantInstructionsBn: db.settings.bkashMerchantInstructionsBn,
        bkashMerchantInstructionsEn: db.settings.bkashMerchantInstructionsEn,
        bkashApiMode: db.settings.bkashApiMode,
        rocketMerchantLabel: db.settings.rocketMerchantLabel,
        rocketMerchantInstructionsBn: db.settings.rocketMerchantInstructionsBn,
        rocketMerchantInstructionsEn: db.settings.rocketMerchantInstructionsEn,
        rocketApiMode: db.settings.rocketApiMode,
      },
      user: customer ? sanitizeUser(customer) : null,
      admin: admin ? sanitizeAdmin(admin) : null,
    });
  });

  app.post('/api/contact', rateLimit('contact', 10, 60_000), (req, res) => {
    const name = String(req.body?.name || '').trim();
    const phone = normalizeBdPhone(String(req.body?.phone || ''));
    const email = String(req.body?.email || '').trim();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!name || !isValidBdPhone(phone) || !message) {
      return res.status(400).json({ error: 'নাম, সঠিক মোবাইল নম্বর এবং বার্তা আবশ্যক।' });
    }
    const db = getDb();
    db.contactMessages.unshift({
      id: ++db.meta.seqContact,
      name,
      phone,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    return res.status(201).json({ ok: true, message: 'আপনার বার্তা সফলভাবে গ্রহণ করা হয়েছে।' });
  });

  // ---------------- CUSTOMER AUTH ----------------

  app.post('/api/auth/request-otp', rateLimit('otp', 8, 60_000), (req, res) => {
    const phone = normalizeBdPhone(String(req.body?.phone || ''));
    const purpose = req.body?.purpose === 'reset' ? 'reset' : 'register';
    if (!isValidBdPhone(phone)) {
      return res.status(400).json({ error: 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
    }
    const db = getDb();
    if (purpose === 'register' && db.users.some((u) => u.phone === phone)) {
      return res.status(409).json({ error: 'এই মোবাইল নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে।' });
    }
    if (purpose === 'reset' && !db.users.some((u) => u.phone === phone)) {
      return res.status(404).json({ error: 'এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি।' });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    db.otps.unshift({
      id: ++db.meta.seqOtp,
      phone,
      purpose,
      codeHash: hashValue(`${phone}:${code}`),
      debugCode: code,
      expiresAt,
      consumed: false,
      attempts: 0,
    });
    logSms(db, {
      userId: null,
      applicationId: null,
      recipientPhone: phone,
      eventType: 'otp',
      message: `ডিজিটাল সেবা পোর্টাল যাচাইকরণ কোড (OTP): ${code}। এটি ৫ মিনিট কার্যকর থাকবে।`,
    });
    saveDb(db);

    const smsLiveConfigured = Boolean(db.settings.smsApiEndpoint && process.env.SMS_API_KEY);
    return res.json({
      ok: true,
      expiresAt,
      // Never leak OTP when live SMS gateway is configured
      sandboxOtp: smsLiveConfigured ? undefined : code,
    });
  });

  app.post('/api/auth/register', rateLimit('register', 10, 60_000), (req, res) => {
    const fullName = String(req.body?.fullName || '').trim();
    const phone = normalizeBdPhone(String(req.body?.phone || ''));
    const email = String(req.body?.email || '').trim();
    const password = String(req.body?.password || '');
    const otpCode = String(req.body?.otpCode || '').trim();
    const consentAccepted = Boolean(req.body?.consentAccepted);

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' });
    }
    if (!isValidBdPhone(phone)) {
      return res.status(400).json({ error: 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন।' });
    }
    if (!isValidOptionalEmail(email)) {
      return res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা লিখুন।' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }
    if (!consentAccepted) {
      return res.status(400).json({ error: 'গোপনীয়তা নীতি ও শর্তাবলীতে সম্মতি দিন।' });
    }

    const db = getDb();
    if (db.users.some((u) => u.phone === phone)) {
      return res.status(409).json({ error: 'এই মোবাইল নম্বরে ইতিমধ্যে অ্যাকাউন্ট আছে।' });
    }

    const otpRecord = db.otps.find((o) => o.phone === phone && o.purpose === 'register' && !o.consumed);
    if (!otpRecord || new Date(otpRecord.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: 'প্রথমে মোবাইল OTP যাচাই কোড সংগ্রহ করুন অথবা নতুন কোড নিন।' });
    }
    if (otpRecord.attempts >= 5) {
      return res.status(429).json({ error: 'অতিরিক্ত ভুল OTP। নতুন কোড সংগ্রহ করুন।' });
    }
    if (hashValue(`${phone}:${otpCode}`) !== otpRecord.codeHash) {
      otpRecord.attempts += 1;
      saveDb(db);
      return res.status(400).json({ error: 'ভুল OTP কোড দেওয়া হয়েছে।' });
    }

    otpRecord.consumed = true;
    const nowIso = new Date().toISOString();
    const user = {
      id: ++db.meta.seqUser,
      fullName,
      phone,
      email,
      passwordHash: hashPassword(password),
      phoneVerified: true,
      isActive: true,
      consentGivenAt: nowIso,
      createdAt: nowIso,
      firstOrderDiscountUsed: false,
    };
    db.users.push(user);
    pushNotification(
      db,
      user.id,
      'স্বাগতম! ৫০% ছাড় চালু হয়েছে',
      'Welcome! 50% First-Order Discount Ready',
      'আপনার প্রথম যোগ্য সেবা অর্ডারে ৫০% বিশেষ ছাড় প্রযোজ্য হবে।',
      'Your account is verified. Enjoy 50% off your first eligible service order.'
    );
    saveDb(db);

    const token = signToken({ sub: user.id, role: 'customer', exp: Date.now() + 7 * 86400000 });
    setSessionCookie(res, CUSTOMER_COOKIE, token);
    return res.status(201).json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', rateLimit('login', 12, 60_000), (req, res) => {
    const phone = normalizeBdPhone(String(req.body?.phone || ''));
    const password = String(req.body?.password || '');
    const db = getDb();
    const user = db.users.find((u) => u.phone === phone);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়।' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'আপনার অ্যাকাউন্ট সাময়িকভাবে নিষ্ক্রিয় করা হয়েছে।' });
    }
    const token = signToken({ sub: user.id, role: 'customer', exp: Date.now() + 7 * 86400000 });
    setSessionCookie(res, CUSTOMER_COOKIE, token);
    return res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/reset-password', rateLimit('reset', 8, 60_000), (req, res) => {
    const phone = normalizeBdPhone(String(req.body?.phone || ''));
    const otpCode = String(req.body?.otpCode || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }
    const db = getDb();
    const user = db.users.find((u) => u.phone === phone);
    if (!user) return res.status(404).json({ error: 'অ্যাকাউন্ট পাওয়া যায়নি।' });

    const otpRecord = db.otps.find((o) => o.phone === phone && o.purpose === 'reset' && !o.consumed);
    if (!otpRecord || new Date(otpRecord.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: 'বৈধ OTP কোড পাওয়া যায়নি।' });
    }
    if (hashValue(`${phone}:${otpCode}`) !== otpRecord.codeHash) {
      otpRecord.attempts += 1;
      saveDb(db);
      return res.status(400).json({ error: 'ভুল OTP কোড।' });
    }
    otpRecord.consumed = true;
    user.passwordHash = hashPassword(newPassword);
    saveDb(db);
    return res.json({ ok: true, message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে। এখন লগইন করুন।' });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res, CUSTOMER_COOKIE);
    res.json({ ok: true });
  });

  // ---------------- CUSTOMER PORTAL ----------------

  app.get('/api/customer/dashboard', requireCustomer, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.customerId)!;
    const myApps = db.applications
      .filter((a) => a.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((a) => enrichApplication(db, a));
    const myPayments = db.payments
      .filter((p) => p.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((p) => enrichPayment(db, p));
    const myNotifications = db.notifications
      .filter((n) => n.userId === user.id)
      .slice(0, 10);

    const paymentDue = myApps
      .filter((a) => a.status !== 'cancelled')
      .reduce((sum, a) => sum + a.remainingAmount, 0);

    res.json({
      user: sanitizeUser(user),
      stats: {
        totalApplications: myApps.length,
        pendingApplications: myApps.filter((a) =>
          ['pending_payment', 'payment_verification', 'additional_info_required'].includes(a.status)
        ).length,
        processingApplications: myApps.filter((a) =>
          ['application_received', 'processing'].includes(a.status)
        ).length,
        completedApplications: myApps.filter((a) => a.status === 'completed').length,
        paymentDue,
      },
      applications: myApps,
      payments: myPayments,
      notifications: myNotifications,
      discount: db.discount,
    });
  });

  app.put('/api/customer/profile', requireCustomer, (req: AuthedRequest, res) => {
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim();
    if (fullName.length < 2) return res.status(400).json({ error: 'পূর্ণ নাম লিখুন।' });
    if (!isValidOptionalEmail(email)) return res.status(400).json({ error: 'সঠিক ইমেইল দিন।' });

    const db = getDb();
    const user = db.users.find((u) => u.id === req.customerId)!;
    user.fullName = fullName;
    user.email = email;
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.delete('/api/customer/account', requireCustomer, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.customerId)!;
    user.isActive = false;
    user.fullName = 'মুছে ফেলা গ্রাহক';
    user.email = '';
    saveDb(db);
    clearSessionCookie(res, CUSTOMER_COOKIE);
    res.json({ ok: true });
  });

  app.post('/api/customer/applications', requireCustomer, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.customerId)!;
    const serviceId = Number(req.body?.serviceId);
    const service = db.services.find((s) => s.id === serviceId && s.isActive);
    if (!service) {
      return res.status(404).json({ error: 'নির্বাচিত সেবাটি পাওয়া যায়নি বা নিষ্ক্রিয় রয়েছে।' });
    }

    const consentAccepted = Boolean(req.body?.consentAccepted);
    if (!consentAccepted) {
      return res.status(400).json({ error: 'ব্যক্তিগত তথ্য প্রক্রিয়াকরণের সম্মতি আবশ্যক।' });
    }

    const formData: Record<string, string> = {};
    const fields = db.formFields.filter((f) => f.serviceId === service.id);
    const rawFormData = (req.body?.formData && typeof req.body.formData === 'object') ? req.body.formData : {};
    for (const field of fields) {
      const val = String(rawFormData[field.fieldKey] ?? '').trim();
      if (field.required && !val) {
        return res.status(400).json({ error: `"${field.labelBn}" ঘরটি পূরণ করা আবশ্যক।` });
      }
      formData[field.fieldKey] = val.slice(0, 1500);
    }

    // Strict server-side discount check — checks discountUsage history as well!
    const hasUsedBefore =
      user.firstOrderDiscountUsed || db.discountUsage.some((d) => d.userId === user.id);

    const fees = calculateApplicationFees({
      regularFee: service.regularFee,
      serviceDiscountEligible: service.discountEligible,
      globalDiscountActive: db.discount.isActive,
      globalDiscountPercent: db.discount.percent,
      userHasUsedDiscount: hasUsedBefore,
      advanceAmount: db.discount.advanceAmount,
    });

    const appId = ++db.meta.seqApplication;
    const applicationCode = generateApplicationCode(appId, 2026);
    const nowIso = new Date().toISOString();

    // Save uploaded documents securely (outside static public directory)
    const rawDocs = Array.isArray(req.body?.documents) ? req.body.documents.slice(0, 5) : [];
    const savedDocs = [];
    for (const doc of rawDocs) {
      const originalName = String(doc?.name || 'document').replace(/[^\w.\-()\s\u0980-\u09FF]/g, '_').slice(0, 120);
      const mimeType = String(doc?.mimeType || '').toLowerCase();
      const base64Data = String(doc?.dataBase64 || '');
      const ext = ALLOWED_MIME[mimeType];
      if (!ext || !base64Data) continue;

      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const buf = Buffer.from(cleanBase64, 'base64');
      if (buf.length === 0 || buf.length > MAX_FILE_BYTES) {
        return res.status(400).json({ error: 'প্রতিটি ফাইলের সর্বোচ্চ আকার ৫ MB হতে পারবে (JPG, PNG, PDF)।' });
      }

      const docId = ++db.meta.seqDocument;
      const storedFilename = `${applicationCode}_${docId}_${crypto.randomBytes(6).toString('hex')}${ext}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, storedFilename), buf);
      savedDocs.push({
        id: docId,
        applicationId: appId,
        originalName,
        mimeType,
        sizeBytes: buf.length,
        uploadedAt: nowIso,
        url: `/api/documents/${docId}?file=${storedFilename}`,
      });
    }

    const newApp = {
      id: appId,
      applicationCode,
      userId: user.id,
      serviceId: service.id,
      formData,
      originalFee: fees.originalFee,
      discountPercent: fees.discountPercent,
      discountAmount: fees.discountAmount,
      finalFee: fees.finalFee,
      advanceRequired: fees.advanceRequired,
      paidAmount: 0,
      remainingAmount: fees.finalFee,
      status: 'pending_payment' as ApplicationStatus,
      customerNotes: String(req.body?.customerNotes || '').trim().slice(0, 1000),
      adminNotes: '',
      infoRequestMessage: '',
      consentAccepted: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      documents: savedDocs,
    };

    db.applications.unshift(newApp);

    // Immediately lock first-order discount upon creating discounted order (prevents cancel-and-reapply abuse!)
    if (fees.discountEligible && fees.discountAmount > 0) {
      user.firstOrderDiscountUsed = true;
      db.discountUsage.unshift({
        id: ++db.meta.seqDiscountUsage,
        userId: user.id,
        applicationId: appId,
        discountAmount: fees.discountAmount,
        usedAt: nowIso,
      });
    }

    // Optional immediate advance payment submission
    const paymentMethod = req.body?.paymentMethod as PaymentMethod | undefined;
    const transactionId = String(req.body?.transactionId || '').trim().toUpperCase();
    const senderNumber = normalizeBdPhone(String(req.body?.senderNumber || ''));

    if (paymentMethod && ['bkash', 'rocket'].includes(paymentMethod) && transactionId) {
      if (!isValidTransactionId(transactionId)) {
        return res.status(400).json({ error: 'সঠিক Transaction ID (TrxID) লিখুন (৬–২০ অক্ষর বা সংখ্যা)।' });
      }
      if (db.payments.some((p) => p.transactionId.toUpperCase() === transactionId)) {
        return res.status(409).json({ error: 'এই Transaction ID টি ইতিমধ্যে ব্যবহৃত হয়েছে।' });
      }
      db.payments.unshift({
        id: ++db.meta.seqPayment,
        applicationId: appId,
        userId: user.id,
        method: paymentMethod,
        type: 'advance',
        amount: fees.advanceRequired,
        transactionId,
        senderNumber: isValidBdPhone(senderNumber) ? senderNumber : user.phone,
        status: 'pending_verification',
        adminNote: '',
        createdAt: nowIso,
      });
      newApp.status = 'payment_verification';
    }

    logSms(db, {
      userId: user.id,
      applicationId: appId,
      recipientPhone: user.phone,
      eventType: 'application_received',
      message: `প্রিয় গ্রাহক, আপনার আবেদন গ্রহণ করা হয়েছে। আবেদন আইডি: #${applicationCode}। মোট ফি: ৳${fees.finalFee}, অগ্রিম: ৳${fees.advanceRequired}।`,
    });

    pushNotification(
      db,
      user.id,
      'নতুন আবেদন জমা হয়েছে',
      'Application Submitted',
      `আবেদন আইডি #${applicationCode}। পেমেন্ট যাচাই শেষে কাজ শুরু হবে।`,
      `Application #${applicationCode} submitted. Processing starts after payment verification.`
    );

    saveDb(db);
    return res.status(201).json({ application: enrichApplication(db, newApp), user: sanitizeUser(user) });
  });

  app.post('/api/customer/applications/:id/payments', requireCustomer, (req: AuthedRequest, res) => {
    const db = getDb();
    const appId = Number(req.params.id);
    const appRecord = db.applications.find((a) => a.id === appId && a.userId === req.customerId);
    if (!appRecord) return res.status(404).json({ error: 'আবেদন পাওয়া যায়নি।' });

    const method = String(req.body?.method || '') as PaymentMethod;
    const type = String(req.body?.type || 'advance') as PaymentType;
    const transactionId = String(req.body?.transactionId || '').trim().toUpperCase();
    const senderNumber = normalizeBdPhone(String(req.body?.senderNumber || ''));

    if (!['bkash', 'rocket'].includes(method)) {
      return res.status(400).json({ error: 'কেবলমাত্র bKash অথবা Rocket নির্বাচন করুন।' });
    }
    if (!isValidTransactionId(transactionId)) {
      return res.status(400).json({ error: 'সঠিক Transaction ID লিখুন (৬–২০ অক্ষর বা সংখ্যা)।' });
    }
    if (db.payments.some((p) => p.transactionId.toUpperCase() === transactionId)) {
      return res.status(409).json({ error: 'এই Transaction ID টি ইতিমধ্যে জমা দেওয়া হয়েছে।' });
    }

    const amount =
      type === 'advance'
        ? Math.min(appRecord.advanceRequired, appRecord.remainingAmount)
        : appRecord.remainingAmount;

    if (amount <= 0) {
      return res.status(400).json({ error: 'এই আবেদনে কোনো বকেয়া পেমেন্ট নেই।' });
    }

    const user = db.users.find((u) => u.id === req.customerId)!;
    const payment = {
      id: ++db.meta.seqPayment,
      applicationId: appRecord.id,
      userId: user.id,
      method,
      type,
      amount,
      transactionId,
      senderNumber: isValidBdPhone(senderNumber) ? senderNumber : user.phone,
      status: 'pending_verification' as const,
      adminNote: '',
      createdAt: new Date().toISOString(),
    };
    db.payments.unshift(payment);
    if (appRecord.status === 'pending_payment') {
      appRecord.status = 'payment_verification';
    }
    appRecord.updatedAt = new Date().toISOString();
    saveDb(db);
    return res.status(201).json({ payment: enrichPayment(db, payment), application: enrichApplication(db, appRecord) });
  });

  app.post('/api/customer/applications/:id/reply-info', requireCustomer, (req: AuthedRequest, res) => {
    const db = getDb();
    const appRecord = db.applications.find(
      (a) => a.id === Number(req.params.id) && a.userId === req.customerId
    );
    if (!appRecord) return res.status(404).json({ error: 'আবেদন পাওয়া যায়নি।' });
    const message = String(req.body?.message || '').trim();
    if (!message) return res.status(400).json({ error: 'প্রয়োজনীয় তথ্য লিখুন।' });
    appRecord.customerNotes = `${appRecord.customerNotes}\n[গ্রাহকের অতিরিক্ত তথ্য]: ${message}`.trim();
    appRecord.status = 'processing';
    appRecord.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ application: enrichApplication(db, appRecord) });
  });

  // Protected document download (only owner or admin)
  app.get('/api/documents/:docId', (req, res) => {
    const docId = Number(req.params.docId);
    const db = getDb();
    const ownerApp = db.applications.find((a) => a.documents.some((d) => d.id === docId));
    if (!ownerApp) return res.status(404).json({ error: 'ফাইল পাওয়া যায়নি।' });

    const adminId = getAdminId(req);
    const customerId = getCustomerId(req);
    if (!adminId && customerId !== ownerApp.userId) {
      return res.status(403).json({ error: 'এই ফাইল দেখার অনুমতি নেই।' });
    }

    const doc = ownerApp.documents.find((d) => d.id === docId)!;
    const requestedFile = path.basename(String(req.query.file || ''));
    const fullPath = path.join(UPLOAD_DIR, requestedFile);
    if (!fullPath.startsWith(UPLOAD_DIR) || !fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'ফাইল স্টোরেজে পাওয়া যায়নি।' });
    }
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
    return res.sendFile(fullPath);
  });

  // ---------------- ADMIN AUTH & DASHBOARD ----------------

  app.post('/api/admin/login', rateLimit('admin_login', 10, 60_000), (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const db = getDb();
    const admin = db.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return res.status(401).json({ error: 'অ্যাডমিন ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
    }
    const token = signToken({ sub: admin.id, role: 'admin', exp: Date.now() + 7 * 86400000 });
    setSessionCookie(res, ADMIN_COOKIE, token);
    logAdminActivity(db, admin, 'অ্যাডমিন প্যানেলে লগইন করেছেন', 'admin', String(admin.id));
    saveDb(db);
    return res.json({ admin: sanitizeAdmin(admin) });
  });

  app.post('/api/admin/logout', (_req, res) => {
    clearSessionCookie(res, ADMIN_COOKIE);
    res.json({ ok: true });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getDb();
    const approvedPayments = db.payments.filter((p) => p.status === 'approved');
    const totalRevenue = approvedPayments.reduce((s, p) => s + p.amount, 0);
    const outstandingBalances = db.applications
      .filter((a) => a.status !== 'cancelled')
      .reduce((s, a) => s + a.remainingAmount, 0);

    res.json({
      stats: {
        totalCustomers: db.users.length,
        activeCustomers: db.users.filter((u) => u.isActive).length,
        totalApplications: db.applications.length,
        pendingApplications: db.applications.filter((a) =>
          ['pending_payment', 'payment_verification', 'additional_info_required'].includes(a.status)
        ).length,
        processingApplications: db.applications.filter((a) =>
          ['application_received', 'processing'].includes(a.status)
        ).length,
        completedApplications: db.applications.filter((a) => a.status === 'completed').length,
        totalRevenue,
        pendingPayments: db.payments.filter((p) => p.status === 'pending_verification').length,
        outstandingBalances,
        discountUsageCount: db.discountUsage.length,
        totalDiscountGiven: db.discountUsage.reduce((s, d) => s + d.discountAmount, 0),
      },
      customers: db.users.map(sanitizeUser).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      categories: db.categories.sort((a, b) => a.sortOrder - b.sortOrder),
      services: hydrateServices(db, true),
      applications: db.applications
        .map((a) => enrichApplication(db, a))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      payments: db.payments
        .map((p) => enrichPayment(db, p))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      discount: db.discount,
      discountUsage: db.discountUsage.map((d) => {
        const u = db.users.find((x) => x.id === d.userId);
        const a = db.applications.find((x) => x.id === d.applicationId);
        return { ...d, userName: u?.fullName || '', userPhone: u?.phone || '', applicationCode: a?.applicationCode || '' };
      }),
      smsLogs: db.smsLogs.slice(0, 100),
      settings: db.settings,
      activityLogs: db.adminActivityLogs.slice(0, 50),
      contactMessages: db.contactMessages.slice(0, 50),
    });
  });

  // Toggle customer status
  app.patch('/api/admin/customers/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const user = db.users.find((u) => u.id === Number(req.params.id));
    if (!user) return res.status(404).json({ error: 'গ্রাহক পাওয়া যায়নি।' });
    user.isActive = Boolean(req.body?.isActive);
    logAdminActivity(
      db,
      admin,
      user.isActive ? 'গ্রাহক অ্যাকাউন্ট সক্রিয় করা হয়েছে' : 'গ্রাহক অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে',
      'customer',
      user.phone
    );
    saveDb(db);
    res.json({ customer: sanitizeUser(user) });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const nameBn = String(req.body?.nameBn || '').trim();
    const nameEn = String(req.body?.nameEn || nameBn).trim();
    if (!nameBn) return res.status(400).json({ error: 'বিভাগের নাম লিখুন।' });
    const slug =
      String(req.body?.slug || nameEn)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `category-${Date.now()}`;
    const cat = {
      id: ++db.meta.seqCategory,
      slug,
      nameBn,
      nameEn,
      descriptionBn: String(req.body?.descriptionBn || '').trim(),
      descriptionEn: String(req.body?.descriptionEn || '').trim(),
      icon: String(req.body?.icon || 'Folder'),
      isActive: true,
      sortOrder: db.categories.length + 1,
    };
    db.categories.push(cat);
    logAdminActivity(db, admin, `নতুন বিভাগ যুক্ত: ${nameBn}`, 'category', String(cat.id));
    saveDb(db);
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const cat = db.categories.find((c) => c.id === Number(req.params.id));
    if (!cat) return res.status(404).json({ error: 'বিভাগ পাওয়া যায়নি।' });
    if (req.body.nameBn !== undefined) cat.nameBn = String(req.body.nameBn).trim();
    if (req.body.nameEn !== undefined) cat.nameEn = String(req.body.nameEn).trim();
    if (req.body.descriptionBn !== undefined) cat.descriptionBn = String(req.body.descriptionBn).trim();
    if (req.body.descriptionEn !== undefined) cat.descriptionEn = String(req.body.descriptionEn).trim();
    if (req.body.isActive !== undefined) cat.isActive = Boolean(req.body.isActive);
    logAdminActivity(db, admin, `বিভাগ আপডেট: ${cat.nameBn}`, 'category', String(cat.id));
    saveDb(db);
    res.json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    if (db.services.some((s) => s.categoryId === id)) {
      return res.status(409).json({ error: 'এই বিভাগে সেবা রয়েছে। আগে সেবাগুলো অন্যত্র সরান বা মুছে ফেলুন।' });
    }
    db.categories = db.categories.filter((c) => c.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Services CRUD & Dynamic Form Fields
  app.post('/api/admin/services', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const nameBn = String(req.body?.nameBn || '').trim();
    const nameEn = String(req.body?.nameEn || nameBn).trim();
    const categoryId = Number(req.body?.categoryId);
    const regularFee = Math.max(0, Math.round(Number(req.body?.regularFee || 0)));
    if (!nameBn || !db.categories.some((c) => c.id === categoryId)) {
      return res.status(400).json({ error: 'সেবার নাম এবং সঠিক বিভাগ নির্বাচন করুন।' });
    }
    const id = ++db.meta.seqService;
    const slug = `${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'service'}-${id}`;
    const service = {
      id,
      categoryId,
      slug,
      nameBn,
      nameEn,
      descriptionBn: String(req.body?.descriptionBn || '').trim(),
      descriptionEn: String(req.body?.descriptionEn || '').trim(),
      icon: String(req.body?.icon || 'FileText'),
      regularFee,
      requiredDocsBn: Array.isArray(req.body?.requiredDocsBn)
        ? req.body.requiredDocsBn.map((x: unknown) => String(x).trim()).filter(Boolean)
        : [],
      requiredDocsEn: Array.isArray(req.body?.requiredDocsEn)
        ? req.body.requiredDocsEn.map((x: unknown) => String(x).trim()).filter(Boolean)
        : [],
      requiredInfoBn: String(req.body?.requiredInfoBn || '').trim(),
      requiredInfoEn: String(req.body?.requiredInfoEn || '').trim(),
      processingTimeBn: String(req.body?.processingTimeBn || '১ কর্মদিবস').trim(),
      processingTimeEn: String(req.body?.processingTimeEn || '1 Business Day').trim(),
      discountEligible: req.body?.discountEligible !== false,
      isActive: req.body?.isActive !== false,
    };
    db.services.push(service);
    db.formFields.push(
      {
        id: ++db.meta.seqField,
        serviceId: id,
        fieldKey: 'applicant_name',
        labelBn: 'আবেদনকারীর পূর্ণ নাম',
        labelEn: 'Applicant Full Name',
        fieldType: 'text',
        required: true,
        placeholderBn: 'পূর্ণ নাম লিখুন',
        placeholderEn: 'Enter full name',
        options: [],
        sortOrder: 1,
      },
      {
        id: ++db.meta.seqField,
        serviceId: id,
        fieldKey: 'request_details',
        labelBn: 'আবেদনের বিবরণ',
        labelEn: 'Application Details',
        fieldType: 'textarea',
        required: true,
        placeholderBn: 'বিস্তারিত তথ্য লিখুন',
        placeholderEn: 'Enter details',
        options: [],
        sortOrder: 2,
      }
    );
    logAdminActivity(db, admin, `নতুন সেবা যুক্ত: ${nameBn}`, 'service', String(id));
    saveDb(db);
    res.status(201).json({ service: { ...service, formFields: db.formFields.filter((f) => f.serviceId === id) } });
  });

  app.put('/api/admin/services/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const service = db.services.find((s) => s.id === Number(req.params.id));
    if (!service) return res.status(404).json({ error: 'সেবা পাওয়া যায়নি।' });

    if (req.body.nameBn !== undefined) service.nameBn = String(req.body.nameBn).trim();
    if (req.body.nameEn !== undefined) service.nameEn = String(req.body.nameEn).trim();
    if (req.body.descriptionBn !== undefined) service.descriptionBn = String(req.body.descriptionBn).trim();
    if (req.body.descriptionEn !== undefined) service.descriptionEn = String(req.body.descriptionEn).trim();
    if (req.body.categoryId !== undefined) service.categoryId = Number(req.body.categoryId);
    if (req.body.regularFee !== undefined) service.regularFee = Math.max(0, Math.round(Number(req.body.regularFee)));
    if (req.body.processingTimeBn !== undefined) service.processingTimeBn = String(req.body.processingTimeBn).trim();
    if (req.body.processingTimeEn !== undefined) service.processingTimeEn = String(req.body.processingTimeEn).trim();
    if (req.body.discountEligible !== undefined) service.discountEligible = Boolean(req.body.discountEligible);
    if (req.body.isActive !== undefined) service.isActive = Boolean(req.body.isActive);
    if (Array.isArray(req.body.requiredDocsBn)) {
      service.requiredDocsBn = req.body.requiredDocsBn.map((x: unknown) => String(x).trim()).filter(Boolean);
    }

    // Replace dynamic form fields if provided
    if (Array.isArray(req.body.formFields)) {
      db.formFields = db.formFields.filter((f) => f.serviceId !== service.id);
      req.body.formFields.forEach((f: Record<string, unknown>, idx: number) => {
        const labelBn = String(f.labelBn || '').trim();
        if (!labelBn) return;
        const fieldKey =
          String(f.fieldKey || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]+/g, '_') || `field_${idx + 1}`;
        db.formFields.push({
          id: ++db.meta.seqField,
          serviceId: service.id,
          fieldKey,
          labelBn,
          labelEn: String(f.labelEn || labelBn).trim(),
          fieldType: (['text', 'textarea', 'number', 'date', 'select', 'tel'].includes(String(f.fieldType))
            ? String(f.fieldType)
            : 'text') as 'text' | 'textarea' | 'number' | 'date' | 'select' | 'tel',
          required: Boolean(f.required),
          placeholderBn: String(f.placeholderBn || ''),
          placeholderEn: String(f.placeholderEn || ''),
          options: Array.isArray(f.options)
            ? f.options.map((x: unknown) => String(x).trim()).filter(Boolean)
            : [],
          sortOrder: idx + 1,
        });
      });
    }

    logAdminActivity(db, admin, `সেবা আপডেট: ${service.nameBn}`, 'service', String(service.id));
    saveDb(db);
    res.json({ service: { ...service, formFields: db.formFields.filter((f) => f.serviceId === service.id) } });
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    db.services = db.services.filter((s) => s.id !== id);
    db.formFields = db.formFields.filter((f) => f.serviceId !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Update Application Status & Automatically Send SMS on Completion / Info Required
  app.patch('/api/admin/applications/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const appRecord = db.applications.find((a) => a.id === Number(req.params.id));
    if (!appRecord) return res.status(404).json({ error: 'আবেদন পাওয়া যায়নি।' });

    const user = db.users.find((u) => u.id === appRecord.userId);
    const prevStatus = appRecord.status;
    if (req.body.status !== undefined) {
      appRecord.status = String(req.body.status) as ApplicationStatus;
    }
    if (req.body.adminNotes !== undefined) {
      appRecord.adminNotes = String(req.body.adminNotes).trim();
    }
    if (req.body.infoRequestMessage !== undefined) {
      appRecord.infoRequestMessage = String(req.body.infoRequestMessage).trim();
    }
    appRecord.updatedAt = new Date().toISOString();

    if (user && prevStatus !== appRecord.status) {
      if (appRecord.status === 'completed' && db.settings.autoSmsOnComplete) {
        logSms(db, {
          userId: user.id,
          applicationId: appRecord.id,
          recipientPhone: user.phone,
          eventType: 'application_completed',
          message: buildCompletionSms(appRecord.applicationCode),
        });
        pushNotification(
          db,
          user.id,
          'আবেদন সম্পন্ন হয়েছে',
          'Application Completed',
          `আবেদন আইডি #${appRecord.applicationCode} সম্পন্ন হয়েছে।`,
          `Application #${appRecord.applicationCode} is now completed.`
        );
      } else if (appRecord.status === 'additional_info_required') {
        const msg = `প্রিয় গ্রাহক, আপনার আবেদন #${appRecord.applicationCode} এর জন্য অতিরিক্ত তথ্য প্রয়োজন। অনুগ্রহ করে পোর্টালে লগইন করুন।`;
        logSms(db, {
          userId: user.id,
          applicationId: appRecord.id,
          recipientPhone: user.phone,
          eventType: 'additional_info_required',
          message: msg,
        });
        pushNotification(
          db,
          user.id,
          'অতিরিক্ত তথ্য প্রয়োজন',
          'Additional Information Required',
          appRecord.infoRequestMessage || msg,
          appRecord.infoRequestMessage || 'Please log in and provide the requested details.'
        );
      }
    }

    logAdminActivity(
      db,
      admin,
      `আবেদন স্ট্যাটাস পরিবর্তন: ${prevStatus} → ${appRecord.status}`,
      'application',
      appRecord.applicationCode
    );
    saveDb(db);
    res.json({ application: enrichApplication(db, appRecord) });
  });

  // Payment Verification (Approve / Reject)
  app.patch('/api/admin/payments/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const payment = db.payments.find((p) => p.id === Number(req.params.id));
    if (!payment) return res.status(404).json({ error: 'পেমেন্ট রেকর্ড পাওয়া যায়নি।' });

    const newStatus = String(req.body?.status || '') as 'approved' | 'rejected';
    if (!['approved', 'rejected'].includes(newStatus)) {
      return res.status(400).json({ error: 'সঠিক স্ট্যাটাস নির্বাচন করুন।' });
    }

    payment.status = newStatus;
    payment.adminNote = String(req.body?.adminNote || '').trim();
    payment.verifiedBy = admin.fullName;
    payment.verifiedAt = new Date().toISOString();

    const appRecord = db.applications.find((a) => a.id === payment.applicationId);
    const user = db.users.find((u) => u.id === payment.userId);
    if (appRecord) {
      const totalApproved = db.payments
        .filter((p) => p.applicationId === appRecord.id && p.status === 'approved')
        .reduce((s, p) => s + p.amount, 0);
      appRecord.paidAmount = totalApproved;
      appRecord.remainingAmount = calculateRemainingBalance(appRecord.finalFee, totalApproved);
      if (newStatus === 'approved' && ['pending_payment', 'payment_verification'].includes(appRecord.status)) {
        appRecord.status = 'application_received';
      }
      if (newStatus === 'rejected' && totalApproved === 0 && appRecord.status === 'payment_verification') {
        appRecord.status = 'pending_payment';
      }
      appRecord.updatedAt = new Date().toISOString();

      if (user && newStatus === 'approved' && db.settings.autoSmsOnPayment) {
        logSms(db, {
          userId: user.id,
          applicationId: appRecord.id,
          recipientPhone: user.phone,
          eventType: 'payment_confirmed',
          message: `প্রিয় গ্রাহক, আবেদন #${appRecord.applicationCode} এর ৳${payment.amount} (${payment.method.toUpperCase()}) পেমেন্ট অনুমোদিত হয়েছে। অবশিষ্ট ফি: ৳${appRecord.remainingAmount}।`,
        });
      }
    }

    logAdminActivity(
      db,
      admin,
      `পেমেন্ট ${newStatus === 'approved' ? 'অনুমোদিত' : 'বাতিল'} (${payment.transactionId})`,
      'payment',
      payment.transactionId
    );
    saveDb(db);
    res.json({
      payment: enrichPayment(db, payment),
      application: appRecord ? enrichApplication(db, appRecord) : null,
    });
  });

  // Discount settings
  app.put('/api/admin/discount', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    db.discount.isActive = Boolean(req.body?.isActive);
    db.discount.percent = Math.min(90, Math.max(0, Math.round(Number(req.body?.percent ?? 50))));
    db.discount.advanceAmount = Math.max(0, Math.round(Number(req.body?.advanceAmount ?? 20)));
    db.discount.updatedAt = new Date().toISOString();
    logAdminActivity(
      db,
      admin,
      `ছাড় আপডেট: ${db.discount.percent}% (${db.discount.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'})`,
      'discount',
      db.discount.code
    );
    saveDb(db);
    res.json({ discount: db.discount });
  });

  // Manual SMS dispatch / Payment reminder
  app.post('/api/admin/sms/send', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const recipientPhone = normalizeBdPhone(String(req.body?.recipientPhone || ''));
    const message = String(req.body?.message || '').trim();
    const eventType = req.body?.eventType === 'payment_reminder' ? 'payment_reminder' : 'manual';
    if (!isValidBdPhone(recipientPhone) || !message) {
      return res.status(400).json({ error: 'সঠিক মোবাইল নম্বর এবং SMS বার্তা লিখুন।' });
    }
    const user = db.users.find((u) => u.phone === recipientPhone);
    logSms(db, {
      userId: user?.id ?? null,
      applicationId: req.body?.applicationId ? Number(req.body.applicationId) : null,
      recipientPhone,
      eventType,
      message,
    });
    logAdminActivity(db, admin, `SMS পাঠানো হয়েছে (${recipientPhone})`, 'sms', recipientPhone);
    saveDb(db);
    res.status(201).json({ ok: true, smsLogs: db.smsLogs.slice(0, 50) });
  });

  // General & Gateway Settings
  app.put('/api/admin/settings', requireAdmin, (req: AuthedRequest, res) => {
    const db = getDb();
    const admin = db.admins.find((a) => a.id === req.adminId)!;
    const allowedKeys = [
      'supportPhone',
      'supportEmail',
      'officeAddressBn',
      'officeAddressEn',
      'officeHoursBn',
      'officeHoursEn',
      'bkashMerchantLabel',
      'bkashMerchantInstructionsBn',
      'bkashMerchantInstructionsEn',
      'bkashApiMode',
      'rocketMerchantLabel',
      'rocketMerchantInstructionsBn',
      'rocketMerchantInstructionsEn',
      'rocketApiMode',
      'smsProviderName',
      'smsApiEndpoint',
      'smsSenderId',
      'smsEnabled',
      'autoSmsOnComplete',
      'autoSmsOnPayment',
    ] as const;

    for (const key of allowedKeys) {
      if (req.body[key] !== undefined) {
        (db.settings as unknown as Record<string, unknown>)[key] = req.body[key];
      }
    }
    logAdminActivity(db, admin, 'পোর্টাল সেটিংস আপডেট করা হয়েছে', 'settings', 'global');
    saveDb(db);
    res.json({ settings: db.settings });
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ডিজিটাল সেবা পোর্টাল running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
