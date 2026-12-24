<?php

require_once __DIR__ . '/../../bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

/*
|--------------------------------------------------------------------------
| Validate CSRF token
|--------------------------------------------------------------------------
*/

validate_csrf_token();

/*
|--------------------------------------------------------------------------
| Check authentication
|--------------------------------------------------------------------------
*/

$user_id = $_SESSION['user_id'] ?? null;

if (!$user_id) {
  send_json([
    'success' => false,
    'message' => 'You are not currently logged in.'
  ], 401);
}

/*
|--------------------------------------------------------------------------
| Destroy session
|--------------------------------------------------------------------------
*/

try {

  // Remove all session data.
  $_SESSION = [];

  // Expire the session cookie.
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

  // Destroy the server-side session.
  if (!session_destroy()) {
    throw new RuntimeException(
      'Unable to destroy session.'
    );
  }

  send_json([
    'success' => true,
    'message' => 'You have been logged out successfully.'
  ]);

} catch (Throwable $e) {

  error_log(
    'STAY MEDIA logout error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' => 'Unable to log out at this time.'
  ], 500);
}
