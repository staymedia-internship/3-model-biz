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

$data = json_decode(
  $raw_body,
  true
);

if (
  json_last_error() !== JSON_ERROR_NONE ||
  !is_array($data)
) {
  send_json([
    'success' => false,
    'message' => 'Invalid JSON request body.'
  ], 400);
}

$token = trim(
  $data['token'] ?? ''
);

if ($token === '') {
  send_json([
    'success' => false,
    'message' => 'Verification token is required.'
  ], 422);
}

$pdo = db();

$verification =
  find_email_verification_token(
    $pdo,
    $token
  );

if (!$verification) {
  send_json([
    'success' => false,
    'message' =>
      'Invalid or expired verification token.'
  ], 400);
}

$expires_at = strtotime(
  $verification['expires_at']
);

if (
  $expires_at === false ||
  $expires_at < time()
) {

  delete_email_verification_token(
    $pdo,
    (int) $verification['id']
  );

  send_json([
    'success' => false,
    'message' =>
      'This verification link has expired.'
  ], 400);
}

try {

  db_begin_transaction($pdo);

  user_mark_email_verified(
    $pdo,
    (int) $verification['user_id']
  );

  delete_email_verification_token(
    $pdo,
    (int) $verification['id']
  );

  db_commit($pdo);

} catch (Throwable $e) {

  db_rollback($pdo);

  send_json([
    'success' => false,
    'message' =>
      'Unable to verify your email address.'
  ], 500);
}

send_json([
  'success' => true,
  'message' =>
    'Your email address has been verified successfully.'
]);