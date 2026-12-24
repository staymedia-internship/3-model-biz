<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/**
 * Destroy the current customer session.
 */
function destroy_customer_session(): void
{
  $_SESSION = [];

  if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();

    setcookie(
      session_name(),
      '',
      [
        'expires' => time() - 42000,
        'path' => $params['path'],
        'domain' => $params['domain'],
        'secure' => $params['secure'],
        'httponly' => $params['httponly'],
        'samesite' => $params['samesite'] ?? 'Lax'
      ]
    );
  }

  if (session_status() === PHP_SESSION_ACTIVE) {
    session_destroy();
  }
}

/**
 * Require a valid authenticated customer session.
 *
 * Returns the customer record or sends a 401 response.
 */
function require_customer_auth(PDO $pdo): array
{
  $user_id = $_SESSION['user_id'] ?? null;
  $session_version = $_SESSION['session_version'] ?? null;

  if (
    !$user_id ||
    !is_numeric($user_id) ||
    $session_version === null ||
    !is_numeric($session_version)
  ) {
    destroy_customer_session();

    send_json([
      'success' => false,
      'message' => 'Unauthenticated. Please log in again.'
    ], 401);
  }

  $user = user_find_by_id($pdo, (int) $user_id);

  if (
    !$user ||
    $user['status'] !== 'active' ||
    $user['email_verified_at'] === null ||
    (int) $user['session_version'] !== (int) $session_version
  ) {
    destroy_customer_session();

    send_json([
      'success' => false,
      'message' => 'Your session is no longer valid. Please log in again.'
    ], 401);
  }

  return $user;
}
