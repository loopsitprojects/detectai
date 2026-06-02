<?php
require_once 'api/config.php';

$checkEmail = $conn->query("SHOW COLUMNS FROM `leaderboard` LIKE 'email'");
if ($checkEmail->num_rows == 0) {
    $conn->query("ALTER TABLE `leaderboard` ADD COLUMN `email` VARCHAR(255) AFTER `username`");
}

$checkPhone = $conn->query("SHOW COLUMNS FROM `leaderboard` LIKE 'phone'");
if ($checkPhone->num_rows == 0) {
    $conn->query("ALTER TABLE `leaderboard` ADD COLUMN `phone` VARCHAR(50) AFTER `email`");
}

echo "Migration process completed.\n";
?>
