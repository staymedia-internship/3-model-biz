<?php

require_once __DIR__ . '/../../bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

if (!in_array($method, ['GET', 'PATCH'], true)) {
  header('Allow: GET, PATCH');

  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

// Require a logged-in customer.
$user_id = $_SESSION['user_id'] ?? null;

if (!$user_id) {
  send_json([
    'success' => false,
    'message' => 'Authentication required.'
  ], 401);
}

$pdo = db();

// Retrieve the current account.
$user = require_customer_auth($pdo);
$user_id = (int) $user['id'];

if (
  !$user ||
  $user['status'] !== 'active' ||
  $user['email_verified_at'] === null
) {
  unset($_SESSION['user_id'], $_SESSION['user_role']);

  send_json([
    'success' => false,
    'message' => 'Your account is unavailable. Please log in again.'
  ], 401);
}

// GET: Return the customer's profile.
if ($method === 'GET') {
  send_json([
    'success' => true,
    'message' => 'Profile retrieved successfully.',
    'data' => [
      'user' => [
        'id' => (int) $user['id'],
        'first_name' => $user['first_name'],
        'last_name' => $user['last_name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'email_verified' => $user['email_verified_at'] !== null,
        'created_at' => $user['created_at']
      ]
    ]
  ]);
}

// PATCH: Update the customer's profile.
validate_csrf_token();

$data = json_decode(file_get_contents('php://input'), true);

if (!is_array($data)) {
  send_json([
    'success' => false,
    'message' => 'Invalid JSON request body.'
  ], 400);
}

$allowed_fields = ['first_name', 'last_name', 'phone'];

foreach (array_keys($data) as $field) {
  if (!in_array($field, $allowed_fields, true)) {
    send_json([
      'success' => false,
      'message' => "The field '{$field}' cannot be updated."
    ], 422);
  }
}

if (empty($data)) {
  send_json([
    'success' => false,
    'message' => 'Provide at least one field to update.'
  ], 422);
}

// Preserve existing values for fields not supplied.
$first_name = $user['first_name'];
$last_name = $user['last_name'];
$phone = $user['phone'];

if (array_key_exists('first_name', $data)) {
  $first_name = trim((string) $data['first_name']);

  if ($first_name === '' || strlen($first_name) > 100) {
    send_json([
      'success' => false,
      'message' => 'First name is required and must not exceed 100 characters.'
    ], 422);
  }
}

if (array_key_exists('last_name', $data)) {
  $last_name = trim((string) $data['last_name']);

  if ($last_name === '' || strlen($last_name) > 100) {
    send_json([
      'success' => false,
      'message' => 'Last name is required and must not exceed 100 characters.'
    ], 422);
  }
}

if (array_key_exists('phone', $data)) {
  $phone = trim((string) ($data['phone'] ?? ''));

  if ($phone === '') {
    $phone = null;
  } elseif (strlen($phone) > 30) {
    send_json([
      'success' => false,
      'message' => 'Phone number must not exceed 30 characters.'
    ], 422);
  }
}

// Check whether another customer already uses this phone number.
if ($phone !== null) {
  $stmt = $pdo->prepare("
        SELECT id
        FROM users
        WHERE phone = ?
        AND id != ?
        LIMIT 1
    ");

  $stmt->execute([$phone, $user_id]);

  if ($stmt->fetch()) {
    send_json([
      'success' => false,
      'message' => 'This phone number is already in use.'
    ], 409);
  }
}

try {
  user_update_profile(
    $pdo,
    (int) $user_id,
    $first_name,
    $last_name,
    $phone
  );

  send_json([
    'success' => true,
    'message' => 'Profile updated successfully.',
    'data' => [
      'user' => [
        'id' => (int) $user['id'],
        'first_name' => $first_name,
        'last_name' => $last_name,
        'email' => $user['email'],
        'phone' => $phone,
        'role' => $user['role'],
        'email_verified' => true,
        'created_at' => $user['created_at']
      ]
    ]
  ]);

} catch (PDOException $e) {
  error_log('Profile update error: ' . $e->getMessage());

  send_json([
    'success' => false,
    'message' => 'Unable to update your profile. Please try again.'
  ], 500);
}
