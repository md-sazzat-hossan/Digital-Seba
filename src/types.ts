export type Lang = 'bn' | 'en';

export type ApplicationStatus =
  | 'pending_payment'
  | 'payment_verification'
  | 'application_received'
  | 'processing'
  | 'additional_info_required'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'bkash' | 'rocket';
export type PaymentType = 'advance' | 'remaining';
export type PaymentStatus = 'pending_verification' | 'approved' | 'rejected';

export interface User {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  phoneVerified: boolean;
  isActive: boolean;
  consentGivenAt: string;
  createdAt: string;
  firstOrderDiscountUsed: boolean;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: 'super_admin' | 'operator';
  createdAt: string;
}

export interface ServiceCategory {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
  icon: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ServiceFormField {
  id: number;
  serviceId: number;
  fieldKey: string;
  labelBn: string;
  labelEn: string;
  fieldType: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'tel';
  required: boolean;
  placeholderBn: string;
  placeholderEn: string;
  options: string[];
  sortOrder: number;
}

export interface ServiceItem {
  id: number;
  categoryId: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
  icon: string;
  regularFee: number;
  requiredDocsBn: string[];
  requiredDocsEn: string[];
  requiredInfoBn: string;
  requiredInfoEn: string;
  processingTimeBn: string;
  processingTimeEn: string;
  discountEligible: boolean;
  isActive: boolean;
  formFields: ServiceFormField[];
}

export interface ApplicationDocument {
  id: number;
  applicationId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  url: string;
}

export interface Application {
  id: number;
  applicationCode: string;
  userId: number;
  userName?: string;
  userPhone?: string;
  serviceId: number;
  serviceNameBn?: string;
  serviceNameEn?: string;
  categoryId?: number;
  formData: Record<string, string>;
  originalFee: number;
  discountPercent: number;
  discountAmount: number;
  finalFee: number;
  advanceRequired: number;
  paidAmount: number;
  remainingAmount: number;
  status: ApplicationStatus;
  customerNotes: string;
  adminNotes: string;
  infoRequestMessage: string;
  consentAccepted: boolean;
  createdAt: string;
  updatedAt: string;
  documents: ApplicationDocument[];
}

export interface PaymentRecord {
  id: number;
  applicationId: number;
  applicationCode?: string;
  serviceNameBn?: string;
  serviceNameEn?: string;
  userId: number;
  userName?: string;
  userPhone?: string;
  method: PaymentMethod;
  type: PaymentType;
  amount: number;
  transactionId: string;
  senderNumber: string;
  status: PaymentStatus;
  adminNote: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface DiscountConfig {
  id: number;
  code: string;
  nameBn: string;
  nameEn: string;
  percent: number;
  advanceAmount: number;
  isActive: boolean;
  updatedAt: string;
}

export interface DiscountUsage {
  id: number;
  userId: number;
  userName?: string;
  userPhone?: string;
  applicationId: number;
  applicationCode?: string;
  discountAmount: number;
  usedAt: string;
}

export interface SmsLog {
  id: number;
  userId: number | null;
  applicationId: number | null;
  applicationCode?: string;
  recipientPhone: string;
  eventType:
    | 'otp'
    | 'application_received'
    | 'payment_confirmed'
    | 'additional_info_required'
    | 'application_completed'
    | 'payment_reminder'
    | 'manual';
  message: string;
  status: 'sent' | 'queued' | 'failed';
  providerResponse: string;
  createdAt: string;
}

export interface PortalNotification {
  id: number;
  userId: number;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminActivityLog {
  id: number;
  adminId: number;
  adminName: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
}

export interface PortalSettings {
  portalNameBn: string;
  portalNameEn: string;
  supportPhone: string;
  supportEmail: string;
  officeAddressBn: string;
  officeAddressEn: string;
  officeHoursBn: string;
  officeHoursEn: string;
  bkashMerchantLabel: string;
  bkashMerchantInstructionsBn: string;
  bkashMerchantInstructionsEn: string;
  bkashApiMode: 'manual_verification' | 'merchant_api';
  rocketMerchantLabel: string;
  rocketMerchantInstructionsBn: string;
  rocketMerchantInstructionsEn: string;
  rocketApiMode: 'manual_verification' | 'merchant_api';
  smsProviderName: string;
  smsApiEndpoint: string;
  smsSenderId: string;
  smsEnabled: boolean;
  smsApiKeyConfigured: boolean;
  autoSmsOnComplete: boolean;
  autoSmsOnPayment: boolean;
}

export interface AdminStats {
  totalCustomers: number;
  activeCustomers: number;
  totalApplications: number;
  pendingApplications: number;
  processingApplications: number;
  completedApplications: number;
  totalRevenue: number;
  pendingPayments: number;
  outstandingBalances: number;
  discountUsageCount: number;
  totalDiscountGiven: number;
}
