<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

/**
 * ডিজিটাল সেবা পোর্টাল — Complete PHP 8+ PDO REST API Backend
 * Drop-in companion for compiled frontend (dist/) on Android AWebServer / cPanel / VPS.
 */

dsp_start_session();
dsp_check_csrf();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$route = trim((string)($_GET['route'] ?? ''), '/');
$body = dsp_body();
$pdo = dsp_db();

function dsp_get_settings(PDO $pdo): array {
    $rows = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $val = $r['setting_value'];
        if (in_array($r['setting_key'], ['smsEnabled', 'autoSmsOnComplete', 'autoSmsOnPayment'], true)) {
            $out[$r['setting_key']] = $val === '1' || $val === 'true';
        } else {
            $out[$r['setting_key']] = $val;
        }
    }
    $out['smsApiKeyConfigured'] = (bool)getenv('SMS_API_KEY');
    return $out;
}

function dsp_map_user(array $u): array {
    return [
        'id' => (int)$u['id'],
        'fullName' => $u['full_name'],
        'phone' => $u['phone'],
        'email' => (string)($u['email'] ?? ''),
        'phoneVerified' => (bool)$u['phone_verified'],
        'isActive' => (bool)$u['is_active'],
        'consentGivenAt' => $u['consent_given_at'],
        'createdAt' => $u['created_at'],
        'firstOrderDiscountUsed' => (bool)$u['first_order_discount_used'],
    ];
}

function dsp_map_admin(array $a): array {
    return [
        'id' => (int)$a['id'],
        'fullName' => $a['full_name'],
        'email' => $a['email'],
        'role' => $a['role'],
        'createdAt' => $a['created_at'],
    ];
}

function dsp_map_discount(PDO $pdo): array {
    $d = $pdo->query('SELECT * FROM discounts ORDER BY id ASC LIMIT 1')->fetch();
    if (!$d) {
        return ['id' => 1, 'code' => 'FIRST_ORDER_50', 'nameBn' => 'প্রথম সেবায় ৫০% ছাড়', 'nameEn' => 'First Order 50% Discount', 'percent' => 50, 'advanceAmount' => 20, 'isActive' => true, 'updatedAt' => date('c')];
    }
    return [
        'id' => (int)$d['id'],
        'code' => $d['code'],
        'nameBn' => $d['name_bn'],
        'nameEn' => $d['name_en'],
        'percent' => (int)$d['percent'],
        'advanceAmount' => (float)$d['advance_amount'],
        'isActive' => (bool)$d['is_active'],
        'updatedAt' => $d['updated_at'],
    ];
}

function dsp_fetch_categories(PDO $pdo, bool $includeInactive = false): array {
    $sql = $includeInactive
        ? 'SELECT * FROM service_categories ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM service_categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC';
    return array_map(fn($c) => [
        'id' => (int)$c['id'],
        'slug' => $c['slug'],
        'nameBn' => $c['name_bn'],
        'nameEn' => $c['name_en'],
        'descriptionBn' => (string)($c['description_bn'] ?? ''),
        'descriptionEn' => (string)($c['description_en'] ?? ''),
        'icon' => $c['icon'],
        'isActive' => (bool)$c['is_active'],
        'sortOrder' => (int)$c['sort_order'],
    ], $pdo->query($sql)->fetchAll());
}

function dsp_fetch_services(PDO $pdo, bool $includeInactive = false): array {
    $sql = $includeInactive
        ? 'SELECT * FROM services ORDER BY category_id ASC, id ASC'
        : 'SELECT * FROM services WHERE is_active = 1 ORDER BY category_id ASC, id ASC';
    $services = $pdo->query($sql)->fetchAll();
    $fields = $pdo->query('SELECT * FROM service_form_fields ORDER BY sort_order ASC, id ASC')->fetchAll();
    $byService = [];
    foreach ($fields as $f) {
        $byService[(int)$f['service_id']][] = [
            'id' => (int)$f['id'],
            'serviceId' => (int)$f['service_id'],
            'fieldKey' => $f['field_key'],
            'labelBn' => $f['label_bn'],
            'labelEn' => $f['label_en'],
            'fieldType' => $f['field_type'],
            'required' => (bool)$f['is_required'],
            'placeholderBn' => (string)($f['placeholder_bn'] ?? ''),
            'placeholderEn' => (string)($f['placeholder_en'] ?? ''),
            'options' => json_decode((string)($f['options_json'] ?? '[]'), true) ?: [],
            'sortOrder' => (int)$f['sort_order'],
        ];
    }
    return array_map(fn($s) => [
        'id' => (int)$s['id'],
        'categoryId' => (int)$s['category_id'],
        'slug' => $s['slug'],
        'nameBn' => $s['name_bn'],
        'nameEn' => $s['name_en'],
        'descriptionBn' => $s['description_bn'],
        'descriptionEn' => $s['description_en'],
        'icon' => $s['icon'],
        'regularFee' => (float)$s['regular_fee'],
        'requiredDocsBn' => json_decode((string)($s['required_docs_json'] ?? '[]'), true) ?: [],
        'requiredDocsEn' => json_decode((string)($s['required_docs_json'] ?? '[]'), true) ?: [],
        'requiredInfoBn' => (string)($s['required_info_bn'] ?? ''),
        'requiredInfoEn' => (string)($s['required_info_en'] ?? ''),
        'processingTimeBn' => (string)($s['processing_time_bn'] ?? ''),
        'processingTimeEn' => (string)($s['processing_time_en'] ?? ''),
        'discountEligible' => (bool)$s['discount_eligible'],
        'isActive' => (bool)$s['is_active'],
        'formFields' => $byService[(int)$s['id']] ?? [],
    ], $services);
}

