<?php
session_start();

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, X-Admin-Token");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

require_once __DIR__ . '/config.php';

// Verify admin token from session
function requireAdmin() {
    $token = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if (empty($_SESSION['admin_token']) || $_SESSION['admin_token'] !== $token) {
        http_response_code(401);
        echo json_encode(['error' => 'Unauthorized']);
        exit;
    }
}

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

// GET /api/admins.php  — list all admins
if ($method === 'GET') {
    requireAdmin();
    $result = $conn->query("SELECT id, username, created_at FROM admins ORDER BY created_at ASC");
    $rows = [];
    while ($row = $result->fetch_assoc()) $rows[] = $row;
    echo json_encode($rows);
    exit;
}

// POST /api/admins.php  — create a new admin
if ($method === 'POST' && !$id) {
    requireAdmin();
    $body     = json_decode(file_get_contents('php://input'), true);
    $username = trim($body['username'] ?? '');
    $password = $body['password'] ?? '';

    if (!$username || !$password) {
        http_response_code(400);
        echo json_encode(['error' => 'Username and password are required']);
        exit;
    }
    if (strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'Password must be at least 6 characters']);
        exit;
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $stmt = $conn->prepare("INSERT INTO admins (username, password_hash) VALUES (?, ?)");
    $stmt->bind_param("ss", $username, $hash);

    if ($stmt->execute()) {
        echo json_encode(['success' => true]);
    } else {
        // Duplicate username
        http_response_code(409);
        echo json_encode(['error' => "Username '$username' already exists"]);
    }
    exit;
}

// DELETE /api/admins.php?id=X  — delete an admin
if ($method === 'DELETE' && $id) {
    requireAdmin();

    // Prevent last admin deletion
    $count = $conn->query("SELECT COUNT(*) as cnt FROM admins")->fetch_assoc()['cnt'];
    if ($count <= 1) {
        http_response_code(400);
        echo json_encode(['error' => 'Cannot delete the last admin account']);
        exit;
    }

    $stmt = $conn->prepare("DELETE FROM admins WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
