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

$email = strtolower(
  trim($data['email'] ?? '')
);

if (
  $email === '' ||
  !filter_var($email, FILTER_VALIDATE_EMAIL)
) {
  send_json([
    'success' => false,
    'message' => 'Please provide a valid email address.'
  ], 422);
}

$generic_message = 'If an eligible account exists with that email, a password reset link will be sent.';

$pdo = db();

try {

  $user = user_find_by_email($pdo, $email);

  /*
   * Do not reveal whether an email exists.
   * Only active, verified customer accounts
   * can request password resets.
   */
  if (
    !$user ||
    $user['status'] !== 'active' ||
    $user['email_verified_at'] === null
  ) {
    send_json([
      'success' => true,
      'message' => $generic_message
    ]);
  }

  /*
   * Prevent repeated reset emails within 60 seconds.
   */
  $cooldown = $pdo->prepare("
        SELECT created_at
        FROM password_reset_tokens
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 1
    ");

  $cooldown->execute([
    (int) $user['id']
  ]);

  $existing_token = $cooldown->fetch();

  if ($existing_token) {

    $last_requested = strtotime(
      $existing_token['created_at']
    );

    if (
      $last_requested !== false &&
      (time() - $last_requested) < 60
    ) {
      send_json([
        'success' => true,
        'message' => $generic_message
      ]);
    }
  }

  /*
   * Generate and save a new reset token.
   */
  $token = create_password_reset_token(
    $pdo,
    (int) $user['id']
  );

  /*
   * Send the reset email.
   */
  $email_sent = send_password_reset_email(
    $user['email'],
    $user['first_name'],
    $token
  );

  /*
   * If email delivery fails, remove the token
   * so the customer can request another one.
   */
  if (!$email_sent) {

    delete_password_reset_tokens(
      $pdo,
      (int) $user['id']
    );

    error_log(
      'STAY MEDIA: Password reset email failed for user ID ' .
      $user['id']
    );
  }

  send_json([
    'success' => true,
    'message' => $generic_message
  ]);

} catch (Throwable $e) {

  error_log(
    'STAY MEDIA forgot password error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' =>
      'Unable to process your request at this time.'
  ], 500);
}
