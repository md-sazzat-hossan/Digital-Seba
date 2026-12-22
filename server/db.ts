import fs from 'node:fs';
import path from 'node:path';
import { createInitialDatabase, type PortalDatabase } from './seedData';
import type { ServiceItem } from '../src/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'portal-db.json');
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function getSessionSecret(): string {
  ensureDirs();
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 24) {
    return process.env.SESSION_SECRET;
  }
  if (fs.existsSync(SECRET_PATH)) {
    const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = Buffer.from(
    Array.from({ length: 48 }, () => Math.floor(Math.random() * 256))
  ).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

let cachedDb: PortalDatabase | null = null;

export function getDb(): PortalDatabase {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      cachedDb = JSON.parse(raw) as PortalDatabase;
      return cachedDb;
    } catch {
      // Corrupt store fallback: keep backup and re-seed
      fs.copyFileSync(DB_PATH, `${DB_PATH}.bak`);
    }
  }
  cachedDb = createInitialDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: PortalDatabase): void {
  ensureDirs();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = db;
}

export function hydrateServices(db: PortalDatabase, includeInactive = false): ServiceItem[] {
  return db.services
    .filter((s) => includeInactive || s.isActive)
    .map((s) => ({
      ...s,
      formFields: db.formFields
        .filter((f) => f.serviceId === s.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }));
}

export function sanitizeUser(user: PortalDatabase['users'][number]) {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

export function sanitizeAdmin(admin: PortalDatabase['admins'][number]) {
  const { passwordHash: _ignored, ...safe } = admin;
  return safe;
}

export function logSms(
  db: PortalDatabase,
  params: {
    userId: number | null;
    applicationId: number | null;
    recipientPhone: string;
    eventType: PortalDatabase['smsLogs'][number]['eventType'];
    message: string;
  }
): void {
  const id = ++db.meta.seqSmsLog;
  const gatewayConfigured = Boolean(db.settings.smsApiEndpoint && process.env.SMS_API_KEY);
  db.smsLogs.unshift({
    id,
    userId: params.userId,
    applicationId: params.applicationId,
    recipientPhone: params.recipientPhone,
    eventType: params.eventType,
    message: params.message,
    status: db.settings.smsEnabled ? 'sent' : 'queued',
    providerResponse: gatewayConfigured ? 'DISPATCHED_TO_API' : 'LOGGED_LOCAL_GATEWAY',
    createdAt: new Date().toISOString(),
  });

  // Fire-and-forget live webhook if configured via env + admin endpoint
  if (db.settings.smsEnabled && gatewayConfigured) {
    fetch(db.settings.smsApiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SMS_API_KEY}`,
      },
      body: JSON.stringify({
        sender_id: db.settings.smsSenderId,
        to: params.recipientPhone,
        message: params.message,
      }),
    }).catch(() => {
      // Non-fatal; logged above
    });
  }
}

export function logAdminActivity(
  db: PortalDatabase,
  admin: { id: number; fullName: string },
  action: string,
  targetType: string,
  targetId: string
): void {
  const id = ++db.meta.seqActivityLog;
  db.adminActivityLogs.unshift({
    id,
    adminId: admin.id,
    adminName: admin.fullName,
    action,
    targetType,
    targetId,
    createdAt: new Date().toISOString(),
  });
  if (db.adminActivityLogs.length > 200) {
    db.adminActivityLogs.length = 200;
  }
}

export function pushNotification(
  db: PortalDatabase,
  userId: number,
  titleBn: string,
  titleEn: string,
  bodyBn: string,
  bodyEn: string
): void {
  const id = ++db.meta.seqNotification;
  db.notifications.unshift({
    id,
    userId,
    titleBn,
    titleEn,
    bodyBn,
    bodyEn,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}
