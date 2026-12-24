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

$email = strtolower(trim($data['email'] ?? ''));

if (
  $email === '' ||
  !filter_var($email, FILTER_VALIDATE_EMAIL)
) {
  send_json([
    'success' => false,
    'message' => 'Please provide a valid email address.'
  ], 422);
}

$pdo = db();

try {

  $user = user_find_by_email($pdo, $email);

  /*
   * Return the same response for unknown, verified,
   * or ineligible accounts to avoid revealing
   * whether an email is registered.
   */
  if (
    !$user ||
    $user['email_verified_at'] !== null ||
    $user['status'] !== 'active'
  ) {
    send_json([
      'success' => true,
      'message' =>
        'If an unverified account exists with that email, a verification link will be sent.'
    ]);
  }

  /*
   * Prevent repeated requests from generating
   * emails more frequently than once per minute.
   */
  $cooldown = $pdo->prepare("
        SELECT created_at
        FROM email_verification_tokens
        WHERE user_id = ?
        LIMIT 1
    ");

  $cooldown->execute([(int) $user['id']]);

  $existing_token = $cooldown->fetch();

  if ($existing_token) {

    $last_sent = strtotime($existing_token['created_at']);

    if (
      $last_sent !== false &&
      (time() - $last_sent) < 60
    ) {
      send_json([
        'success' => true,
        'message' =>
          'If an unverified account exists with that email, a verification link will be sent.'
      ]);
    }
  }

  db_begin_transaction($pdo);

  $verification_token = create_email_verification_token(
    $pdo,
    (int) $user['id']
  );

  db_commit($pdo);

  $email_sent = send_verification_email(
    $user['email'],
    $user['first_name'],
    $verification_token
  );

  if (!$email_sent) {
    error_log(
      'STAY MEDIA: Verification email could not be sent for user ID ' .
      $user['id']
    );
  }

  send_json([
    'success' => true,
    'message' =>
      'If an unverified account exists with that email, a verification link will be sent.'
  ]);

} catch (Throwable $e) {

  db_rollback($pdo);

  error_log(
    'STAY MEDIA resend verification error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' =>
      'Unable to process your request at this time.'
  ], 500);
}
