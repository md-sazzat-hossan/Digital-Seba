import type { ApplicationStatus, Lang, PaymentStatus } from '../types';

export const DEFAULT_ADVANCE_FEE = 20;
export const DEFAULT_FIRST_ORDER_DISCOUNT_PERCENT = 50;

export interface FeeBreakdown {
  originalFee: number;
  discountEligible: boolean;
  discountPercent: number;
  discountAmount: number;
  finalFee: number;
  advanceRequired: number;
  remainingAfterAdvance: number;
}

/**
 * Computes exact fee breakdown for an application.
 * Discount is only applied if global discount is active, service is eligible,
 * AND the customer has NEVER used their first-order discount before
 * (including previously cancelled orders that already consumed discount_usage).
 */
export function calculateApplicationFees(params: {
  regularFee: number;
  serviceDiscountEligible: boolean;
  globalDiscountActive: boolean;
  globalDiscountPercent: number;
  userHasUsedDiscount: boolean;
  advanceAmount?: number;
}): FeeBreakdown {
  const originalFee = Math.max(0, Math.round(params.regularFee));
  const safePercent = Math.min(100, Math.max(0, Math.round(params.globalDiscountPercent)));
  const configuredAdvance =
    params.advanceAmount !== undefined ? Math.max(0, Math.round(params.advanceAmount)) : DEFAULT_ADVANCE_FEE;

  const isEligible =
    params.globalDiscountActive &&
    params.serviceDiscountEligible &&
    !params.userHasUsedDiscount &&
    safePercent > 0;

  const discountPercent = isEligible ? safePercent : 0;
  const discountAmount = isEligible ? Math.round((originalFee * discountPercent) / 100) : 0;
  const finalFee = Math.max(0, originalFee - discountAmount);
  const advanceRequired = Math.min(configuredAdvance, finalFee);
  const remainingAfterAdvance = Math.max(0, finalFee - advanceRequired);

  return {
    originalFee,
    discountEligible: isEligible,
    discountPercent,
    discountAmount,
    finalFee,
    advanceRequired,
    remainingAfterAdvance,
  };
}

/**
 * Computes remaining payable balance after approved payments.
 */
export function calculateRemainingBalance(finalFee: number, approvedPaidAmount: number): number {
  return Math.max(0, Math.round(finalFee) - Math.round(approvedPaidAmount));
}

/**
 * Validates Bangladesh mobile numbers: 013XXXXXXXX - 019XXXXXXXX (11 digits).
 * Also normalizes +8801XXXXXXXXX or 8801XXXXXXXXX and Bengali digits.
 */
export function normalizeBdPhone(raw: string): string {
  const englishDigits = toEnglishDigits(raw).replace(/[^\d+]/g, '');
  if (englishDigits.startsWith('+880')) return englishDigits.slice(3);
  if (englishDigits.startsWith('880')) return englishDigits.slice(2);
  return englishDigits;
}

export function isValidBdPhone(raw: string): boolean {
  const normalized = normalizeBdPhone(raw);
  return /^01[3-9]\d{8}$/.test(normalized);
}

/**
 * Validates email (optional field — empty returns true).
 */
export function isValidOptionalEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Validates bKash/Rocket transaction ID (alphanumeric, 6–20 chars).
 */
export function isValidTransactionId(trxId: string): boolean {
  const trimmed = trxId.trim();
  return /^[A-Za-z0-9]{6,20}$/.test(trimmed);
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function toEnglishDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function formatTaka(amount: number, lang: Lang = 'bn'): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toLocaleString('en-US');
  return lang === 'bn' ? `৳${toBengaliDigits(formatted)}` : `৳${formatted}`;
}

export function generateApplicationCode(sequenceNumber: number, year = 2026): string {
  const padded = String(Math.max(1, sequenceNumber)).padStart(5, '0');
  return `DSP-${year}-${padded}`;
}

export function formatDate(iso: string, lang: Lang = 'bn'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const formatted = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return formatted;
}

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { labelBn: string; labelEn: string; textClass: string; dotColor: string; sortIndex: number }
> = {
  pending_payment: {
    labelBn: 'পেমেন্ট বাকি',
    labelEn: 'Pending Payment',
    textClass: 'text-amber-700',
    dotColor: '#b45309',
    sortIndex: 1,
  },
  payment_verification: {
    labelBn: 'পেমেন্ট যাচাই চলছে',
    labelEn: 'Payment Verification',
    textClass: 'text-blue-700',
    dotColor: '#1d4ed8',
    sortIndex: 2,
  },
  application_received: {
    labelBn: 'আবেদন গৃহীত',
    labelEn: 'Application Received',
    textClass: 'text-sky-700',
    dotColor: '#0369a1',
    sortIndex: 3,
  },
  processing: {
    labelBn: 'প্রক্রিয়াধীন',
    labelEn: 'Processing',
    textClass: 'text-indigo-700',
    dotColor: '#4338ca',
    sortIndex: 4,
  },
  additional_info_required: {
    labelBn: 'অতিরিক্ত তথ্য প্রয়োজন',
    labelEn: 'Additional Information Required',
    textClass: 'text-orange-700',
    dotColor: '#c2410c',
    sortIndex: 5,
  },
  completed: {
    labelBn: 'সম্পন্ন',
    labelEn: 'Completed',
    textClass: 'text-emerald-700',
    dotColor: '#047857',
    sortIndex: 6,
  },
  cancelled: {
    labelBn: 'বাতিল',
    labelEn: 'Cancelled',
    textClass: 'text-rose-700',
    dotColor: '#be123c',
    sortIndex: 7,
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { labelBn: string; labelEn: string; textClass: string }
> = {
  pending_verification: {
    labelBn: 'যাচাই অপেক্ষমাণ',
    labelEn: 'Pending Verification',
    textClass: 'text-amber-700',
  },
  approved: {
    labelBn: 'অনুমোদিত',
    labelEn: 'Approved',
    textClass: 'text-emerald-700',
  },
  rejected: {
    labelBn: 'বাতিলকৃত',
    labelEn: 'Rejected',
    textClass: 'text-rose-700',
  },
};

export function buildCompletionSms(applicationCode: string): string {
  return `প্রিয় গ্রাহক, আপনার আবেদনটি সফলভাবে সম্পন্ন হয়েছে। আবেদন আইডি: #${applicationCode}। বিস্তারিত জানতে আমাদের ওয়েবসাইটে লগইন করুন। ধন্যবাদ।`;
}
