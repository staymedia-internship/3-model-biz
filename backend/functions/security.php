<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Generate CSRF Token
|--------------------------------------------------------------------------
*/

function generate_csrf_token(): string
{
  if (empty($_SESSION['csrf_token'])) {

    $_SESSION['csrf_token'] =
      bin2hex(random_bytes(32));
  }

  return $_SESSION['csrf_token'];
}

/*
|--------------------------------------------------------------------------
| Validate CSRF Token
|--------------------------------------------------------------------------
*/

function validate_csrf_token(): void
{
  $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

  if (
    empty($_SESSION['csrf_token']) ||
    empty($token) ||
    !hash_equals(
      $_SESSION['csrf_token'],
      $token
    )
  ) {

    send_json([
      'success' => false,
      'message' => 'Invalid CSRF token.'
    ], 403);
  }
}