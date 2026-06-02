<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $videoUrl = $data['videoUrl'] ?? null;

    if (!$videoUrl) {
        http_response_code(400);
        die(json_encode(["error" => "No video URL provided."]));
    }

    // Determine the full path/url
    $fullUrl = $videoUrl;
    if (strpos($videoUrl, 'uploads/') === 0) {
        // Local file
        $protocol = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http';
        $fullUrl = $protocol . "://" . $_SERVER['HTTP_HOST'] . "/detectai/" . $videoUrl;
        
        // Alternatively, use local path if file_get_contents supports it on your server
        $localPath = ".." . $videoUrl;
        if (file_exists($localPath)) {
            $videoData = file_get_contents($localPath);
            $mimeType = mime_content_type($localPath);
        } else {
            $videoData = file_get_contents($fullUrl);
            $mimeType = "video/mp4"; // Default
        }
    } else {
        // Remote file
        $videoData = file_get_contents($fullUrl);
        $mimeType = "video/mp4"; // Assume mp4 for remote
    }

    if (!$videoData) {
        http_response_code(500);
        die(json_encode(["error" => "Failed to retrieve video data from: $fullUrl"]));
    }

    $base64Video = base64_encode($videoData);

    $prompt = "Analyze this video content. 
    1. Determine if this video is AI-generated (synthetic) or captured by a real camera (organic).
    2. Provide a detailed but concise forensic explanation (analysis) of your reasoning. If AI, mention specific artifacts (warping, flickering, impossible physics). If Real, mention natural lighting, complex fluid dynamics, or sensor noise.
    
    Provide your response in JSON format:
    {
      \"isAi\": boolean,
      \"confidence\": number (0 to 100),
      \"reasoning\": \"the forensic analysis report text\"
    }";

    $payload = [
        "contents" => [
            [
                "parts" => [
                    ["text" => $prompt],
                    ["inlineData" => ["mimeType" => $mimeType, "data" => $base64Video]]
                ]
            ]
        ],
        "generationConfig" => [
            "responseMimeType" => "application/json"
        ]
    ];

    $ch = curl_init("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" . $gemini_api_key);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode !== 200) {
        http_response_code($httpCode);
        echo json_encode(["error" => "Gemini API failed", "details" => json_decode($response, true)]);
        exit;
    }

    $result = json_decode($response, true);
    $responseText = $result['candidates'][0]['content']['parts'][0]['text'] ?? "{}";
    
    echo $responseText;
}
?>