function dsp_map_application(PDO $pdo, array $a): array {
    $dStmt = $pdo->prepare('SELECT * FROM application_documents WHERE application_id = ?');
    $dStmt->execute([(int)$a['id']]);
    $docs = array_map(fn($d) => [
        'id' => (int)$d['id'],
        'applicationId' => (int)$d['application_id'],
        'originalName' => $d['original_name'],
        'mimeType' => $d['mime_type'],
        'sizeBytes' => (int)$d['size_bytes'],
        'uploadedAt' => $d['uploaded_at'],
        'url' => './documents.php?id=' . (int)$d['id'],
    ], $dStmt->fetchAll());

    return [
        'id' => (int)$a['id'],
        'applicationCode' => $a['application_code'],
        'userId' => (int)$a['user_id'],
        'userName' => $a['user_name'] ?? 'গ্রাহক',
        'userPhone' => $a['user_phone'] ?? '',
        'serviceId' => (int)$a['service_id'],
        'serviceNameBn' => $a['service_name_bn'] ?? '',
        'serviceNameEn' => $a['service_name_en'] ?? '',
        'categoryId' => isset($a['category_id']) ? (int)$a['category_id'] : null,
        'formData' => json_decode((string)$a['form_data_json'], true) ?: [],
        'originalFee' => (float)$a['original_fee'],
        'discountPercent' => (int)$a['discount_percent'],
        'discountAmount' => (float)$a['discount_amount'],
        'finalFee' => (float)$a['final_fee'],
        'advanceRequired' => (float)$a['advance_required'],
        'paidAmount' => (float)$a['paid_amount'],
        'remainingAmount' => (float)$a['remaining_amount'],
        'status' => $a['status'],
        'customerNotes' => (string)($a['customer_notes'] ?? ''),
        'adminNotes' => (string)($a['admin_notes'] ?? ''),
        'infoRequestMessage' => (string)($a['info_request_message'] ?? ''),
        'consentAccepted' => (bool)$a['consent_accepted'],
        'createdAt' => $a['created_at'],
        'updatedAt' => $a['updated_at'],
        'documents' => $docs,
    ];
}

function dsp_map_payment(array $p): array {
    return [
        'id' => (int)$p['id'],
        'applicationId' => (int)$p['application_id'],
        'applicationCode' => $p['application_code'] ?? '',
        'serviceNameBn' => $p['service_name_bn'] ?? '',
        'serviceNameEn' => $p['service_name_en'] ?? '',
        'userId' => (int)$p['user_id'],
        'userName' => $p['user_name'] ?? '',
        'userPhone' => $p['user_phone'] ?? '',
        'method' => $p['method'],
        'type' => $p['payment_type'],
        'amount' => (float)$p['amount'],
        'transactionId' => $p['transaction_id'],
        'senderNumber' => $p['sender_number'],
        'status' => $p['status'],
        'adminNote' => (string)($p['admin_note'] ?? ''),
        'verifiedBy' => $p['verified_by_name'] ?? null,
        'verifiedAt' => $p['verified_at'] ?? null,
        'createdAt' => $p['created_at'],
    ];
}

