<?php
require_once 'config.php';
$result = $conn->query("SELECT * FROM settings");
$rows = [];
while ($row = $result->fetch_assoc()) {
    $rows[] = $row;
}
echo json_encode($rows, JSON_PRETTY_PRINT);
?>
