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

$password = $data['password'] ?? '';

if (
  $email === '' ||
  !filter_var($email, FILTER_VALIDATE_EMAIL)
) {
  send_json([
    'success' => false,
    'message' => 'Please provide a valid email address.'
  ], 422);
}

if (!is_string($password) || $password === '') {
  send_json([
    'success' => false,
    'message' => 'Password is required.'
  ], 422);
}

$pdo = db();

try {

  $user = user_find_by_email(
    $pdo,
    $email
  );

  /*
   * Use the same response for an unknown email
   * and an incorrect password.
   */
  if (
    !$user ||
    !password_verify(
      $password,
      $user['password'] ?? ''
    )
  ) {
    send_json([
      'success' => false,
      'message' => 'Invalid email or password.'
    ], 401);
  }

  if ($user['status'] !== 'active') {

    send_json([
      'success' => false,
      'message' =>
        'Your account is currently unavailable. Please contact support.'
    ], 403);
  }

  if ($user['email_verified_at'] === null) {

    send_json([
      'success' => false,
      'message' =>
        'Please verify your email address before logging in.'
    ], 403);
  }

  /*
   * Regenerate the session ID to prevent
   * session fixation attacks.
   */
  session_regenerate_id(true);

  $_SESSION['user_id'] = (int) $user['id'];

  $_SESSION['user_role'] = $user['role'];

  $_SESSION['session_version'] = (int) $user['session_version'];

  user_update_last_login(
    $pdo,
    (int) $user['id']
  );

  send_json([
    'success' => true,
    'message' => 'Login successful.',
    'data' => [
      'user' => [
        'id' => (int) $user['id'],
        'first_name' => $user['first_name'],
        'last_name' => $user['last_name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'email_verified_at' => $user['email_verified_at']
      ]
    ]
  ]);

} catch (Throwable $e) {

  error_log(
    'STAY MEDIA login error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' => 'Unable to process your login request.'
  ], 500);
}
