<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

function send_json(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody ?: '', true);
if (!is_array($body)) {
    send_json(400, ['error' => 'Invalid JSON request payload.']);
}

$uploadsRoot = realpath(__DIR__ . '/../../') . DIRECTORY_SEPARATOR . 'uploads';
$propertyUploadsDir = $uploadsRoot . DIRECTORY_SEPARATOR . 'properties';

if (!is_dir($propertyUploadsDir)) {
    if (!@mkdir($propertyUploadsDir, 0755, true) && !is_dir($propertyUploadsDir)) {
        send_json(500, ['error' => 'Hostinger uploads folder is not writable. Set permissions of uploads/ to 755 in File Manager.']);
    }
}

// Ensure script execution is disabled inside uploads/
$uploadsHtaccess = $uploadsRoot . DIRECTORY_SEPARATOR . '.htaccess';
if (!file_exists($uploadsHtaccess)) {
    @file_put_contents(
        $uploadsHtaccess,
        "Options -ExecCGI -Indexes\n<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|php8|phar|pl|py|jsp|asp|sh|cgi)$\">\n  Require all denied\n</FilesMatch>\n"
    );
}

$action = strtolower((string)($body['action'] ?? ''));
if ($method === 'DELETE' || ($method === 'POST' && $action === 'delete')) {
    $storagePath = (string)($body['storagePath'] ?? '');
    if ($storagePath === '' || strpos($storagePath, 'properties/') !== 0 || strpos($storagePath, '..') !== false) {
        send_json(400, ['error' => 'Invalid storagePath.']);
    }

    $normalized = str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $storagePath);
    $target = $uploadsRoot . DIRECTORY_SEPARATOR . $normalized;
    $realBase = realpath($propertyUploadsDir);
    $realTargetDir = realpath(dirname($target));

    if ($realBase === false || $realTargetDir === false || strpos($realTargetDir, $realBase) !== 0) {
        send_json(403, ['error' => 'Forbidden path.']);
    }

    if (file_exists($target) && is_file($target)) {
        @unlink($target);
    }
    send_json(200, ['deleted' => true]);
}

if ($method !== 'POST') {
    send_json(405, ['error' => 'Method not allowed.']);
}

$propertyId = preg_replace('/[^a-zA-Z0-9_-]/', '', substr((string)($body['propertyId'] ?? ''), 0, 128));
$imageId = preg_replace('/[^a-zA-Z0-9_-]/', '', substr((string)($body['imageId'] ?? bin2hex(random_bytes(8))), 0, 128));
$fileName = substr((string)($body['fileName'] ?? ''), 0, 160);
$mimeType = strtolower(trim((string)($body['mimeType'] ?? '')));
$base64Data = (string)($body['base64Data'] ?? '');

if ($propertyId === '' || $imageId === '') {
    send_json(400, ['error' => 'Invalid propertyId or imageId.']);
}

$mimeExtMap = [
    'image/jpeg' => ['ext' => 'jpg', 'imgType' => IMAGETYPE_JPEG],
    'image/jpg'  => ['ext' => 'jpg', 'imgType' => IMAGETYPE_JPEG],
    'image/png'  => ['ext' => 'png', 'imgType' => IMAGETYPE_PNG],
    'image/webp' => ['ext' => 'webp', 'imgType' => IMAGETYPE_WEBP],
];

if (!isset($mimeExtMap[$mimeType])) {
    send_json(400, ['error' => 'Only JPG, JPEG, PNG, and WebP images are allowed.']);
}

if ($base64Data === '') {
    send_json(400, ['error' => 'Missing image payload.']);
}

$stripped = preg_replace('/^data:image\/[a-zA-Z0-9+.-]+;base64,/', '', $base64Data);
$binary = base64_decode((string)$stripped, true);
if ($binary === false || strlen($binary) === 0 || strlen($binary) > 5 * 1024 * 1024) {
    send_json(400, ['error' => 'Image size must be between 1 byte and 5 MB.']);
}

$imgInfo = @getimagesizefromstring($binary);
if ($imgInfo === false || !in_array($imgInfo[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
    send_json(400, ['error' => 'Uploaded file is not a valid JPG, PNG, or WebP image.']);
}

$ext = $mimeExtMap[$mimeType]['ext'];
$targetDir = $propertyUploadsDir . DIRECTORY_SEPARATOR . $propertyId;
if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true) && !is_dir($targetDir)) {
    send_json(500, ['error' => 'Failed to create property upload directory on server.']);
}

$diskFileName = $imageId . '.' . $ext;
$diskPath = $targetDir . DIRECTORY_SEPARATOR . $diskFileName;
if (@file_put_contents($diskPath, $binary) === false) {
    send_json(500, ['error' => 'Failed to store uploaded image on Hostinger server.']);
}

$storagePath = 'properties/' . $propertyId . '/' . $diskFileName;
$url = '/uploads/' . $storagePath;

send_json(201, [
    'imageId'     => $imageId,
    'propertyId'  => $propertyId,
    'fileName'    => $fileName !== '' ? $fileName : $diskFileName,
    'mimeType'    => $mimeType,
    'sizeBytes'   => strlen($binary),
    'storagePath' => $storagePath,
    'url'         => $url,
]);