function dsp_log_sms(PDO $pdo, ?int $userId, ?int $appId, string $phone, string $eventType, string $message): void {
    $stmt = $pdo->prepare('INSERT INTO sms_logs (user_id, application_id, recipient_phone, event_type, message, status, provider_response) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$userId, $appId, $phone, $eventType, $message, 'sent', 'LOGGED_LOCAL_GATEWAY']);
}

function dsp_log_activity(PDO $pdo, int $adminId, string $action, string $type, string $targetId): void {
    $stmt = $pdo->prepare('INSERT INTO admin_activity_logs (admin_id, action, target_type, target_id) VALUES (?, ?, ?, ?)');
    $stmt->execute([$adminId, $action, $type, $targetId]);
}

try {
    // 1. BOOTSTRAP
    if ($method === 'GET' && $route === 'bootstrap') {
        $user = null;
        if (!empty($_SESSION['dsp_user_id'])) {
            $st = $pdo->prepare('SELECT * FROM users WHERE id = ? AND is_active = 1 LIMIT 1');
            $st->execute([(int)$_SESSION['dsp_user_id']]);
            if ($row = $st->fetch()) {
                $user = dsp_map_user($row);
            }
        }
        $admin = null;
        if (!empty($_SESSION['dsp_admin_id'])) {
            $st = $pdo->prepare('SELECT * FROM admins WHERE id = ? AND is_active = 1 LIMIT 1');
            $st->execute([(int)$_SESSION['dsp_admin_id']]);
            if ($row = $st->fetch()) {
                $admin = dsp_map_admin($row);
            }
        }
        dsp_json([
            'categories' => dsp_fetch_categories($pdo, false),
            'services' => dsp_fetch_services($pdo, false),
            'discount' => dsp_map_discount($pdo),
            'settings' => dsp_get_settings($pdo),
            'user' => $user,
            'admin' => $admin,
        ]);
    }

    // 2. CONTACT FORM
    if ($method === 'POST' && $route === 'contact') {
        $name = trim((string)($body['name'] ?? ''));
        $phone = dsp_normalize_phone((string)($body['phone'] ?? ''));
        $msg = trim((string)($body['message'] ?? ''));
        if ($name === '' || !dsp_valid_phone($phone) || $msg === '') {
            dsp_json(['error' => 'নাম, সঠিক মোবাইল নম্বর এবং বার্তা আবশ্যক।'], 400);
        }
        $st = $pdo->prepare('INSERT INTO contact_messages (name, phone, email, subject, message) VALUES (?, ?, ?, ?, ?)');
        $st->execute([$name, $phone, trim((string)($body['email'] ?? '')), trim((string)($body['subject'] ?? '')), $msg]);
        dsp_json(['ok' => true, 'message' => 'আপনার বার্তা সফলভাবে গ্রহণ করা হয়েছে।'], 201);
    }

    // 3. REQUEST OTP
    if ($method === 'POST' && $route === 'auth/request-otp') {
        $phone = dsp_normalize_phone((string)($body['phone'] ?? ''));
        $purpose = ($body['purpose'] ?? 'register') === 'reset' ? 'reset' : 'register';
        if (!dsp_valid_phone($phone)) {
            dsp_json(['error' => 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন।'], 400);
        }
        $exists = $pdo->prepare('SELECT id FROM users WHERE phone = ? LIMIT 1');
        $exists->execute([$phone]);
        $found = (bool)$exists->fetch();
        if ($purpose === 'register' && $found) {
            dsp_json(['error' => 'এই মোবাইল নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে।'], 409);
        }
        if ($purpose === 'reset' && !$found) {
            dsp_json(['error' => 'এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি।'], 404);
        }
        $code = (string)random_int(100000, 999999);
        $expires = date('Y-m-d H:i:s', time() + 300);
        $pdo->prepare('INSERT INTO otp_codes (phone, purpose, code_hash, expires_at) VALUES (?, ?, ?, ?)')
            ->execute([$phone, $purpose, hash('sha256', "{$phone}:{$code}"), $expires]);
        dsp_log_sms($pdo, null, null, $phone, 'otp', "ডিজিটাল সেবা পোর্টাল OTP কোড: {$code}।");
        dsp_json(['ok' => true, 'expiresAt' => $expires, 'sandboxOtp' => getenv('SMS_API_KEY') ? null : $code]);
    }

    // 4. REGISTER
    if ($method === 'POST' && $route === 'auth/register') {
        $fullName = trim((string)($body['fullName'] ?? ''));
        $phone = dsp_normalize_phone((string)($body['phone'] ?? ''));
        $email = trim((string)($body['email'] ?? ''));
        $password = (string)($body['password'] ?? '');
        $otpCode = trim((string)($body['otpCode'] ?? ''));
        if (mb_strlen($fullName) < 2 || !dsp_valid_phone($phone) || strlen($password) < 6 || empty($body['consentAccepted'])) {
            dsp_json(['error' => 'সকল আবশ্যক তথ্য ও সম্মতি সঠিকভাবে পূরণ করুন।'], 400);
        }
        $otpSt = $pdo->prepare('SELECT * FROM otp_codes WHERE phone = ? AND purpose = "register" AND consumed = 0 ORDER BY id DESC LIMIT 1');
        $otpSt->execute([$phone]);
        $otp = $otpSt->fetch();
        if (!$otp || strtotime($otp['expires_at']) < time() || !hash_equals($otp['code_hash'], hash('sha256', "{$phone}:{$otpCode}"))) {
            dsp_json(['error' => 'ভুল অথবা মেয়াদোত্তীর্ণ OTP কোড।'], 400);
        }
        $pdo->prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?')->execute([(int)$otp['id']]);
        $ins = $pdo->prepare('INSERT INTO users (full_name, phone, email, password_hash, phone_verified, is_active, first_order_discount_used, consent_given_at) VALUES (?, ?, ?, ?, 1, 1, 0, NOW())');
        $ins->execute([$fullName, $phone, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $uid = (int)$pdo->lastInsertId();
        $_SESSION['dsp_user_id'] = $uid;
        $uRow = $pdo->query("SELECT * FROM users WHERE id = {$uid}")->fetch();
        dsp_json(['user' => dsp_map_user($uRow)], 201);
    }

    // 5. CUSTOMER LOGIN / LOGOUT / RESET
    if ($method === 'POST' && $route === 'auth/login') {
        $phone = dsp_normalize_phone((string)($body['phone'] ?? ''));
        $password = (string)($body['password'] ?? '');
        $st = $pdo->prepare('SELECT * FROM users WHERE phone = ? LIMIT 1');
        $st->execute([$phone]);
        $u = $st->fetch();
        if (!$u || !password_verify($password, $u['password_hash'])) {
            dsp_json(['error' => 'মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়।'], 401);
        }
        if ((int)$u['is_active'] !== 1) {
            dsp_json(['error' => 'আপনার অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে।'], 403);
        }
        $_SESSION['dsp_user_id'] = (int)$u['id'];
        dsp_json(['user' => dsp_map_user($u)]);
    }

    if ($method === 'POST' && $route === 'auth/reset-password') {
        $phone = dsp_normalize_phone((string)($body['phone'] ?? ''));
        $otpCode = trim((string)($body['otpCode'] ?? ''));
        $newPass = (string)($body['newPassword'] ?? '');
        if (strlen($newPass) < 6) dsp_json(['error' => 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'], 400);
        $otpSt = $pdo->prepare('SELECT * FROM otp_codes WHERE phone = ? AND purpose = "reset" AND consumed = 0 ORDER BY id DESC LIMIT 1');
        $otpSt->execute([$phone]);
        $otp = $otpSt->fetch();
        if (!$otp || strtotime($otp['expires_at']) < time() || !hash_equals($otp['code_hash'], hash('sha256', "{$phone}:{$otpCode}"))) {
            dsp_json(['error' => 'বৈধ OTP কোড পাওয়া যায়নি।'], 400);
        }
        $pdo->prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?')->execute([(int)$otp['id']]);
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE phone = ?')->execute([password_hash($newPass, PASSWORD_DEFAULT), $phone]);
        dsp_json(['ok' => true, 'message' => 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।']);
    }

    if ($method === 'POST' && $route === 'auth/logout') {
        unset($_SESSION['dsp_user_id']);
        dsp_json(['ok' => true]);
    }

    // 6. CUSTOMER DASHBOARD
    if ($method === 'GET' && $route === 'customer/dashboard') {
        $uid = dsp_require_customer();
        $uRow = $pdo->prepare('SELECT * FROM users WHERE id = ?');
        $uRow->execute([$uid]);
        $user = dsp_map_user($uRow->fetch());

        $appsSt = $pdo->prepare('SELECT a.*, u.full_name AS user_name, u.phone AS user_phone, s.name_bn AS service_name_bn, s.name_en AS service_name_en, s.category_id FROM applications a JOIN users u ON u.id = a.user_id JOIN services s ON s.id = a.service_id WHERE a.user_id = ? ORDER BY a.created_at DESC');
        $appsSt->execute([$uid]);
        $apps = array_map(fn($r) => dsp_map_application($pdo, $r), $appsSt->fetchAll());

        $paySt = $pdo->prepare('SELECT p.*, u.full_name AS user_name, u.phone AS user_phone, a.application_code, s.name_bn AS service_name_bn, s.name_en AS service_name_en FROM payments p JOIN users u ON u.id = p.user_id JOIN applications a ON a.id = p.application_id JOIN services s ON s.id = a.service_id WHERE p.user_id = ? ORDER BY p.created_at DESC');
        $paySt->execute([$uid]);
        $payments = array_map('dsp_map_payment', $paySt->fetchAll());

        $notifSt = $pdo->prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10');
        $notifSt->execute([$uid]);
        $notifications = array_map(fn($n) => [
            'id' => (int)$n['id'],
            'userId' => (int)$n['user_id'],
            'titleBn' => $n['title_bn'],
            'titleEn' => $n['title_en'],
            'bodyBn' => $n['body_bn'],
            'bodyEn' => $n['body_en'],
            'isRead' => (bool)$n['is_read'],
            'createdAt' => $n['created_at'],
        ], $notifSt->fetchAll());

        $due = 0.0;
        $pending = 0; $processing = 0; $completed = 0;
        foreach ($apps as $a) {
            if ($a['status'] !== 'cancelled') $due += $a['remainingAmount'];
            if (in_array($a['status'], ['pending_payment', 'payment_verification', 'additional_info_required'], true)) $pending++;
            if (in_array($a['status'], ['application_received', 'processing'], true)) $processing++;
            if ($a['status'] === 'completed') $completed++;
        }

        dsp_json([
            'user' => $user,
            'stats' => [
                'totalApplications' => count($apps),
                'pendingApplications' => $pending,
                'processingApplications' => $processing,
                'completedApplications' => $completed,
                'paymentDue' => $due,
            ],
            'applications' => $apps,
            'payments' => $payments,
            'notifications' => $notifications,
            'discount' => dsp_map_discount($pdo),
        ]);
    }

    // 7. UPDATE PROFILE / DELETE ACCOUNT
    if ($method === 'PUT' && $route === 'customer/profile') {
        $uid = dsp_require_customer();
        $name = trim((string)($body['fullName'] ?? ''));
        $email = trim((string)($body['email'] ?? ''));
        if (mb_strlen($name) < 2) dsp_json(['error' => 'পূর্ণ নাম লিখুন।'], 400);
        $pdo->prepare('UPDATE users SET full_name = ?, email = ? WHERE id = ?')->execute([$name, $email, $uid]);
        $row = $pdo->query("SELECT * FROM users WHERE id = {$uid}")->fetch();
        dsp_json(['user' => dsp_map_user($row)]);
    }

    if ($method === 'DELETE' && $route === 'customer/account') {
        $uid = dsp_require_customer();
        $pdo->prepare('UPDATE users SET is_active = 0, full_name = "মুছে ফেলা গ্রাহক", email = "" WHERE id = ?')->execute([$uid]);
        unset($_SESSION['dsp_user_id']);
        dsp_json(['ok' => true]);
    }

    // 8. CREATE APPLICATION (with anti-abuse first-order 50% discount lock)
    if ($method === 'POST' && $route === 'customer/applications') {
        $uid = dsp_require_customer();
        $serviceId = (int)($body['serviceId'] ?? 0);
        $sSt = $pdo->prepare('SELECT * FROM services WHERE id = ? AND is_active = 1 LIMIT 1');
        $sSt->execute([$serviceId]);
        $service = $sSt->fetch();
        if (!$service) dsp_json(['error' => 'নির্বাচিত সেবাটি পাওয়া যায়নি।'], 404);
        if (empty($body['consentAccepted'])) dsp_json(['error' => 'তথ্য প্রক্রিয়াকরণের সম্মতি আবশ্যক।'], 400);

        $uSt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $uSt->execute([$uid]);
        $user = $uSt->fetch();

        $duCheck = $pdo->prepare('SELECT id FROM discount_usage WHERE user_id = ? LIMIT 1');
        $duCheck->execute([$uid]);
        $hasUsed = ((int)$user['first_order_discount_used'] === 1) || (bool)$duCheck->fetch();

        $discount = dsp_map_discount($pdo);
        $regularFee = (float)$service['regular_fee'];
        $eligible = $discount['isActive'] && (int)$service['discount_eligible'] === 1 && !$hasUsed && $discount['percent'] > 0;
        $discPct = $eligible ? (int)$discount['percent'] : 0;
        $discAmt = $eligible ? round(($regularFee * $discPct) / 100) : 0;
        $finalFee = max(0, $regularFee - $discAmt);
        $adv = min((float)$discount['advanceAmount'], $finalFee);

        $pdo->beginTransaction();
        $nextSeq = (int)$pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM applications')->fetchColumn();
        $appCode = sprintf('DSP-2026-%05d', $nextSeq);
        $formJson = json_encode($body['formData'] ?? [], JSON_UNESCAPED_UNICODE);

        $ins = $pdo->prepare('INSERT INTO applications (application_code, user_id, service_id, form_data_json, original_fee, discount_percent, discount_amount, final_fee, advance_required, paid_amount, remaining_amount, status, customer_notes, consent_accepted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, "pending_payment", ?, 1)');
        $ins->execute([$appCode, $uid, $serviceId, $formJson, $regularFee, $discPct, $discAmt, $finalFee, $adv, $finalFee, trim((string)($body['customerNotes'] ?? ''))]);
        $appId = (int)$pdo->lastInsertId();

        // Save base64 uploaded documents safely
        $allowed = ['image/jpeg' => 'jpg', 'image/jpg' => 'jpg', 'image/png' => 'png', 'application/pdf' => 'pdf'];
        $docs = is_array($body['documents'] ?? null) ? array_slice($body['documents'], 0, 5) : [];
        foreach ($docs as $doc) {
            $mime = strtolower((string)($doc['mimeType'] ?? ''));
            if (!isset($allowed[$mime]) || empty($doc['dataBase64'])) continue;
            $rawB64 = (string)$doc['dataBase64'];
            if (str_contains($rawB64, ',')) $rawB64 = explode(',', $rawB64, 2)[1];
            $bin = base64_decode($rawB64, true);
            if ($bin === false || strlen($bin) === 0 || strlen($bin) > 5 * 1024 * 1024) continue;
            $stored = $appCode . '_' . bin2hex(random_bytes(5)) . '.' . $allowed[$mime];
            file_put_contents(dsp_upload_dir() . DIRECTORY_SEPARATOR . $stored, $bin);
            $pdo->prepare('INSERT INTO application_documents (application_id, original_name, stored_path, mime_type, size_bytes) VALUES (?, ?, ?, ?, ?)')
                ->execute([$appId, substr((string)($doc['name'] ?? 'document'), 0, 180), $stored, $mime, strlen($bin)]);
        }

        // Lock first-order discount immediately (prevents cancel-and-reapply abuse)
        if ($eligible && $discAmt > 0) {
            $pdo->prepare('UPDATE users SET first_order_discount_used = 1 WHERE id = ?')->execute([$uid]);
            $pdo->prepare('INSERT IGNORE INTO discount_usage (discount_id, user_id, application_id, discount_amount) VALUES (?, ?, ?, ?)')
                ->execute([(int)$discount['id'], $uid, $appId, $discAmt]);
        }

        // Optional advance payment submission
        $pm = (string)($body['paymentMethod'] ?? '');
        $trx = strtoupper(trim((string)($body['transactionId'] ?? '')));
        if (in_array($pm, ['bkash', 'rocket'], true) && $trx !== '' && dsp_valid_trx($trx)) {
            $sender = dsp_normalize_phone((string)($body['senderNumber'] ?? $user['phone']));
            $pdo->prepare('INSERT INTO payments (application_id, user_id, method, payment_type, amount, transaction_id, sender_number, status) VALUES (?, ?, ?, "advance", ?, ?, ?, "pending_verification")')
                ->execute([$appId, $uid, $pm, $adv, $trx, dsp_valid_phone($sender) ? $sender : $user['phone']]);
            $pdo->prepare('UPDATE applications SET status = "payment_verification" WHERE id = ?')->execute([$appId]);
        }

        dsp_log_sms($pdo, $uid, $appId, $user['phone'], 'application_received', "প্রিয় গ্রাহক, আপনার আবেদন গ্রহণ করা হয়েছে। আবেদন আইডি: #{$appCode}।");
        $pdo->commit();

        $appRow = $pdo->query("SELECT a.*, u.full_name AS user_name, u.phone AS user_phone, s.name_bn AS service_name_bn, s.name_en AS service_name_en, s.category_id FROM applications a JOIN users u ON u.id = a.user_id JOIN services s ON s.id = a.service_id WHERE a.id = {$appId}")->fetch();
        $userRow = $pdo->query("SELECT * FROM users WHERE id = {$uid}")->fetch();
        dsp_json(['application' => dsp_map_application($pdo, $appRow), 'user' => dsp_map_user($userRow)], 201);
    }

    // 9. SUBMIT PAYMENT FOR EXISTING APPLICATION
    if ($method === 'POST' && preg_match('#^customer/applications/(\d+)/payments$#', $route, $m)) {
        $uid = dsp_require_customer();
        $appId = (int)$m[1];
        $st = $pdo->prepare('SELECT * FROM applications WHERE id = ? AND user_id = ? LIMIT 1');
        $st->execute([$appId, $uid]);
        $app = $st->fetch();
        if (!$app) dsp_json(['error' => 'আবেদন পাওয়া যায়নি।'], 404);
        $pm = (string)($body['method'] ?? '');
        $type = ($body['type'] ?? 'advance') === 'remaining' ? 'remaining' : 'advance';
        $trx = strtoupper(trim((string)($body['transactionId'] ?? '')));
        if (!in_array($pm, ['bkash', 'rocket'], true) || !dsp_valid_trx($trx)) {
            dsp_json(['error' => 'সঠিক পেমেন্ট পদ্ধতি ও Transaction ID দিন।'], 400);
        }
        $amount = $type === 'advance' ? min((float)$app['advance_required'], (float)$app['remaining_amount']) : (float)$app['remaining_amount'];
        $uPhone = (string)$pdo->query("SELECT phone FROM users WHERE id = {$uid}")->fetchColumn();
        $sender = dsp_normalize_phone((string)($body['senderNumber'] ?? $uPhone));
        $pdo->prepare('INSERT INTO payments (application_id, user_id, method, payment_type, amount, transaction_id, sender_number, status) VALUES (?, ?, ?, ?, ?, ?, ?, "pending_verification")')
            ->execute([$appId, $uid, $pm, $type, $amount, $trx, dsp_valid_phone($sender) ? $sender : $uPhone]);
        if ($app['status'] === 'pending_payment') {
            $pdo->prepare('UPDATE applications SET status = "payment_verification" WHERE id = ?')->execute([$appId]);
        }
        dsp_json(['ok' => true], 201);
    }

    // 10. ADMIN AUTH
    if ($method === 'POST' && $route === 'admin/login') {
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        $st = $pdo->prepare('SELECT * FROM admins WHERE LOWER(email) = ? AND is_active = 1 LIMIT 1');
        $st->execute([$email]);
        $admin = $st->fetch();
        if (!$admin || !password_verify($password, $admin['password_hash'])) {
            dsp_json(['error' => 'অ্যাডমিন ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।'], 401);
        }
        $_SESSION['dsp_admin_id'] = (int)$admin['id'];
        dsp_log_activity($pdo, (int)$admin['id'], 'অ্যাডমিন প্যানেলে লগইন করেছেন', 'admin', (string)$admin['id']);
        dsp_json(['admin' => dsp_map_admin($admin)]);
    }

    if ($method === 'POST' && $route === 'admin/logout') {
        unset($_SESSION['dsp_admin_id']);
        dsp_json(['ok' => true]);
    }

    // 11. ADMIN OVERVIEW
    if ($method === 'GET' && $route === 'admin/overview') {
        dsp_require_admin();
        $users = array_map('dsp_map_user', $pdo->query('SELECT * FROM users ORDER BY created_at DESC')->fetchAll());
        $apps = array_map(fn($r) => dsp_map_application($pdo, $r), $pdo->query('SELECT a.*, u.full_name AS user_name, u.phone AS user_phone, s.name_bn AS service_name_bn, s.name_en AS service_name_en, s.category_id FROM applications a JOIN users u ON u.id = a.user_id JOIN services s ON s.id = a.service_id ORDER BY a.created_at DESC')->fetchAll());
        $payments = array_map('dsp_map_payment', $pdo->query('SELECT p.*, u.full_name AS user_name, u.phone AS user_phone, a.application_code, s.name_bn AS service_name_bn, s.name_en AS service_name_en, adm.full_name AS verified_by_name FROM payments p JOIN users u ON u.id = p.user_id JOIN applications a ON a.id = p.application_id JOIN services s ON s.id = a.service_id LEFT JOIN admins adm ON adm.id = p.verified_by_admin_id ORDER BY p.created_at DESC')->fetchAll());
        $revenue = array_sum(array_map(fn($p) => $p['status'] === 'approved' ? $p['amount'] : 0, $payments));
        $outstanding = array_sum(array_map(fn($a) => $a['status'] !== 'cancelled' ? $a['remainingAmount'] : 0, $apps));
        $du = $pdo->query('SELECT du.*, u.full_name AS user_name, u.phone AS user_phone, a.application_code FROM discount_usage du JOIN users u ON u.id = du.user_id JOIN applications a ON a.id = du.application_id ORDER BY du.used_at DESC')->fetchAll();
        $smsLogs = $pdo->query('SELECT * FROM sms_logs ORDER BY created_at DESC LIMIT 100')->fetchAll();
        $actLogs = $pdo->query('SELECT l.*, adm.full_name AS admin_name FROM admin_activity_logs l JOIN admins adm ON adm.id = l.admin_id ORDER BY l.created_at DESC LIMIT 50')->fetchAll();
        $contacts = $pdo->query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 50')->fetchAll();

        dsp_json([
            'stats' => [
                'totalCustomers' => count($users),
                'activeCustomers' => count(array_filter($users, fn($u) => $u['isActive'])),
                'totalApplications' => count($apps),
                'pendingApplications' => count(array_filter($apps, fn($a) => in_array($a['status'], ['pending_payment', 'payment_verification', 'additional_info_required'], true))),
                'processingApplications' => count(array_filter($apps, fn($a) => in_array($a['status'], ['application_received', 'processing'], true))),
                'completedApplications' => count(array_filter($apps, fn($a) => $a['status'] === 'completed')),
                'totalRevenue' => $revenue,
                'pendingPayments' => count(array_filter($payments, fn($p) => $p['status'] === 'pending_verification')),
                'outstandingBalances' => $outstanding,
                'discountUsageCount' => count($du),
                'totalDiscountGiven' => array_sum(array_map(fn($x) => (float)$x['discount_amount'], $du)),
            ],
            'customers' => $users,
            'categories' => dsp_fetch_categories($pdo, true),
            'services' => dsp_fetch_services($pdo, true),
            'applications' => $apps,
            'payments' => $payments,
            'discount' => dsp_map_discount($pdo),
            'discountUsage' => array_map(fn($d) => [
                'id' => (int)$d['id'], 'userId' => (int)$d['user_id'], 'userName' => $d['user_name'], 'userPhone' => $d['user_phone'],
                'applicationId' => (int)$d['application_id'], 'applicationCode' => $d['application_code'],
                'discountAmount' => (float)$d['discount_amount'], 'usedAt' => $d['used_at'],
            ], $du),
            'smsLogs' => array_map(fn($s) => [
                'id' => (int)$s['id'], 'userId' => $s['user_id'] ? (int)$s['user_id'] : null,
                'applicationId' => $s['application_id'] ? (int)$s['application_id'] : null,
                'recipientPhone' => $s['recipient_phone'], 'eventType' => $s['event_type'],
                'message' => $s['message'], 'status' => $s['status'],
                'providerResponse' => (string)($s['provider_response'] ?? ''), 'createdAt' => $s['created_at'],
            ], $smsLogs),
            'settings' => dsp_get_settings($pdo),
            'activityLogs' => array_map(fn($l) => [
                'id' => (int)$l['id'], 'adminId' => (int)$l['admin_id'], 'adminName' => $l['admin_name'],
                'action' => $l['action'], 'targetType' => $l['target_type'], 'targetId' => $l['target_id'], 'createdAt' => $l['created_at'],
            ], $actLogs),
            'contactMessages' => array_map(fn($c) => [
                'id' => (int)$c['id'], 'name' => $c['name'], 'phone' => $c['phone'], 'email' => (string)($c['email'] ?? ''),
                'subject' => (string)($c['subject'] ?? ''), 'message' => $c['message'], 'createdAt' => $c['created_at'],
            ], $contacts),
        ]);
    }

    // 12. ADMIN PAYMENT VERIFICATION
    if ($method === 'PATCH' && preg_match('#^admin/payments/(\d+)$#', $route, $m)) {
        $adminId = dsp_require_admin();
        $payId = (int)$m[1];
        $newStatus = (string)($body['status'] ?? '');
        if (!in_array($newStatus, ['approved', 'rejected'], true)) dsp_json(['error' => 'সঠিক স্ট্যাটাস দিন।'], 400);

        $st = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
        $st->execute([$payId]);
        $pay = $st->fetch();
        if (!$pay) dsp_json(['error' => 'পেমেন্ট পাওয়া যায়নি।'], 404);

        $pdo->prepare('UPDATE payments SET status = ?, admin_note = ?, verified_by_admin_id = ?, verified_at = NOW() WHERE id = ?')
            ->execute([$newStatus, trim((string)($body['adminNote'] ?? '')), $adminId, $payId]);

        $appId = (int)$pay['application_id'];
        $totalApproved = (float)$pdo->query("SELECT COALESCE(SUM(amount), 0) FROM payments WHERE application_id = {$appId} AND status = 'approved'")->fetchColumn();
        $app = $pdo->query("SELECT * FROM applications WHERE id = {$appId}")->fetch();
        $rem = max(0, (float)$app['final_fee'] - $totalApproved);
        $nextAppStatus = $app['status'];
        if ($newStatus === 'approved' && in_array($app['status'], ['pending_payment', 'payment_verification'], true)) {
            $nextAppStatus = 'application_received';
        }
        $pdo->prepare('UPDATE applications SET paid_amount = ?, remaining_amount = ?, status = ? WHERE id = ?')
            ->execute([$totalApproved, $rem, $nextAppStatus, $appId]);

        if ($newStatus === 'approved') {
            $phone = (string)$pdo->query("SELECT phone FROM users WHERE id = " . (int)$pay['user_id'])->fetchColumn();
            dsp_log_sms($pdo, (int)$pay['user_id'], $appId, $phone, 'payment_confirmed', "প্রিয় গ্রাহক, আবেদন #{$app['application_code']} এর ৳{$pay['amount']} পেমেন্ট অনুমোদিত হয়েছে। অবশিষ্ট ফি: ৳{$rem}।");
        }
        dsp_log_activity($pdo, $adminId, "পেমেন্ট {$newStatus} ({$pay['transaction_id']})", 'payment', $pay['transaction_id']);
        dsp_json(['ok' => true]);
    }

    // 13. ADMIN APPLICATION STATUS UPDATE (+ AUTO COMPLETION SMS)
    if ($method === 'PATCH' && preg_match('#^admin/applications/(\d+)$#', $route, $m)) {
        $adminId = dsp_require_admin();
        $appId = (int)$m[1];
        $app = $pdo->query("SELECT * FROM applications WHERE id = {$appId}")->fetch();
        if (!$app) dsp_json(['error' => 'আবেদন পাওয়া যায়নি।'], 404);
        $newStatus = (string)($body['status'] ?? $app['status']);
        $pdo->prepare('UPDATE applications SET status = ?, admin_notes = ?, info_request_message = ? WHERE id = ?')
            ->execute([$newStatus, trim((string)($body['adminNotes'] ?? '')), trim((string)($body['infoRequestMessage'] ?? '')), $appId]);
        if ($newStatus === 'completed' && $app['status'] !== 'completed') {
            $phone = (string)$pdo->query("SELECT phone FROM users WHERE id = " . (int)$app['user_id'])->fetchColumn();
            dsp_log_sms($pdo, (int)$app['user_id'], $appId, $phone, 'application_completed', "প্রিয় গ্রাহক, আপনার আবেদনটি সফলভাবে সম্পন্ন হয়েছে। আবেদন আইডি: #{$app['application_code']}। বিস্তারিত জানতে আমাদের ওয়েবসাইটে লগইন করুন। ধন্যবাদ।");
        }
        dsp_log_activity($pdo, $adminId, "আবেদন স্ট্যাটাস: {$newStatus}", 'application', $app['application_code']);
        dsp_json(['ok' => true]);
    }

    // 14. ADMIN CUSTOMER / DISCOUNT / SMS / SETTINGS
    if ($method === 'PATCH' && preg_match('#^admin/customers/(\d+)$#', $route, $m)) {
        dsp_require_admin();
        $pdo->prepare('UPDATE users SET is_active = ? WHERE id = ?')->execute([!empty($body['isActive']) ? 1 : 0, (int)$m[1]]);
        dsp_json(['ok' => true]);
    }

    if ($method === 'PUT' && $route === 'admin/discount') {
        dsp_require_admin();
        $pdo->prepare('UPDATE discounts SET is_active = ?, percent = ?, advance_amount = ? WHERE id = 1')
            ->execute([!empty($body['isActive']) ? 1 : 0, (int)($body['percent'] ?? 50), (float)($body['advanceAmount'] ?? 20)]);
        dsp_json(['ok' => true]);
    }

    if ($method === 'POST' && $route === 'admin/sms/send') {
        dsp_require_admin();
        $phone = dsp_normalize_phone((string)($body['recipientPhone'] ?? ''));
        $msg = trim((string)($body['message'] ?? ''));
        if (!dsp_valid_phone($phone) || $msg === '') dsp_json(['error' => 'সঠিক নম্বর ও বার্তা লিখুন।'], 400);
        dsp_log_sms($pdo, null, null, $phone, 'manual', $msg);
        dsp_json(['ok' => true], 201);
    }

    if ($method === 'PUT' && $route === 'admin/settings') {
        dsp_require_admin();
        $ins = $pdo->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
        foreach ($body as $k => $v) {
            if (is_bool($v)) $v = $v ? '1' : '0';
            if (is_scalar($v)) $ins->execute([(string)$k, (string)$v]);
        }
        dsp_json(['ok' => true]);
    }

    // 15. CUSTOMER REPLY TO INFO REQUEST
    if ($method === 'POST' && preg_match('#^customer/applications/(\d+)/reply-info$#', $route, $m)) {
        $uid = dsp_require_customer();
        $appId = (int)$m[1];
        $msg = trim((string)($body['message'] ?? ''));
        if ($msg === '') dsp_json(['error' => 'প্রয়োজনীয় তথ্য লিখুন।'], 400);
        $st = $pdo->prepare('SELECT customer_notes FROM applications WHERE id = ? AND user_id = ? LIMIT 1');
        $st->execute([$appId, $uid]);
        $row = $st->fetch();
        if (!$row) dsp_json(['error' => 'আবেদন পাওয়া যায়নি।'], 404);
        $updatedNotes = trim(((string)$row['customer_notes']) . "\n[গ্রাহকের অতিরিক্ত তথ্য]: " . $msg);
        $pdo->prepare('UPDATE applications SET customer_notes = ?, status = "processing" WHERE id = ?')->execute([$updatedNotes, $appId]);
        dsp_json(['ok' => true]);
    }

    // 16. ADMIN CATEGORIES CRUD
    if ($method === 'POST' && $route === 'admin/categories') {
        $adminId = dsp_require_admin();
        $nameBn = trim((string)($body['nameBn'] ?? ''));
        $nameEn = trim((string)($body['nameEn'] ?? $nameBn));
        if ($nameBn === '') dsp_json(['error' => 'বিভাগের নাম লিখুন।'], 400);
        $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $nameEn) ?? '', '-')) ?: ('cat-' . time());
        $sort = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM service_categories')->fetchColumn();
        $pdo->prepare('INSERT INTO service_categories (slug, name_bn, name_en, icon, sort_order, is_active) VALUES (?, ?, ?, "Folder", ?, 1)')
            ->execute([$slug, $nameBn, $nameEn, $sort]);
        dsp_log_activity($pdo, $adminId, "নতুন বিভাগ: {$nameBn}", 'category', (string)$pdo->lastInsertId());
        dsp_json(['ok' => true], 201);
    }

    if ($method === 'PUT' && preg_match('#^admin/categories/(\d+)$#', $route, $m)) {
        dsp_require_admin();
        $cid = (int)$m[1];
        $pdo->prepare('UPDATE service_categories SET name_bn = COALESCE(?, name_bn), name_en = COALESCE(?, name_en), is_active = COALESCE(?, is_active) WHERE id = ?')
            ->execute([
                $body['nameBn'] ?? null,
                $body['nameEn'] ?? null,
                isset($body['isActive']) ? (!empty($body['isActive']) ? 1 : 0) : null,
                $cid,
            ]);
        dsp_json(['ok' => true]);
    }

    // 17. ADMIN SERVICES CRUD & DYNAMIC FORM FIELDS
    if ($method === 'POST' && $route === 'admin/services') {
        $adminId = dsp_require_admin();
        $nameBn = trim((string)($body['nameBn'] ?? ''));
        $nameEn = trim((string)($body['nameEn'] ?? $nameBn));
        $catId = (int)($body['categoryId'] ?? 1);
        $fee = max(0, (float)($body['regularFee'] ?? 0));
        if ($nameBn === '') dsp_json(['error' => 'সেবার নাম লিখুন।'], 400);
        $slug = (strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $nameEn) ?? '', '-')) ?: 'service') . '-' . time();
        $pdo->prepare('INSERT INTO services (category_id, slug, name_bn, name_en, description_bn, description_en, icon, regular_fee, required_docs_json, processing_time_bn, processing_time_en, discount_eligible, is_active) VALUES (?, ?, ?, ?, "", "", "FileText", ?, "[]", "১ কর্মদিবস", "1 Business Day", 1, 1)')
            ->execute([$catId, $slug, $nameBn, $nameEn, $fee]);
        $sid = (int)$pdo->lastInsertId();
        $insF = $pdo->prepare('INSERT INTO service_form_fields (service_id, field_key, label_bn, label_en, field_type, is_required, options_json, sort_order) VALUES (?, ?, ?, ?, ?, 1, "[]", ?)');
        $insF->execute([$sid, 'applicant_name', 'আবেদনকারীর পূর্ণ নাম', 'Applicant Full Name', 'text', 1]);
        $insF->execute([$sid, 'request_details', 'আবেদনের বিবরণ', 'Application Details', 'textarea', 2]);
        dsp_log_activity($pdo, $adminId, "নতুন সেবা: {$nameBn}", 'service', (string)$sid);
        dsp_json(['ok' => true], 201);
    }

    if ($method === 'PUT' && preg_match('#^admin/services/(\d+)$#', $route, $m)) {
        $adminId = dsp_require_admin();
        $sid = (int)$m[1];
        $pdo->prepare('UPDATE services SET name_bn = COALESCE(?, name_bn), name_en = COALESCE(?, name_en), regular_fee = COALESCE(?, regular_fee), discount_eligible = COALESCE(?, discount_eligible), is_active = COALESCE(?, is_active) WHERE id = ?')
            ->execute([
                $body['nameBn'] ?? null,
                $body['nameEn'] ?? null,
                isset($body['regularFee']) ? (float)$body['regularFee'] : null,
                isset($body['discountEligible']) ? (!empty($body['discountEligible']) ? 1 : 0) : null,
                isset($body['isActive']) ? (!empty($body['isActive']) ? 1 : 0) : null,
                $sid,
            ]);
        if (isset($body['formFields']) && is_array($body['formFields'])) {
            $pdo->prepare('DELETE FROM service_form_fields WHERE service_id = ?')->execute([$sid]);
            $insF = $pdo->prepare('INSERT INTO service_form_fields (service_id, field_key, label_bn, label_en, field_type, is_required, placeholder_bn, placeholder_en, options_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $idx = 1;
            foreach ($body['formFields'] as $f) {
                $lblBn = trim((string)($f['labelBn'] ?? ''));
                if ($lblBn === '') continue;
                $key = preg_replace('/[^a-z0-9_]+/', '_', strtolower(trim((string)($f['fieldKey'] ?? "field_{$idx}")))) ?: "field_{$idx}";
                $type = in_array($f['fieldType'] ?? 'text', ['text', 'textarea', 'number', 'date', 'select', 'tel'], true) ? $f['fieldType'] : 'text';
                $insF->execute([$sid, $key, $lblBn, trim((string)($f['labelEn'] ?? $lblBn)), $type, !empty($f['required']) ? 1 : 0, (string)($f['placeholderBn'] ?? ''), (string)($f['placeholderEn'] ?? ''), json_encode($f['options'] ?? [], JSON_UNESCAPED_UNICODE), $idx++]);
            }
        }
        dsp_log_activity($pdo, $adminId, "সেবা আপডেট (#{$sid})", 'service', (string)$sid);
        dsp_json(['ok' => true]);
    }

    dsp_json(['error' => 'Route not found: ' . $route], 404);
} catch (Throwable $e) {
    dsp_json(['error' => 'সার্ভার ত্রুটি: ' . $e->getMessage()], 500);
}
