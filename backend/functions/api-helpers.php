<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Small helpers shared by the new endpoints
|--------------------------------------------------------------------------
*/

date_default_timezone_set('Africa/Lagos');

function fail_json(string $message, int $status = 400, array $errors = []): never
{
  $body = ['success' => false, 'message' => $message];

  if ($errors) {
    $body['errors'] = $errors;
  }

  send_json($body, $status);
}

function ok_json(array $data = [], string $message = 'OK', int $status = 200): never
{
  send_json(['success' => true, 'message' => $message, 'data' => $data === [] ? new stdClass() : $data], $status);
}

/** The logged-in customer, or null for a guest. Never sends a 401. */
function optional_customer(PDO $pdo): ?array
{
  $user_id = $_SESSION['user_id'] ?? null;

  if (!$user_id || !is_numeric($user_id)) {
    return null;
  }

  $user = user_find_by_id($pdo, (int) $user_id);

  if (
    !$user ||
    $user['status'] !== 'active' ||
    $user['email_verified_at'] === null ||
    (int) $user['session_version'] !== (int) ($_SESSION['session_version'] ?? -1)
  ) {
    return null;
  }

  return $user;
}

/** Only a logged-in user whose role is "admin" gets past. Call this FIRST in every admin route. */
function require_admin(PDO $pdo): array
{
  $user = require_customer_auth($pdo);

  if (($user['role'] ?? '') !== 'admin') {
    fail_json('You do not have permission to do this.', 403);
  }

  return $user;
}

function today_string(): string
{
  return date('Y-m-d');
}

function add_days(string $date, int $days): string
{
  return date('Y-m-d', strtotime($date . ' ' . ($days >= 0 ? '+' : '') . $days . ' day'));
}

function valid_date(?string $value): bool
{
  if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
    return false;
  }

  [$y, $m, $d] = array_map('intval', explode('-', $value));

  return checkdate($m, $d, $y);
}

function nights_between(string $check_in, string $check_out): int
{
  return (int) round((strtotime($check_out) - strtotime($check_in)) / 86400);
}

function iso_time(?string $timestamp): ?string
{
  // The database stores UTC; the trailing Z tells the browser so it shows the customer's local time.
  return $timestamp ? str_replace(' ', 'T', substr($timestamp, 0, 19)) . 'Z' : null;
}

/** The JSON the website sent, as an array. Empty body = empty array. */
function json_body(): array
{
  $raw = file_get_contents('php://input');

  if ($raw === false || trim($raw) === '') {
    return [];
  }

  $data = json_decode($raw, true);

  if (json_last_error() !== JSON_ERROR_NONE || !is_array($data) || array_is_list($data) && $data !== []) {
    fail_json('Invalid JSON request body.', 400);
  }

  return $data;
}
