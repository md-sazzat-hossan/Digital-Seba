# Android AWebServer-এ ডিজিটাল সেবা পোর্টাল রান করার সম্পূর্ণ গাইড

**AWebServer** হলো একটি **Apache + PHP + MariaDB (MySQL)** সার্ভার অ্যাপ। তাই সরাসরি Node.js (`server.ts`) নয় — বরং এই প্রোজেক্টের **বিল্ড করা ফ্রন্টএন্ড (`dist/`)** এবং **`php-mysql/` ফোল্ডার** একসাথে AWebServer-এ বসালে এটি সম্পূর্ণ কাজ করবে।

## ধাপ ১: ফাইল ডাউনলোড ও বিল্ড প্রস্তুত করা
1. প্রোজেক্টটি **GitHub** বা ZIP হিসেবে ডাউনলোড করুন (পিসিতে বা Termux-এ)।
2. পিসিতে একবার `npm install && npm run build` চালিয়ে **`dist/`** ফোল্ডার তৈরি করুন।
   - `dist/` ফোল্ডারের ভেতর থাকবে `index.html`, `assets/`, এবং `src/assets/images/`।

## ধাপ ২: AWebServer-এর `htdocs` ফোল্ডারে কপি করা
1. এন্ড্রয়েডে **AWebServer** অ্যাপ ওপেন করুন।
2. **Document Root** পাথ দেখুন (সাধারণত `/storage/emulated/0/AWebServer/htdocs/` অথবা `/sdcard/htdocs/`)।
3. সরাসরি ওই `htdocs/` ফোল্ডারের ভেতর নিচের ফাইলগুলো কপি করুন (যাতে `/api/...` ও ছবিগুলো সঠিকভাবে লোড হয়):
   - **`dist/` ফোল্ডারের সব ফাইল** (`index.html`, `assets/`, `src/`)
   - **`php-mysql/` ফোল্ডারের সব ফাইল** (`.htaccess`, `api.php`, `config.php`, `documents.php`, `install.php`, `schema.sql`, `seed.sql`)

> **জরুরি:** নিশ্চিত করুন `.htaccess` ফাইলটি কপি হয়েছে (ফাইল ম্যানেজারে **Show hidden files** চালু করুন)।

## ধাপ ৩: Apache ও MariaDB চালু করা
1. **AWebServer** অ্যাপে **Start** দিয়ে **Apache** (HTTP port সাধারণত `8080`) চালু করুন।
2. **MariaDB / MySQL** সার্ভিসটিও চালু করুন (`3306` পোর্ট)।

## ধাপ ৪: এক-ক্লিকে ইনস্টলেশন (`install.php`)
1. ফোনের Chrome ব্রাউজারে ওপেন করুন:
   ```
   http://localhost:8080/install.php
   ```
2. ডিফল্ট AWebServer ডাটাবেজ তথ্য দিন:
   - **Host:** `127.0.0.1`
   - **Port:** `3306`
   - **User:** `root`
   - **Password:** *(ফাঁকা রাখুন)*
3. আপনার **অ্যাডমিন ইমেইল** ও **পাসওয়ার্ড** (কমপক্ষে ৮ অক্ষর) সেট করে **"ডাটাবেজ ইনস্টল ও সেটআপ করুন"** চাপুন।
4. সফল হলে নিরাপত্তার জন্য ফোল্ডার থেকে `install.php` ফাইলটি মুছে ফেলুন।

## ধাপ ৫: পোর্টাল ব্যবহার করা
- **মূল ওয়েবসাইট:** `http://localhost:8080/`
- **অ্যাডমিন প্যানেল:** `http://localhost:8080/admin/login`

## সাধারণ সমস্যার সমাধান
- **404 Error (পেজ রিলোড দিলে):** AWebServer Apache সেটিংসে `mod_rewrite` এবং `AllowOverride All` চালু আছে কিনা ও `.htaccess` ফাইলটি আছে কিনা যাচাই করুন।
- **Database Connection Error:** AWebServer অ্যাপের ভেতর **MariaDB/MySQL** চালু আছে কিনা নিশ্চিত করুন এবং পোর্ট `3306` চেক করুন।
