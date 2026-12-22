import type { Lang } from '../types';

export const UI_TEXT = {
  brand: {
    bn: 'ডিজিটাল সেবা পোর্টাল',
    en: 'Digital Service Portal',
  },
  nav: {
    home: { bn: 'হোম', en: 'Home' },
    services: { bn: 'সেবাসমূহ', en: 'Services' },
    about: { bn: 'আমাদের সম্পর্কে', en: 'About' },
    contact: { bn: 'যোগাযোগ', en: 'Contact' },
    dashboard: { bn: 'ড্যাশবোর্ড', en: 'Dashboard' },
    applications: { bn: 'আবেদনসমূহ', en: 'Applications' },
    payments: { bn: 'পেমেন্ট', en: 'Payments' },
    profile: { bn: 'প্রোফাইল', en: 'Profile' },
    admin: { bn: 'অ্যাডমিন', en: 'Admin' },
    login: { bn: 'লগইন', en: 'Login' },
    register: { bn: 'নিবন্ধন', en: 'Register' },
    logout: { bn: 'লগআউট', en: 'Logout' },
    applyNow: { bn: 'আবেদন করুন', en: 'Apply Now' },
  },
  hero: {
    kicker: {
      bn: 'স্বাধীন বেসরকারি অনলাইন আবেদন সহায়তা প্ল্যাটফর্ম',
      en: 'Independent Private Online Application Assistance',
    },
    title: {
      bn: 'বাংলাদেশের সব জরুরি অনলাইন আবেদন এখন এক ঠিকানায়',
      en: 'Essential Online Applications Across Bangladesh in One Place',
    },
    subtitle: {
      bn: 'শিক্ষা ভর্তি, এনআইডি সংশোধন, জন্ম নিবন্ধন, স্থানীয় সরকার সনদ এবং চাকরির আবেদনে অভিজ্ঞ সহায়তা। নতুন গ্রাহকদের জন্য প্রথম সেবায় ৫০% ছাড় এবং মাত্র ৳২০ অগ্রিম ফিতে আবেদন শুরু করুন।',
      en: 'Guided assistance for admissions, NID corrections, birth registration, local government certificates, and job applications. New customers receive 50% off their first eligible service with a ৳20 advance fee.',
    },
    primaryCta: {
      bn: 'সেবাসমূহ দেখুন',
      en: 'Browse Services',
    },
    secondaryCta: {
      bn: 'ফ্রি অ্যাকাউন্ট খুলুন',
      en: 'Create Account',
    },
    disclaimerShort: {
      bn: 'আমরা কোনো সরকারি ওয়েবসাইট নই; এটি একটি অনুমোদিত ও স্বাধীন বেসরকারি সহায়তা প্ল্যাটফর্ম। কোনো সরকারি অনুমোদনের নিশ্চয়তা আমরা দিই না।',
      en: 'We are not an official government website. This is an independent private assistance service and does not guarantee government approval.',
    },
  },
  discount: {
    bannerTitle: {
      bn: 'নতুন গ্রাহকের প্রথম সেবায় ৫০% বিশেষ ছাড়',
      en: '50% First-Order Discount for New Customers',
    },
    bannerDesc: {
      bn: 'রেজিস্ট্রেশন ও মোবাইল যাচাইয়ের পর প্রথম যোগ্য সেবায় ৫০% ছাড় পাবেন। অগ্রিম মাত্র ৳২০ এবং বাকি টাকা কাজ শেষে পরিশোধ করুন।',
      en: 'Verify your mobile number after registration to unlock 50% off your first eligible order. Pay ৳20 advance and settle the remaining balance after completion.',
    },
    originalFee: { bn: 'নিয়মিত ফি', en: 'Regular Fee' },
    discountLabel: { bn: 'প্রথম অর্ডার ছাড়', en: 'First-Order Discount' },
    finalFee: { bn: 'মোট পরিশোধযোগ্য ফি', en: 'Final Service Fee' },
    advanceFee: { bn: 'অগ্রিম পেমেন্ট', en: 'Advance Payment' },
    remainingFee: { bn: 'অবশিষ্ট ফি (কাজ শেষে)', en: 'Remaining Fee (After Completion)' },
    eligibleBadge: { bn: '৫০% ছাড় প্রযোজ্য', en: '50% Discount Available' },
    usedBadge: { bn: 'ব্যবহৃত হয়েছে', en: 'Already Used' },
  },
  services: {
    allCategories: { bn: 'সকল বিভাগ', en: 'All Categories' },
    searchPlaceholder: {
      bn: 'সেবার নাম লিখে খুঁজুন (যেমন: এনআইডি, জন্ম নিবন্ধন, সিভি)...',
      en: 'Search services (e.g., NID, birth certificate, CV)...',
    },
    viewDetails: { bn: 'বিস্তারিত দেখুন', en: 'View Details' },
    applyService: { bn: 'এই সেবায় আবেদন করুন', en: 'Apply for This Service' },
    requiredDocs: { bn: 'প্রয়োজনীয় কাগজপত্র', en: 'Required Documents' },
    requiredInfo: { bn: 'প্রয়োজনীয় তথ্য', en: 'Required Information' },
    processingTime: { bn: 'আনুমানিক সময়', en: 'Estimated Time' },
    noResults: {
      bn: 'আপনার খোঁজা অনুযায়ী কোনো সেবা পাওয়া যায়নি।',
      en: 'No services matched your search.',
    },
    clearFilters: { bn: 'ফিল্টার রিসেট করুন', en: 'Clear Filters' },
  },
  footer: {
    independentNotice: {
      bn: 'গুরুত্বপূর্ণ ঘোষণা: ডিজিটাল সেবা পোর্টাল একটি স্বাধীন বেসরকারি অনলাইন আবেদন সহায়তা প্ল্যাটফর্ম। এটি কোনো সরকারি প্রতিষ্ঠান বা সরকারি ওয়েবসাইট নয়। আমরা কখনোই সরকারি ওয়েবসাইটের পাসওয়ার্ড বা ওটিপি সংগ্রহ করি না এবং কোনো সরকারি সনদ বা আবেদনের অনুমোদনের নিশ্চয়তা দিই না।',
      en: 'Important Notice: Digital Service Portal is an independent private online application assistance platform. It is not a government entity or official government website. We never ask for government portal passwords or OTPs, and we do not guarantee approval of any government application or certificate.',
    },
    quickLinks: { bn: 'দ্রুত লিংক', en: 'Quick Links' },
    policies: { bn: 'নীতিমালা ও আইনগত তথ্য', en: 'Legal & Privacy' },
    privacy: { bn: 'গোপনীয়তা নীতি', en: 'Privacy Policy' },
    terms: { bn: 'শর্তাবলী', en: 'Terms & Conditions' },
    adminLogin: { bn: 'অ্যাডমিন লগইন', en: 'Admin Portal' },
    copyright: {
      bn: '© ২০২৬ ডিজিটাল সেবা পোর্টাল। সর্বস্বত্ব সংরক্ষিত।',
      en: '© 2026 Digital Service Portal. All rights reserved.',
    },
  },
};

export function t(node: { bn: string; en: string }, lang: Lang): string {
  return lang === 'bn' ? node.bn : node.en;
}
