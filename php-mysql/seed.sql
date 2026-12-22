-- ডিজিটাল সেবা পোর্টাল — Additional Support Tables + Default Seed Data (MariaDB / MySQL 8+)
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS otp_codes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  phone VARCHAR(20) NOT NULL,
  purpose ENUM('register', 'reset') NOT NULL DEFAULT 'register',
  code_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  consumed TINYINT(1) NOT NULL DEFAULT 0,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_phone (phone, purpose, consumed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(190) NULL,
  subject VARCHAR(200) NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO service_categories (id, slug, name_bn, name_en, description_bn, description_en, icon, sort_order, is_active) VALUES
(1, 'education', 'শিক্ষা সেবা', 'Education Services', 'কলেজ ও বিশ্ববিদ্যালয় ভর্তি আবেদন এবং অনলাইন ফর্ম পূরণে নির্ভরযোগ্য সহায়তা।', 'College and university admission form fill-up and information support.', 'GraduationCap', 1, 1),
(2, 'nid', 'জাতীয় পরিচয়পত্র (NID) সেবা', 'National Identity Services', 'নতুন ভোটার নিবন্ধন, এনআইডি সংশোধন, এলাকা স্থানান্তর ও ডাউনলোড সহায়তা।', 'New voter registration, NID corrections, area transfer, and download guidance.', 'IdCard', 2, 1),
(3, 'birth-registration', 'জন্ম নিবন্ধন সেবা', 'Birth Registration Services', 'নতুন জন্ম নিবন্ধন আবেদন, তথ্য সংশোধন ও যাচাইকরণে সম্পূর্ণ নির্দেশনা।', 'New birth registration, correction, certificate copy, and verification assistance.', 'FileCheck2', 3, 1),
(4, 'local-government', 'স্থানীয় সরকার সেবা', 'Local Government Services', 'নাগরিকত্ব সনদ, চারিত্রিক সনদ ও ট্রেড লাইসেন্স আবেদন সহায়তা।', 'Citizenship certificate, character certificate, and trade license applications.', 'Building2', 4, 1),
(5, 'other-online', 'অন্যান্য অনলাইন সেবা', 'Other Online Services', 'চাকরির আবেদন, সিভি তৈরি, ফর্ম পূরণ, স্ক্যানিং ও পিডিএফ সম্পাদনা।', 'Online job applications, CV creation, form fill-up, scanning, and PDF editing.', 'Briefcase', 5, 1);

INSERT IGNORE INTO discounts (id, code, name_bn, name_en, percent, advance_amount, is_active) VALUES
(1, 'FIRST_ORDER_50', 'প্রথম সেবায় ৫০% বিশেষ ছাড়', 'First Order 50% Discount', 50, 20.00, 1);
