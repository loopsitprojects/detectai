<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $mode = $_GET['mode'] ?? '';
    
    if ($mode === 'game') {
        // Fetch settings first
        $setRes = $conn->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('game_video_limit', 'game_video_randomize')");
        $sets = [];
        while($s = $setRes->fetch_assoc()) $sets[$s['setting_key']] = $s['setting_value'];
        
        $limit = isset($sets['game_video_limit']) ? (int)$sets['game_video_limit'] : 10;
        $randomize = isset($sets['game_video_randomize']) && $sets['game_video_randomize'] === '1';
        
        $orderBy = $randomize ? "RAND()" : "sort_order ASC, created_at DESC";
        $sql = "SELECT * FROM challenges ORDER BY $orderBy LIMIT $limit";
    } else {
        $sql = "SELECT * FROM challenges ORDER BY sort_order ASC, created_at DESC";
    }

    $result = $conn->query($sql);
    $challenges = [];
    while($row = $result->fetch_assoc()) {
        $row['is_ai'] = (bool)$row['is_ai'];
        $challenges[] = $row;
    }
    echo json_encode($challenges);
} 
elseif ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $video_url = $conn->real_escape_string($data['video_url']);
    $is_ai = $data['is_ai'] ? 1 : 0;
    $confidence = $data['confidence'] ?? 100;
    $analysis = $conn->real_escape_string($data['analysis'] ?? "");
    $title = $conn->real_escape_string($data['title']);

    // Get max sort order
    $max_res = $conn->query("SELECT MAX(sort_order) as maxOrder FROM challenges");
    $max_row = $max_res->fetch_assoc();
    $next_order = ($max_row['maxOrder'] ?? 0) + 1;

    $sql = "INSERT INTO challenges (video_url, is_ai, confidence, analysis, title, sort_order) 
            VALUES ('$video_url', $is_ai, $confidence, '$analysis', '$title', $next_order)";
    
    if ($conn->query($sql)) {
        echo json_encode(["success" => true]);
    } else {
        http_response_code(500);
        echo json_encode(["error" => $conn->error]);
    }
}
elseif ($method === 'PUT') {
    $id = isset($_GET['id']) ? intval($_GET['id']) : null;
    if (!$id) {
        http_response_code(400);
        echo json_encode(["error" => "Missing challenge ID"]);
        exit;
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    if (!$data) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid JSON data"]);
        exit;
    }
    
    $video_url = $conn->real_escape_string($data['video_url'] ?? '');
    $is_ai = isset($data['is_ai']) && $data['is_ai'] ? 1 : 0;
    $confidence = isset($data['confidence']) ? floatval($data['confidence']) : 100;
    $analysis = isset($data['analysis']) ? $conn->real_escape_string($data['analysis']) : "";
    $title = $conn->real_escape_string($data['title'] ?? '');

    if (empty($video_url) || empty($title)) {
        http_response_code(400);
        echo json_encode(["error" => "Missing required fields (video_url, title)"]);
        exit;
    }

    $sql = "UPDATE challenges SET video_url = '$video_url', is_ai = $is_ai, confidence = $confidence, analysis = '$analysis', title = '$title' WHERE id = $id";
    
    if ($conn->query($sql)) {
        echo json_encode(["success" => true]);
    } else {
        http_response_code(500);
        echo json_encode(["error" => $conn->error]);
    }
}
?>
