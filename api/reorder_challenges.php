<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $order = $data['order'];

    $conn->begin_transaction();
    try {
        foreach ($order as $item) {
            $id = intval($item['id']);
            $sort_order = intval($item['sort_order']);
            $conn->query("UPDATE challenges SET sort_order = $sort_order WHERE id = $id");
        }
        $conn->commit();
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
