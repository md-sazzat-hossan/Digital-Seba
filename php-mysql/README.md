# PHP 8+ & MySQL Deployment & Integration Guide — ডিজিটাল সেবা পোর্টাল

> **Environment Note:** This AI Studio container runs Node.js / Express (`server.ts`) for the live previewable full-stack portal on port 3000. The MySQL 8+ schema (`schema.sql`) and PHP 8+ bootstrap (`config.php`) are provided here for deploying onto standard PHP/MySQL hosting (cPanel, VPS, or Docker).

## 1. MySQL Database Setup
1. Create a MySQL 8+ database with `utf8mb4_unicode_ci` collation.
2. Import `php-mysql/schema.sql`. This creates all 14 normalized tables:
   `users`, `admins`, `service_categories`, `services`, `service_form_fields`, `applications`, `application_documents`, `payments`, `discounts`, `discount_usage`, `sms_logs`, `notifications`, `settings`, `admin_activity_logs`.
3. Note: `discount_usage.user_id` carries a `UNIQUE` index so a customer can never reuse the 50% first-order discount by cancelling and recreating an order.

## 2. Environment Variables (`.env`)
Configure server environment variables without hardcoding secrets:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=digital_seba_portal
DB_USER=your_db_user
DB_PASS=your_strong_password

# Official bKash Tokenized Checkout API (Merchant credentials only)
BKASH_APP_KEY=
BKASH_APP_SECRET=
BKASH_USERNAME=
BKASH_PASSWORD=
BKASH_BASE_URL=https://tokenized.pay.bka.sh/v1.2.0-beta

# Official DBBL Rocket Merchant Gateway
ROCKET_MERCHANT_ID=
ROCKET_API_SECRET=

# Bangladesh SMS Gateway (SSL Wireless / BulkSMSBD / MimSMS / GreenWeb)
SMS_API_ENDPOINT=
SMS_API_KEY=
SMS_SENDER_ID=DigitalSeba
```

## 3. Official bKash & Rocket Merchant Integration Notes
- Keep `gateway_mode = 'manual_verification'` until your official merchant account is approved.
- Never auto-confirm an order solely from a customer-submitted `transaction_id`. Always verify via merchant API `queryPayment` / IPN webhook or manual admin statement matching before marking `payments.status = 'approved'`.
- Deduct verified `advance` payments (`৳20`) from `applications.final_fee` before invoicing the `remaining_amount`.

## 4. SMS Notification Integration
On status change to `completed`, dispatch the following UTF-8 Bengali template via your configured HTTP SMS API:
```
প্রিয় গ্রাহক, আপনার আবেদনটি সফলভাবে সম্পন্ন হয়েছে। আবেদন আইডি: #{application_code}। বিস্তারিত জানতে আমাদের ওয়েবসাইটে লগইন করুন। ধন্যবাদ।
```
Store every API attempt in `sms_logs` for auditing.

## 5. Security Checklist
- Store uploaded JPG, PNG, and PDF files **outside** `public_html/` and serve them via an authenticated PHP script verifying session owner or admin role.
- Enforce `password_hash($pw, PASSWORD_ARGON2ID)` and `password_verify()`.
- Require `dsp_verify_csrf($_POST['csrf_token'])` on every POST/PUT/DELETE action.
- Enable HTTPS/TLS and remove `install.php` immediately after initial admin setup.
