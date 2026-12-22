<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

dsp_start_session();
$docId = (int)($_GET['id'] ?? 0);
if ($docId <= 0) {
    http_response_code(400);
    exit('Invalid document ID.');
}

$stmt = dsp_db()->prepare(
    'SELECT d.original_name, d.stored_path, d.mime_type, a.user_id
     FROM application_documents d
     JOIN applications a ON a.id = d.application_id
     WHERE d.id = ? LIMIT 1'
);
$stmt->execute([$docId]);
$doc = $stmt->fetch();

if (!$doc) {
    http_response_code(404);
    exit('Document not found.');
}

$adminId = (int)($_SESSION['dsp_admin_id'] ?? 0);
$userId = (int)($_SESSION['dsp_user_id'] ?? 0);
if ($adminId <= 0 && $userId !== (int)$doc['user_id']) {
    http_response_code(403);
    exit('Access denied.');
}

$fullPath = dsp_upload_dir() . DIRECTORY_SEPARATOR . basename((string)$doc['stored_path']);
if (!is_file($fullPath)) {
    http_response_code(404);
    exit('File missing on disk.');
}

header('Content-Type: ' . $doc['mime_type']);
header('Content-Disposition: inline; filename="' . rawurlencode((string)$doc['original_name']) . '"');
header('X-Content-Type-Options: nosniff');
readfile($fullPath);
