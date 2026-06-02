<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $fileKey = isset($_FILES['video']) ? 'video' : (isset($_FILES['image']) ? 'image' : (isset($_FILES['file']) ? 'file' : null));
    
    if (!$fileKey) {
        http_response_code(400);
        die(json_encode(["error" => "No file provided."]));
    }

    $file = $_FILES[$fileKey];
    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $prefix = $fileKey === 'video' ? 'vid_' : ($fileKey === 'image' ? 'img_' : 'file_');
    $filename = uniqid($prefix) . '.' . $ext;
    
    $upload_dir = '../uploads/';
    if (!is_dir($upload_dir)) {
        mkdir($upload_dir, 0777, true);
    }

    $target_path = $upload_dir . $filename;

    if (move_uploaded_file($file['tmp_name'], $target_path)) {
        echo json_encode(["url" => "uploads/" . $filename]);
    } else {
        http_response_code(500);
        echo json_encode(["error" => "Failed to move uploaded file."]);
    }
}
?>
