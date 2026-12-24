<?php

require_once __DIR__ . '/../../bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

validate_csrf_token();

$raw_body = file_get_contents('php://input');

$data = json_decode($raw_body, true);

if (
  json_last_error() !== JSON_ERROR_NONE ||
  !is_array($data)
) {
  send_json([
    'success' => false,
    'message' => 'Invalid JSON request body.'
  ], 400);
}

$token = trim($data['token'] ?? '');

$password = $data['password'] ?? '';

$password_confirmation =
  $data['password_confirmation'] ?? '';

if ($token === '') {
  send_json([
    'success' => false,
    'message' => 'Password reset token is required.'
  ], 422);
}

if (!is_string($password) || strlen($password) < 8) {
  send_json([
    'success' => false,
    'message' => 'Password must be at least 8 characters long.'
  ], 422);
}

if (!is_string($password_confirmation)) {
  send_json([
    'success' => false,
    'message' => 'Invalid password confirmation.'
  ], 422);
}

if ($password !== $password_confirmation) {
  send_json([
    'success' => false,
    'message' => 'Passwords do not match.'
  ], 422);
}

$pdo = db();

try {

  $reset = find_password_reset_token(
    $pdo,
    $token
  );

  if (!$reset) {
    send_json([
      'success' => false,
      'message' => 'Invalid or expired password reset link.'
    ], 400);
  }

  if ($reset['used_at'] !== null) {
    send_json([
      'success' => false,
      'message' => 'This password reset link has already been used.'
    ], 400);
  }

  $expires_at = strtotime($reset['expires_at']);

  if (
    $expires_at === false ||
    $expires_at < time()
  ) {
    send_json([
      'success' => false,
      'message' => 'This password reset link has expired.'
    ], 400);
  }

  db_begin_transaction($pdo);

  // Lock the token row while processing the reset.
  $lock = $pdo->prepare("
        SELECT id, user_id, expires_at, used_at
        FROM password_reset_tokens
        WHERE id = ?
        FOR UPDATE
    ");

  $lock->execute([(int) $reset['id']]);

  $locked_reset = $lock->fetch();

  if (
    !$locked_reset ||
    $locked_reset['used_at'] !== null ||
    strtotime($locked_reset['expires_at']) < time()
  ) {
    db_rollback($pdo);

    send_json([
      'success' => false,
      'message' => 'Invalid or expired password reset link.'
    ], 400);
  }

  // Ensure the customer still exists and is active.
  $user = user_find_by_id(
    $pdo,
    (int) $locked_reset['user_id']
  );

  if (!$user || $user['status'] !== 'active') {
    db_rollback($pdo);

    send_json([
      'success' => false,
      'message' => 'This account cannot reset its password.'
    ], 403);
  }

  // Update the customer's password.
  user_update_password(
    $pdo,
    (int) $user['id'],
    $password
  );

  // Invalidate every outstanding reset token.
  delete_password_reset_tokens(
    $pdo,
    (int) $user['id']
  );

  db_commit($pdo);

  send_json([
    'success' => true,
    'message' => 'Your password has been reset successfully. You can now log in.'
  ]);

} catch (Throwable $e) {

  db_rollback($pdo);

  error_log(
    'STAY MEDIA reset password error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' => 'Unable to reset your password at this time.'
  ], 500);
}
