<?php
declare(strict_types=1);

/**
 * ডিজিটাল সেবা পোর্টাল — Secure PHP 8+ PDO Database Configuration
 * Works seamlessly on Android AWebServer (Apache + PHP + MariaDB) and cPanel/VPS.
 */

if (!defined('DSP_ROOT')) {
    define('DSP_ROOT', __DIR__);
}

function dsp_upload_dir(): string {
    $dir = DSP_ROOT . DIRECTORY_SEPARATOR . 'private_uploads';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    return $dir;
}

function dsp_load_db_config(): array {
    $configFile = DSP_ROOT . DIRECTORY_SEPARATOR . 'db_config.php';
    if (is_file($configFile)) {
        $loaded = require $configFile;
        if (is_array($loaded)) {
            return $loaded;
        }
    }
    return [
        'host' => getenv('DB_HOST') ?: '127.0.0.1',
        'port' => getenv('DB_PORT') ?: '3306',
        'name' => getenv('DB_NAME') ?: 'digital_seba_portal',
        'user' => getenv('DB_USER') ?: 'root',
        'pass' => getenv('DB_PASS') ?: '',
    ];
}

function dsp_db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = dsp_load_db_config();
    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $cfg['host'],
        $cfg['port'],
        $cfg['name']
    );

    $pdo = new PDO($dsn, (string)$cfg['user'], (string)$cfg['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    return $pdo;
}

function dsp_start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_set_cookie_params([
        'lifetime' => 86400 * 7,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function dsp_json(mixed $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function dsp_body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function dsp_normalize_phone(string $raw): string {
    $bn = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    $en = ['0','1','2','3','4','5','6','7','8','9'];
    $clean = str_replace($bn, $en, $raw);
    $clean = preg_replace('/[^\d+]/', '', $clean) ?? '';
    if (str_starts_with($clean, '+880')) {
        return substr($clean, 3);
    }
    if (str_starts_with($clean, '880')) {
        return substr($clean, 2);
    }
    return $clean;
}

function dsp_valid_phone(string $phone): bool {
    return (bool)preg_match('/^01[3-9]\d{8}$/', dsp_normalize_phone($phone));
}

function dsp_valid_trx(string $trx): bool {
    return (bool)preg_match('/^[A-Za-z0-9]{6,20}$/', trim($trx));
}

function dsp_check_csrf(): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }
    $header = $_SERVER['HTTP_X_DSP_CSRF'] ?? '';
    if ($header === '1') {
        return;
    }
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($origin && $host && parse_url($origin, PHP_URL_HOST) === explode(':', $host)[0]) {
        return;
    }
    dsp_json(['error' => 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে (CSRF)।'], 403);
}

function dsp_require_customer(): int {
    dsp_start_session();
    $uid = (int)($_SESSION['dsp_user_id'] ?? 0);
    if ($uid <= 0) {
        dsp_json(['error' => 'অনুগ্রহ করে প্রথমে লগইন করুন।'], 401);
    }
    $stmt = dsp_db()->prepare('SELECT id, is_active FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$uid]);
    $row = $stmt->fetch();
    if (!$row || (int)$row['is_active'] !== 1) {
        unset($_SESSION['dsp_user_id']);
        dsp_json(['error' => 'অ্যাকাউন্ট সক্রিয় নেই অথবা পাওয়া যায়নি।'], 401);
    }
    return $uid;
}

function dsp_require_admin(): int {
    dsp_start_session();
    $aid = (int)($_SESSION['dsp_admin_id'] ?? 0);
    if ($aid <= 0) {
        dsp_json(['error' => 'অ্যাডমিন অনুমোদন প্রয়োজন।'], 401);
    }
    $stmt = dsp_db()->prepare('SELECT id FROM admins WHERE id = ? AND is_active = 1 LIMIT 1');
    $stmt->execute([$aid]);
    if (!$stmt->fetch()) {
        unset($_SESSION['dsp_admin_id']);
        dsp_json(['error' => 'অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি।'], 401);
    }
    return $aid;
}
