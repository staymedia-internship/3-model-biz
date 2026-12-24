<?php

require_once __DIR__ . '/../../bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  header('Allow: GET');

  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

try {
  $pdo = db();

  $user = require_customer_auth($pdo);

  send_json([
    'success' => true,
    'message' => 'Authenticated customer retrieved successfully.',
    'data' => [
      'user' => [
        'id' => (int) $user['id'],
        'first_name' => $user['first_name'],
        'last_name' => $user['last_name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'email_verified_at' => $user['email_verified_at'],
        'created_at' => $user['created_at']
      ]
    ]
  ]);

} catch (Throwable $e) {
  error_log('STAY MEDIA me endpoint error: ' . $e->getMessage());

  send_json([
    'success' => false,
    'message' => 'Unable to retrieve customer information.'
  ], 500);
}
