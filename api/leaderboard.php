<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $result = $conn->query("SELECT * FROM `leaderboard` ORDER BY `score` DESC LIMIT 100");
    if (!$result) {
        http_response_code(500);
        die(json_encode(["error" => "Query failed: " . $conn->error]));
    }
    $data = [];
    while($row = $result->fetch_assoc()) {
        $data[] = $row;
    }
    echo json_encode($data);
}
?>
