import crypto from 'node:crypto';
import type {
  AdminActivityLog,
  AdminUser,
  Application,
  DiscountConfig,
  DiscountUsage,
  PaymentRecord,
  PortalNotification,
  PortalSettings,
  ServiceCategory,
  ServiceFormField,
  ServiceItem,
  SmsLog,
  User,
} from '../src/types';
import { DEFAULT_CATEGORIES, RAW_DEFAULT_SERVICES } from '../src/data/defaultCatalog';

export interface StoredUser extends User {
  passwordHash: string;
}

export interface StoredAdmin extends AdminUser {
  passwordHash: string;
}

export interface StoredOtp {
  id: number;
  phone: string;
  purpose: 'register' | 'reset';
  codeHash: string;
  debugCode: string; // Shown clearly in sandbox SMS log notice only when SMS gateway is in sandbox mode
  expiresAt: string;
  consumed: boolean;
  attempts: number;
}

export interface StoredContactMessage {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface PortalDatabase {
  meta: {
    version: number;
    seqUser: number;
    seqAdmin: number;
    seqCategory: number;
    seqService: number;
    seqField: number;
    seqApplication: number;
    seqDocument: number;
    seqPayment: number;
    seqDiscountUsage: number;
    seqSmsLog: number;
    seqNotification: number;
    seqActivityLog: number;
    seqOtp: number;
    seqContact: number;
  };
  users: StoredUser[];
  admins: StoredAdmin[];
  categories: ServiceCategory[];
  services: Omit<ServiceItem, 'formFields'>[];
  formFields: ServiceFormField[];
  applications: Application[];
  payments: PaymentRecord[];
  discount: DiscountConfig;
  discountUsage: DiscountUsage[];
  smsLogs: SmsLog[];
  notifications: PortalNotification[];
  settings: PortalSettings;
  adminActivityLogs: AdminActivityLog[];
  otps: StoredOtp[];
  contactMessages: StoredContactMessage[];
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function hashValue(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

export function createInitialDatabase(): PortalDatabase {
  const now = new Date('2026-12-20T09:00:00Z');
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  const categories: ServiceCategory[] = structuredClone(DEFAULT_CATEGORIES);

  const services: Omit<ServiceItem, 'formFields'>[] = structuredClone(RAW_DEFAULT_SERVICES);

  // Dynamic configurable form fields per service
  const formFields: ServiceFormField[] = [
    // Service 6: NID Correction
    {
      id: 1,
      serviceId: 6,
      fieldKey: 'nid_number',
      labelBn: 'এনআইডি নম্বর (১০/১৩/১৭ ডিজিট)',
      labelEn: 'NID Number (10/13/17 digits)',
      fieldType: 'text',
      required: true,
      placeholderBn: 'যেমন: 1995269876543',
      placeholderEn: 'e.g., 1995269876543',
      options: [],
      sortOrder: 1,
    },
    {
      id: 2,
      serviceId: 6,
      fieldKey: 'correction_type',
      labelBn: 'কোন তথ্য সংশোধন করতে চান?',
      labelEn: 'Field to Correct',
      fieldType: 'select',
      required: true,
      placeholderBn: 'নির্বাচন করুন',
      placeholderEn: 'Select option',
      options: ['নিজের নাম', 'পিতার নাম', 'মাতার নাম', 'জন্মতারিখ', 'ঠিকানা', 'একাধিক তথ্য'],
      sortOrder: 2,
    },
    {
      id: 3,
      serviceId: 6,
      fieldKey: 'current_value',
      labelBn: 'বর্তমান (ভুল) তথ্য',
      labelEn: 'Current Incorrect Information',
      fieldType: 'text',
      required: true,
      placeholderBn: 'এনআইডিতে যা লেখা আছে',
      placeholderEn: 'Exactly as currently printed',
      options: [],
      sortOrder: 3,
    },
    {
      id: 4,
      serviceId: 6,
      fieldKey: 'correct_value',
      labelBn: 'সঠিক তথ্য (প্রমাণপত্র অনুযায়ী)',
      labelEn: 'Corrected Information (Per Proof)',
      fieldType: 'text',
      required: true,
      placeholderBn: 'সঠিক বানান বা তারিখ লিখুন',
      placeholderEn: 'Exact spelling or date per supporting document',
      options: [],
      sortOrder: 4,
    },
    // Service 10: New Birth Registration
    {
      id: 5,
      serviceId: 10,
      fieldKey: 'child_name_bn',
      labelBn: 'আবেদনকারীর নাম (বাংলায়)',
      labelEn: 'Applicant Name (Bengali)',
      fieldType: 'text',
      required: true,
      placeholderBn: 'পূর্ণ নাম বাংলায়',
      placeholderEn: 'Full name in Bengali',
      options: [],
      sortOrder: 1,
    },
    {
      id: 6,
      serviceId: 10,
      fieldKey: 'child_name_en',
      labelBn: 'আবেদনকারীর নাম (ইংরেজিতে)',
      labelEn: 'Applicant Name (English)',
      fieldType: 'text',
      required: true,
      placeholderBn: 'Full name in English',
      placeholderEn: 'Full name in English',
      options: [],
      sortOrder: 2,
    },
    {
      id: 7,
      serviceId: 10,
      fieldKey: 'dob',
      labelBn: 'জন্মতারিখ',
      labelEn: 'Date of Birth',
      fieldType: 'date',
      required: true,
      placeholderBn: '',
      placeholderEn: '',
      options: [],
      sortOrder: 3,
    },
    {
      id: 8,
      serviceId: 10,
      fieldKey: 'birth_district',
      labelBn: 'জন্ম জেলা ও উপজেলা',
      labelEn: 'Birth District & Upazila',
      fieldType: 'text',
      required: true,
      placeholderBn: 'যেমন: ঢাকা, মিরপুর',
      placeholderEn: 'e.g., Dhaka, Mirpur',
      options: [],
      sortOrder: 4,
    },
    // Service 1: College Admission
    {
      id: 9,
      serviceId: 1,
      fieldKey: 'ssc_roll',
      labelBn: 'এসএসসি রোল নম্বর',
      labelEn: 'SSC Roll Number',
      fieldType: 'text',
      required: true,
      placeholderBn: 'রোল নম্বর',
      placeholderEn: 'Roll number',
      options: [],
      sortOrder: 1,
    },
    {
      id: 10,
      serviceId: 1,
      fieldKey: 'ssc_board',
      labelBn: 'শিক্ষা বোর্ড',
      labelEn: 'Education Board',
      fieldType: 'select',
      required: true,
      placeholderBn: 'বোর্ড নির্বাচন করুন',
      placeholderEn: 'Select board',
      options: ['ঢাকা', 'রাজশাহী', 'চট্টগ্রাম', 'কুমিল্লা', 'যশোর', 'সিলেট', 'দিনাজপুর', 'বরিশাল', 'ময়মনসিংহ', 'মাদ্রাসা', 'কারিগরি'],
      sortOrder: 2,
    },
    {
      id: 11,
      serviceId: 1,
      fieldKey: 'preferred_colleges',
      labelBn: 'পছন্দের কলেজের তালিকা (ক্রম অনুযায়ী)',
      labelEn: 'Preferred Colleges (in priority order)',
      fieldType: 'textarea',
      required: true,
      placeholderBn: '১. কলেজ নাম\n২. কলেজ নাম...',
      placeholderEn: '1. College name\n2. College name...',
      options: [],
      sortOrder: 3,
    },
    // Service 16: Trade License
    {
      id: 12,
      serviceId: 16,
      fieldKey: 'business_name',
      labelBn: 'ব্যবসা প্রতিষ্ঠানের নাম',
      labelEn: 'Business Name',
      fieldType: 'text',
      required: true,
      placeholderBn: 'প্রতিষ্ঠানের পূর্ণ নাম',
      placeholderEn: 'Full registered business name',
      options: [],
      sortOrder: 1,
    },
    {
      id: 13,
      serviceId: 16,
      fieldKey: 'business_type',
      labelBn: 'ব্যবসার ধরন',
      labelEn: 'Business Type',
      fieldType: 'text',
      required: true,
      placeholderBn: 'যেমন: পাইকারি ব্যবসা, আইটি সেবা',
      placeholderEn: 'e.g., Retail, IT Services',
      options: [],
      sortOrder: 2,
    },
    // Service 19: CV Creation
    {
      id: 14,
      serviceId: 19,
      fieldKey: 'target_role',
      labelBn: 'কাঙ্ক্ষিত পদের নাম',
      labelEn: 'Target Job Role',
      fieldType: 'text',
      required: true,
      placeholderBn: 'যেমন: জুনিয়র অ্যাকাউন্ট্যান্ট',
      placeholderEn: 'e.g., Junior Accountant',
      options: [],
      sortOrder: 1,
    },
    {
      id: 15,
      serviceId: 19,
      fieldKey: 'education_summary',
      labelBn: 'শিক্ষাগত যোগ্যতা ও অভিজ্ঞতা',
      labelEn: 'Education & Experience Summary',
      fieldType: 'textarea',
      required: true,
      placeholderBn: 'সর্বশেষ ডিগ্রি, প্রতিষ্ঠান, ফলাফল ও অভিজ্ঞতা',
      placeholderEn: 'Degrees, institutions, grades, and work history',
      options: [],
      sortOrder: 2,
    },
  ];

  // Add default generic fields to any service without custom fields yet
  let nextFieldId = 16;
  const servicesWithFields = new Set(formFields.map((f) => f.serviceId));
  for (const s of services) {
    if (!servicesWithFields.has(s.id)) {
      formFields.push(
        {
          id: nextFieldId++,
          serviceId: s.id,
          fieldKey: 'applicant_name',
          labelBn: 'আবেদনকারীর পূর্ণ নাম',
          labelEn: 'Applicant Full Name',
          fieldType: 'text',
          required: true,
          placeholderBn: 'নথিপত্র অনুযায়ী পূর্ণ নাম',
          placeholderEn: 'Full name as shown on documents',
          options: [],
          sortOrder: 1,
        },
        {
          id: nextFieldId++,
          serviceId: s.id,
          fieldKey: 'district_area',
          labelBn: 'জেলা ও থানা/উপজেলা',
          labelEn: 'District & Upazila/Thana',
          fieldType: 'text',
          required: true,
          placeholderBn: 'যেমন: চট্টগ্রাম, কোতোয়ালি',
          placeholderEn: 'e.g., Chattogram, Kotwali',
          options: [],
          sortOrder: 2,
        },
        {
          id: nextFieldId++,
          serviceId: s.id,
          fieldKey: 'request_details',
          labelBn: 'আবেদনের বিস্তারিত বিবরণ',
          labelEn: 'Application Details',
          fieldType: 'textarea',
          required: true,
          placeholderBn: 'প্রয়োজনীয় তথ্য ও বিশেষ নির্দেশনা লিখুন',
          placeholderEn: 'Enter relevant reference details and instructions',
          options: [],
          sortOrder: 3,
        }
      );
    }
  }

  const users: StoredUser[] = [
    {
      id: 1,
      fullName: 'রাফিকুল ইসলাম',
      phone: '01711223344',
      email: 'rafiq@example.bd',
      passwordHash: hashPassword('Customer@123'),
      phoneVerified: true,
      isActive: true,
      consentGivenAt: daysAgo(12),
      createdAt: daysAgo(12),
      firstOrderDiscountUsed: true,
    },
    {
      id: 2,
      fullName: 'সুমাইয়া আক্তার',
      phone: '01855667788',
      email: 'sumaiya@example.bd',
      passwordHash: hashPassword('Customer@123'),
      phoneVerified: true,
      isActive: true,
      consentGivenAt: daysAgo(6),
      createdAt: daysAgo(6),
      firstOrderDiscountUsed: true,
    },
    {
      id: 3,
      fullName: 'তানভীর আহমেদ',
      phone: '01912345678',
      email: 'tanvir@example.bd',
      passwordHash: hashPassword('Customer@123'),
      phoneVerified: true,
      isActive: true,
      consentGivenAt: daysAgo(2),
      createdAt: daysAgo(2),
      firstOrderDiscountUsed: false,
    },
  ];

  const admins: StoredAdmin[] = [
    {
      id: 1,
      fullName: 'পোর্টাল অ্যাডমিনিস্ট্রেটর',
      email: 'admin@digitalseba.bd',
      passwordHash: hashPassword(process.env.ADMIN_SEED_PASSWORD || 'Admin@2026!'),
      role: 'super_admin',
      createdAt: daysAgo(30),
    },
  ];

  const applications: Application[] = [
    {
      id: 1,
      applicationCode: 'DSP-2026-00001',
      userId: 1,
      serviceId: 6,
      formData: {
        nid_number: '1993261234567',
        correction_type: 'পিতার নাম',
        current_value: 'Md. Karim Uddin',
        correct_value: 'Md. Abdul Karim',
      },
      originalFee: 500,
      discountPercent: 50,
      discountAmount: 250,
      finalFee: 250,
      advanceRequired: 20,
      paidAmount: 250,
      remainingAmount: 0,
      status: 'completed',
      customerNotes: 'এসএসসি সনদ অনুযায়ী বানান সংশোধন প্রয়োজন।',
      adminNotes: 'সব তথ্য যাচাই করে আবেদন ফাইল প্রস্তুত ও গ্রাহককে পাঠানো হয়েছে।',
      infoRequestMessage: '',
      consentAccepted: true,
      createdAt: daysAgo(10),
      updatedAt: daysAgo(7),
      documents: [],
    },
    {
      id: 2,
      applicationCode: 'DSP-2026-00002',
      userId: 2,
      serviceId: 10,
      formData: {
        child_name_bn: 'আরিয়ান রহমান',
        child_name_en: 'Aryan Rahman',
        dob: '2026-08-14',
        birth_district: 'ঢাকা, উত্তরা',
      },
      originalFee: 300,
      discountPercent: 50,
      discountAmount: 150,
      finalFee: 150,
      advanceRequired: 20,
      paidAmount: 20,
      remainingAmount: 130,
      status: 'processing',
      customerNotes: 'জরুরি ভিত্তিতে প্রয়োজন।',
      adminNotes: 'খসড়া আবেদন তৈরি চলছে।',
      infoRequestMessage: '',
      consentAccepted: true,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
      documents: [],
    },
    {
      id: 3,
      applicationCode: 'DSP-2026-00003',
      userId: 1,
      serviceId: 19,
      formData: {
        target_role: 'সিনিয়র সেলস এক্সিকিউটিভ',
        education_summary: 'বিবিএ (মার্কেটিং), জাতীয় বিশ্ববিদ্যালয়, ৩ বছর অভিজ্ঞতা।',
      },
      originalFee: 250,
      discountPercent: 0,
      discountAmount: 0,
      finalFee: 250,
      advanceRequired: 20,
      paidAmount: 0,
      remainingAmount: 250,
      status: 'payment_verification',
      customerNotes: 'ইংরেজি ফরম্যাটে আধুনিক সিভি চাই।',
      adminNotes: '',
      infoRequestMessage: '',
      consentAccepted: true,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      documents: [],
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 1,
      applicationId: 1,
      userId: 1,
      method: 'bkash',
      type: 'advance',
      amount: 20,
      transactionId: 'BK91AA28X1',
      senderNumber: '01711223344',
      status: 'approved',
      adminNote: 'অগ্রিম পেমেন্ট যাচাই সম্পন্ন।',
      verifiedBy: 'পোর্টাল অ্যাডমিনিস্ট্রেটর',
      verifiedAt: daysAgo(10),
      createdAt: daysAgo(10),
    },
    {
      id: 2,
      applicationId: 1,
      userId: 1,
      method: 'bkash',
      type: 'remaining',
      amount: 230,
      transactionId: 'BK98ZZ77Q2',
      senderNumber: '01711223344',
      status: 'approved',
      adminNote: 'চূড়ান্ত পেমেন্ট অনুমোদিত।',
      verifiedBy: 'পোর্টাল অ্যাডমিনিস্ট্রেটর',
      verifiedAt: daysAgo(7),
      createdAt: daysAgo(7),
    },
    {
      id: 3,
      applicationId: 2,
      userId: 2,
      method: 'rocket',
      type: 'advance',
      amount: 20,
      transactionId: 'RK77410922',
      senderNumber: '01855667788',
      status: 'approved',
      adminNote: 'রকেট অগ্রিম পেমেন্ট নিশ্চিত হয়েছে।',
      verifiedBy: 'পোর্টাল অ্যাডমিনিস্ট্রেটর',
      verifiedAt: daysAgo(4),
      createdAt: daysAgo(4),
    },
    {
      id: 4,
      applicationId: 3,
      userId: 1,
      method: 'bkash',
      type: 'advance',
      amount: 20,
      transactionId: 'BK2026PENDING',
      senderNumber: '01711223344',
      status: 'pending_verification',
      adminNote: '',
      createdAt: daysAgo(1),
    },
  ];

  const discount: DiscountConfig = {
    id: 1,
    code: 'FIRST_ORDER_50',
    nameBn: 'প্রথম সেবায় ৫০% বিশেষ ছাড়',
    nameEn: 'First Order 50% Discount',
    percent: 50,
    advanceAmount: 20,
    isActive: true,
    updatedAt: daysAgo(15),
  };

  const discountUsage: DiscountUsage[] = [
    {
      id: 1,
      userId: 1,
      applicationId: 1,
      discountAmount: 250,
      usedAt: daysAgo(10),
    },
    {
      id: 2,
      userId: 2,
      applicationId: 2,
      discountAmount: 150,
      usedAt: daysAgo(4),
    },
  ];

  const smsLogs: SmsLog[] = [
    {
      id: 1,
      userId: 1,
      applicationId: 1,
      recipientPhone: '01711223344',
      eventType: 'application_completed',
      message:
        'প্রিয় গ্রাহক, আপনার আবেদনটি সফলভাবে সম্পন্ন হয়েছে। আবেদন আইডি: #DSP-2026-00001। বিস্তারিত জানতে আমাদের ওয়েবসাইটে লগইন করুন। ধন্যবাদ।',
      status: 'sent',
      providerResponse: 'LOGGED_LOCAL_GATEWAY',
      createdAt: daysAgo(7),
    },
    {
      id: 2,
      userId: 2,
      applicationId: 2,
      recipientPhone: '01855667788',
      eventType: 'payment_confirmed',
      message:
        'প্রিয় গ্রাহক, আপনার আবেদন #DSP-2026-00002 এর ৳20 অগ্রিম পেমেন্ট অনুমোদিত হয়েছে। অবশিষ্ট ফি: ৳130।',
      status: 'sent',
      providerResponse: 'LOGGED_LOCAL_GATEWAY',
      createdAt: daysAgo(4),
    },
  ];

  const notifications: PortalNotification[] = [
    {
      id: 1,
      userId: 1,
      titleBn: 'আবেদন সম্পন্ন হয়েছে',
      titleEn: 'Application Completed',
      bodyBn: 'আপনার আবেদন #DSP-2026-00001 সফলভাবে সম্পন্ন হয়েছে।',
      bodyEn: 'Your application #DSP-2026-00001 has been completed.',
      isRead: false,
      createdAt: daysAgo(7),
    },
    {
      id: 2,
      userId: 2,
      titleBn: 'অগ্রিম পেমেন্ট অনুমোদিত',
      titleEn: 'Advance Payment Approved',
      bodyBn: 'আবেদন #DSP-2026-00002 এর অগ্রিম ৳২০ পেমেন্ট অনুমোদিত হয়েছে।',
      bodyEn: 'Advance ৳20 payment for #DSP-2026-00002 has been approved.',
      isRead: false,
      createdAt: daysAgo(4),
    },
  ];

  const settings: PortalSettings = {
    portalNameBn: 'ডিজিটাল সেবা পোর্টাল',
    portalNameEn: 'Digital Service Portal',
    supportPhone: '01700-000000',
    supportEmail: 'support@digitalseba.bd',
    officeAddressBn: 'হাউজ ১৪, রোড ৫, ধানমন্ডি, ঢাকা-১২০৫, বাংলাদেশ',
    officeAddressEn: 'House 14, Road 5, Dhanmondi, Dhaka-1205, Bangladesh',
    officeHoursBn: 'শনি – বৃহস্পতি: সকাল ৯টা – রাত ৮টা',
    officeHoursEn: 'Sat – Thu: 9:00 AM – 8:00 PM',
    bkashMerchantLabel: 'অফিসিয়াল bKash মার্চেন্ট পেমেন্ট (কনফিগারযোগ্য)',
    bkashMerchantInstructionsBn:
      'অফিসিয়াল bKash মার্চেন্ট অ্যাকাউন্ট নম্বরটি অ্যাডমিন সেটিংস থেকে যুক্ত করুন। পেমেন্টের পর আপনার ১০ অক্ষরের Transaction ID (TrxID) নিচে লিখুন। আমাদের টিম যাচাই করার পর আবেদন নিশ্চিত হবে।',
    bkashMerchantInstructionsEn:
      'Configure your official bKash Merchant account inside Admin Settings. Submit the Transaction ID (TrxID) below. Your order is confirmed only after merchant verification.',
    bkashApiMode: 'manual_verification',
    rocketMerchantLabel: 'অফিসিয়াল Rocket মার্চেন্ট পেমেন্ট (কনফিগারযোগ্য)',
    rocketMerchantInstructionsBn:
      'অফিসিয়াল Rocket মার্চেন্ট অ্যাকাউন্ট নম্বরটি অ্যাডমিন সেটিংস থেকে যুক্ত করুন। পেমেন্ট সম্পন্ন করে Transaction ID জমা দিন। যাচাই সম্পন্ন হলে SMS-এর মাধ্যমে জানানো হবে।',
    rocketMerchantInstructionsEn:
      'Configure your official Rocket Merchant account inside Admin Settings. Submit the Transaction ID after paying. You will receive an SMS once verified.',
    rocketApiMode: 'manual_verification',
    smsProviderName: 'BD SMS Gateway (HTTP API Ready)',
    smsApiEndpoint: '',
    smsSenderId: 'DigitalSeba',
    smsEnabled: true,
    smsApiKeyConfigured: Boolean(process.env.SMS_API_KEY),
    autoSmsOnComplete: true,
    autoSmsOnPayment: true,
  };

  const adminActivityLogs: AdminActivityLog[] = [
    {
      id: 1,
      adminId: 1,
      adminName: 'পোর্টাল অ্যাডমিনিস্ট্রেটর',
      action: 'আবেদন সম্পন্ন হিসেবে চিহ্নিত করা হয়েছে',
      targetType: 'application',
      targetId: 'DSP-2026-00001',
      createdAt: daysAgo(7),
    },
    {
      id: 2,
      adminId: 1,
      adminName: 'পোর্টাল অ্যাডমিনিস্ট্রেটর',
      action: 'রকেট অগ্রিম পেমেন্ট অনুমোদন করা হয়েছে',
      targetType: 'payment',
      targetId: 'RK77410922',
      createdAt: daysAgo(4),
    },
  ];

  return {
    meta: {
      version: 1,
      seqUser: 3,
      seqAdmin: 1,
      seqCategory: 5,
      seqService: 23,
      seqField: nextFieldId - 1,
      seqApplication: 3,
      seqDocument: 0,
      seqPayment: 4,
      seqDiscountUsage: 2,
      seqSmsLog: 2,
      seqNotification: 2,
      seqActivityLog: 2,
      seqOtp: 0,
      seqContact: 0,
    },
    users,
    admins,
    categories,
    services,
    formFields,
    applications,
    payments,
    discount,
    discountUsage,
    smsLogs,
    notifications,
    settings,
    adminActivityLogs,
    otps: [],
    contactMessages: [],
  };
}
