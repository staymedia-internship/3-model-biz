<?php

require_once __DIR__ . '/../../bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  header('Allow: POST');

  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

// Require an authenticated customer.
$user_id = $_SESSION['user_id'] ?? null;

if (!$user_id) {
  send_json([
    'success' => false,
    'message' => 'Authentication required.'
  ], 401);
}

// Validate CSRF.
validate_csrf_token();

$data = json_decode(file_get_contents('php://input'), true);

if (!is_array($data)) {
  send_json([
    'success' => false,
    'message' => 'Invalid JSON request body.'
  ], 400);
}

$current_password = $data['current_password'] ?? '';
$new_password = $data['new_password'] ?? '';
$password_confirmation = $data['password_confirmation'] ?? '';

if (
  !is_string($current_password) ||
  !is_string($new_password) ||
  !is_string($password_confirmation) ||
  $current_password === '' ||
  $new_password === '' ||
  $password_confirmation === ''
) {
  send_json([
    'success' => false,
    'message' => 'All password fields are required.'
  ], 422);
}

if (strlen($new_password) < 8) {
  send_json([
    'success' => false,
    'message' => 'New password must contain at least 8 characters.'
  ], 422);
}

if ($new_password !== $password_confirmation) {
  send_json([
    'success' => false,
    'message' => 'New password and confirmation do not match.'
  ], 422);
}

if ($current_password === $new_password) {
  send_json([
    'success' => false,
    'message' => 'Your new password must be different from your current password.'
  ], 422);
}

$pdo = db();

// Fetch the account and password hash.
$stmt = $pdo->prepare("
    SELECT id, password, status, email_verified_at
    FROM users
    WHERE id = ?
    LIMIT 1
");

$stmt->execute([$user_id]);
$user = $stmt->fetch();

if (
  !$user ||
  $user['status'] !== 'active' ||
  $user['email_verified_at'] === null
) {
  $_SESSION = [];

  send_json([
    'success' => false,
    'message' => 'Your account is unavailable. Please log in again.'
  ], 401);
}

// Verify the current password.
if (!password_verify($current_password, $user['password'])) {
  send_json([
    'success' => false,
    'message' => 'Your current password is incorrect.'
  ], 401);
}

try {
  user_update_password(
    $pdo,
    (int) $user_id,
    $new_password
  );

  // Keep this device's session valid with the new version.
  $_SESSION['session_version']++;

  // Regenerate the current session ID.
  session_regenerate_id(true);

  send_json([
    'success' => true,
    'message' => 'Password changed successfully.'
  ]);

} catch (Throwable $e) {
  error_log('Change password error: ' . $e->getMessage());

  send_json([
    'success' => false,
    'message' => 'Unable to change your password. Please try again.'
  ], 500);
}
