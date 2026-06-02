<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $username = $conn->real_escape_string($data['username']);
    $email = isset($data['email']) ? $conn->real_escape_string($data['email']) : null;
    $phone = isset($data['phone']) ? $conn->real_escape_string($data['phone']) : null;
    $score = intval($data['score']);

    $emailVal = $email ? "'$email'" : "NULL";
    $phoneVal = $phone ? "'$phone'" : "NULL";

    $sql = "INSERT INTO leaderboard (username, email, phone, score) VALUES ('$username', $emailVal, $phoneVal, $score)";
    if ($conn->query($sql)) {
        echo json_encode(["success" => true]);
    } else {
        http_response_code(500);
        echo json_encode(["error" => $conn->error]);
    }
}
?>
