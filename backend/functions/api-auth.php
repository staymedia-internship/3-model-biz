<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

function authenticate_api_request(): void
{
  $authorization = '';

  /*
   * Try the standard Apache/PHP location first.
   */
  if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
    $authorization = $_SERVER['HTTP_AUTHORIZATION'];
  }

  /*
   * Apache may expose the Authorization header through
   * getallheaders() instead.
   */
  if (empty($authorization) && function_exists('getallheaders')) {
    $headers = getallheaders();

    if (!empty($headers['Authorization'])) {
      $authorization = $headers['Authorization'];
    } elseif (!empty($headers['authorization'])) {
      $authorization = $headers['authorization'];
    }
  }

  /*
   * Some Apache configurations use REDIRECT_HTTP_AUTHORIZATION.
   */
  if (
    empty($authorization) &&
    !empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])
  ) {
    $authorization = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
  }

  /*
   * No Authorization header was found.
   */
  if (empty($authorization)) {
    send_json([
      'success' => false,
      'message' => 'Authorization required.'
    ], 401);
  }

  /*
   * Validate Bearer token format.
   */
  if (
    !preg_match(
      '/^Bearer\s+(.+)$/i',
      trim($authorization),
      $matches
    )
  ) {
    send_json([
      'success' => false,
      'message' => 'Invalid authorization format.'
    ], 401);
  }

  $provided_token = trim($matches[1]);

  /*
   * Compare the provided token with the API secret.
   */
  if (
    !hash_equals(
      STAY_MEDIA_API_SECRET,
      $provided_token
    )
  ) {
    send_json([
      'success' => false,
      'message' => 'Invalid API credentials.'
    ], 401);
  }
}