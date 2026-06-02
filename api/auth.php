<?php
session_start();

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, X-Admin-Token");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Load config (DB connection + .env) — $conn is available after this
require_once __DIR__ . '/config.php';

$action = $_GET['action'] ?? '';

// POST /api/auth.php?action=login
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'login') {
    $body     = json_decode(file_get_contents('php://input'), true);
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';

    // Look up user in admins table
    $stmt = $conn->prepare("SELECT password_hash FROM admins WHERE username = ? LIMIT 1");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    $row    = $result->fetch_assoc();

    if ($row && password_verify($password, $row['password_hash'])) {
        $token = bin2hex(random_bytes(32));
        $_SESSION['admin_token'] = $token;
        echo json_encode(['success' => true, 'token' => $token]);
    } else {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid credentials']);
    }
    exit;
}

// GET /api/auth.php?action=verify
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'verify') {
    $token = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if (!empty($_SESSION['admin_token']) && $_SESSION['admin_token'] === $token) {
        echo json_encode(['valid' => true]);
    } else {
        http_response_code(401);
        echo json_encode(['valid' => false]);
    }
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'Unknown action']);
