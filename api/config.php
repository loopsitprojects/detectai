<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, x-admin-token");
header("Content-Type: application/json");

// Handle preflight OPTIONS requests
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Load .env file — single source of truth shared with server.ts
$envFile = __DIR__ . '/../.env';
if (file_exists($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) continue;
        [$key, $val] = explode('=', $line, 2);
        $_ENV[trim($key)] = trim($val, " \t\n\r\0\x0B\"'");
    }
}

$db_host        = $_ENV['DB_HOST']        ?? '127.0.0.1';
$db_user        = $_ENV['DB_USER']        ?? 'root';
$db_pass        = $_ENV['DB_PASSWORD']    ?? '';
$db_name        = $_ENV['DB_NAME']        ?? 'aidetect';
$gemini_api_key = $_ENV['GEMINI_API_KEY'] ?? '';

$conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

if ($conn->connect_error) {
    die(json_encode(["error" => "Connection failed: " . $conn->connect_error]));
}

// Initialize tables if they don't exist
$conn->query("CREATE TABLE IF NOT EXISTS `leaderboard` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(255) NOT NULL,
    `score` INT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

// Migration: Add email and phone if they don't exist
$check_email = $conn->query("SHOW COLUMNS FROM `leaderboard` LIKE 'email'");
if ($check_email->num_rows == 0) {
    $conn->query("ALTER TABLE `leaderboard` ADD COLUMN `email` VARCHAR(255) AFTER `username` ");
}
$check_phone = $conn->query("SHOW COLUMNS FROM `leaderboard` LIKE 'phone'");
if ($check_phone->num_rows == 0) {
    $conn->query("ALTER TABLE `leaderboard` ADD COLUMN `phone` VARCHAR(50) AFTER `email` ");
}

$conn->query("CREATE TABLE IF NOT EXISTS `challenges` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `video_url` TEXT NOT NULL,
    `is_ai` TINYINT(1) NOT NULL,
    `confidence` DOUBLE NOT NULL,
    `analysis` TEXT,
    `title` VARCHAR(255),
    `sort_order` INT DEFAULT 0,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

$conn->query("CREATE TABLE IF NOT EXISTS `settings` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `setting_key` VARCHAR(255) UNIQUE NOT NULL,
    `setting_value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

// Seed default settings if missing
$defaults = [
    'promo_image_1' => 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800',
    'promo_label_1' => 'Digital Resurrection',
    'promo_head_1' => 'The AI that fooled you can **automate your sales** while you sleep.',
    'promo_image_2' => 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&q=80&w=800',
    'promo_label_2' => 'Creative Evolution',
    'promo_head_2' => 'Stop competing with AI. Use it to **multiply your output** by 10x.',
    'promo_image_3' => 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800',
    'promo_label_3' => 'Synthetic Scalability',
    'promo_head_3' => 'Your brand deserves **indistinguishable AI realism** to captivate users.',
    'promo_image_4' => 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&q=80&w=800',
    'promo_label_4' => 'Elite Intelligence',
    'promo_head_4' => 'Master the synthetic era with **custom-trained AI models** for your brand.'
];

foreach ($defaults as $k => $v) {
    // Check if key exists and has a non-empty value
    $check = $conn->prepare("SELECT setting_value FROM settings WHERE setting_key = ?");
    $check->bind_param("s", $k);
    $check->execute();
    $result = $check->get_result()->fetch_assoc();
    
    if (!$result || empty($result['setting_value'])) {
        $stmt = $conn->prepare("INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
        $stmt->bind_param("sss", $k, $v, $v);
        $stmt->execute();
    }
}
