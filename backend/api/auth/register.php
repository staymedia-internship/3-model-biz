<?php

require_once __DIR__ . '/../../bootstrap.php';

/*
|--------------------------------------------------------------------------
| Only POST is allowed
|--------------------------------------------------------------------------
*/

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {

  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

/*
|--------------------------------------------------------------------------
| CSRF Protection
|--------------------------------------------------------------------------
*/

validate_csrf_token();

/*
|--------------------------------------------------------------------------
| Read JSON body
|--------------------------------------------------------------------------
*/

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

/*
|--------------------------------------------------------------------------
| Get Input
|--------------------------------------------------------------------------
*/

$first_name = trim(
  $data['first_name'] ?? ''
);

$last_name = trim(
  $data['last_name'] ?? ''
);

$email = strtolower(
  trim(
    $data['email'] ?? ''
  )
);

$phone = trim(
  $data['phone'] ?? ''
);

$password = $data['password'] ?? '';

$password_confirmation = $data['password_confirmation'] ?? '';

/*
|--------------------------------------------------------------------------
| Validate First Name
|--------------------------------------------------------------------------
*/

if ($first_name === '') {

  send_json([
    'success' => false,
    'message' => 'First name is required.'
  ], 422);
}

if (mb_strlen($first_name) > 100) {

  send_json([
    'success' => false,
    'message' => 'First name cannot exceed 100 characters.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Validate Last Name
|--------------------------------------------------------------------------
*/

if ($last_name === '') {

  send_json([
    'success' => false,
    'message' => 'Last name is required.'
  ], 422);
}

if (mb_strlen($last_name) > 100) {

  send_json([
    'success' => false,
    'message' => 'Last name cannot exceed 100 characters.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Validate Email
|--------------------------------------------------------------------------
*/

if (
  !filter_var(
    $email,
    FILTER_VALIDATE_EMAIL
  )
) {

  send_json([
    'success' => false,
    'message' => 'Please provide a valid email address.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Validate Phone
|--------------------------------------------------------------------------
*/

if ($phone !== '' && mb_strlen($phone) > 30) {

  send_json([
    'success' => false,
    'message' => 'Phone number cannot exceed 30 characters.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Validate Password
|--------------------------------------------------------------------------
*/

if (strlen($password) < 8) {

  send_json([
    'success' => false,
    'message' => 'Password must be at least 8 characters long.'
  ], 422);
}

if ($password !== $password_confirmation) {

  send_json([
    'success' => false,
    'message' => 'Passwords do not match.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Check Existing User
|--------------------------------------------------------------------------
*/

$pdo = db();

if (
  user_exists_by_email(
    $pdo,
    $email
  )
) {

  send_json([
    'success' => false,
    'message' => 'An account with this email already exists.'
  ], 409);
}

/*
|--------------------------------------------------------------------------
| Create User
|--------------------------------------------------------------------------
*/

try {

  db_begin_transaction($pdo);

  $user_id = create_user(
    $pdo,
    $first_name,
    $last_name,
    $email,
    $phone !== '' ? $phone : null,
    $password
  );

  /*
   * Create email verification token.
   */
  $verification_token =
    create_email_verification_token(
      $pdo,
      $user_id
    );

  db_commit($pdo);

} catch (Throwable $e) {

  db_rollback($pdo);

  send_json([
    'success' => false,
    'message' => 'Unable to create your account.'
  ], 500);
}

/*
|--------------------------------------------------------------------------
| Send Verification Email
|--------------------------------------------------------------------------
*/

try {

  send_verification_email(
    $email,
    $first_name,
    $verification_token
  );

} catch (Throwable $e) {

  /*
   * The account has already been created.
   *
   * We don't roll back the database transaction here.
   * The verification email can be resent later.
   */

}

/*
|--------------------------------------------------------------------------
| Response
|--------------------------------------------------------------------------
*/

send_json([
  'success' => true,
  'message' =>
    'Account created successfully. Please check your email to verify your account.',
  'data' => [
    'user_id' => $user_id,
    'email' => $email
  ]
], 201);