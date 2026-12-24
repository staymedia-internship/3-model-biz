<?php

require_once __DIR__ . '/bootstrap.php';

authenticate_api_request();

try {

  $stmt = db()->query("SELECT id, name, slug, description, status, created_at, updated_at FROM business_units ORDER BY id ASC");

  $business_units = $stmt->fetchAll();

  send_json([
    'success' => true,
    'data' => $business_units
  ]);

} catch (Throwable $e) {

  send_json([
    'success' => false,
    'message' => 'Unable to retrieve business units.'
  ], 500);
}