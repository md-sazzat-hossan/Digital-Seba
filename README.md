# ডিজিটাল সেবা পোর্টাল (Digital Service Portal — Bangladesh)

A mobile-first, full-stack online digital service assistance portal built for Bangladesh. Supports **Bengali (primary)** and **English**, OTP-verified customer accounts, a locked one-time **50% first-order discount**, configurable service forms with document uploads, **bKash & Rocket** merchant-verification payment flows (`৳20` advance deducted from the final fee), automated completion **SMS logs**, and a complete **Admin Dashboard**.

> **Important Notice:** This portal is an independent private online application assistance platform. It is **not** an official government website, never requests government portal passwords or OTPs, and does not guarantee approval of any government application or certificate.

---

## Features

- **5 Categories & 23 Default Services:** Education, National Identity (NID), Birth Registration, Local Government, and Other Online Services — all editable from the Admin Dashboard.
- **Dynamic Application Forms:** Configurable fields per service with JPG, PNG, and PDF upload support (stored outside public static access).
- **One-Time 50% First-Order Discount:** Tracked in the database so cancelling a discounted order never restores discount eligibility.
- **bKash & Rocket Verification Flow:** Customers pay a `৳20` advance and submit a `TrxID`. Orders are **never** auto-confirmed on `TrxID` alone — admins explicitly approve or reject payments.
- **Automated SMS Logging:** Bengali SMS templates logged automatically on OTP, submission, payment approval, additional info requests, and completion (configurable HTTP SMS API endpoint).
- **Dual Deployment Support:**
  - **Node.js + Express (`server.ts`)** for local dev, Render/Railway, or AI Studio Publish.
  - **PHP 8+ & MySQL/MariaDB (`php-mysql/`)** for **InfinityFree**, **cPanel/VPS**, and **Android AWebServer**.

---

## Local Development (Node.js)

```bash
git clone <your-repo-url>
cd <your-repo-folder>
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server on port `3000` |
| `npm test` | Run pricing, discount, validation & SMS unit tests |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Build production frontend (`dist/`) + server (`server.js`) |
| `npm run build:infinityfree` | Build a single upload-ready `infinityfree-deploy/` folder (`dist/` + `php-mysql/` + `.htaccess`) |

### Demo Accounts (Local Node.js Seed)

- **Customer (50% discount eligible):** `01912345678` / `Customer@123`
- **Admin:** `admin@digitalseba.bd` / `Admin@2026!` *(override via `ADMIN_SEED_PASSWORD` before deploying!)*

---

## Deploying to InfinityFree / cPanel (PHP + MySQL)

1. Build the upload-ready folder:
   ```bash
   npm install
   npm run build:infinityfree
   ```
2. On InfinityFree VistaPanel → **MySQL Databases**, create a database and note your **Hostname**, **Database Name**, **Username**, and **Password**.
3. Upload **all contents** of `infinityfree-deploy/` (including the hidden **`.htaccess`** file) directly into your **`htdocs/`** root directory.
4. Visit `https://your-site/install.php`, enter your MySQL credentials and admin password, and run setup.
   - `install.php` connects directly to your pre-created database (no `CREATE DATABASE` privilege required).
5. **Delete `install.php`** immediately after installation completes.

For **Android AWebServer** step-by-step instructions (in Bengali), see [`php-mysql/AWEBSERVER_SETUP_BN.md`](php-mysql/AWEBSERVER_SETUP_BN.md).
For MySQL schema details, bKash/Rocket official merchant API guidance, and SMS gateway configuration, see [`php-mysql/README.md`](php-mysql/README.md).

### GitHub Pages (Static Preview Only)

The repository includes [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which automatically deploys a **read-only service catalog preview** to GitHub Pages when **Settings → Pages → Source: GitHub Actions** is enabled. Because GitHub Pages only serves static HTML/CSS/JS files, it **cannot** run the Node.js backend (`server.ts`), PHP scripts (`php-mysql/`), or a MySQL database. To run accounts, OTP, orders, document uploads, payments, and the admin dashboard live, deploy to **AI Studio Publish**, **Render/Railway** (Node.js), or **InfinityFree / cPanel** (PHP + MySQL using `npm run build:infinityfree`).

---

## Security Notes

- Never commit `.env`, `data/`, `php-mysql/db_config.php`, `php-mysql/installed.lock`, or `php-mysql/private_uploads/`. All of these are ignored in `.gitignore`.
- Set strong `SESSION_SECRET` and `ADMIN_SEED_PASSWORD` environment variables in production.
- Store customer documents outside the public web root and serve them through authenticated routes (`/api/documents/:id` or `documents.php`).
