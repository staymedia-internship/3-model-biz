<?php

/*
|--------------------------------------------------------------------------
| ONE DOOR FOR THE NEW API ROUTES
|--------------------------------------------------------------------------
| The older auth files (api/auth/login.php ...) are real files and answer directly.
| Everything else under /api/ (menu, rooms, bookings, admin ...) is sent here by .htaccess,
| and this file picks the right function from the table below.
*/

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/functions/api-helpers.php';
require_once __DIR__ . '/functions/content.php';
require_once __DIR__ . '/functions/bookings.php';
require_once __DIR__ . '/functions/routes-public.php';
require_once __DIR__ . '/functions/paystack.php';
if (is_file(__DIR__ . '/functions/routes-admin.php')) {
  require_once __DIR__ . '/functions/routes-admin.php';
}

$method = $_SERVER['REQUEST_METHOD'];
$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$position = strpos($path, '/api/');
$path = trim($position === false ? $path : substr($path, $position + 5), '/');

$routes = [
  ['GET',  '#^content/([A-Za-z]+)$#',                 'route_content',               ['name']],
  ['GET',  '#^menu$#',                                'route_menu',                  []],
  ['GET',  '#^menu/([^/]+)$#',                        'route_menu_item',             ['id']],
  ['GET',  '#^hotel/rooms$#',                         'route_rooms',                 []],
  ['GET',  '#^hotel/availability$#',                  'route_availability',          []],
  ['GET',  '#^club/events$#',                         'route_events',                []],
  ['POST', '#^bookings$#',                            'route_create_booking',        []],
  ['GET',  '#^bookings/mine$#',                       'route_my_bookings',           []],
  ['GET',  '#^bookings/lookup$#',                     'route_booking_lookup',        []],
  ['GET',  '#^bookings/([A-Za-z0-9-]+)$#',            'route_booking',               ['ref']],
  ['POST', '#^bookings/([A-Za-z0-9-]+)/cancel$#',     'route_cancel_booking',        ['ref']],
  ['POST', '#^bookings/([A-Za-z0-9-]+)/pay-balance$#', 'route_pay_balance',            ['ref']],
  ['GET',  '#^payments/verify$#',                     'route_payment_verify',        []],
  ['POST', '#^payments/webhook$#',                   'route_paystack_webhook',      []],
  ['POST', '#^payments$#',                            'route_payments_unavailable',  []],
  ['GET',  '#^payments/mine$#',                       'route_my_payments',           []],
  ['POST', '#^contact$#',                             'route_contact',               []],
  ['POST', '#^newsletter$#',                          'route_newsletter',            []],
  ['GET',  '#^notifications$#',                       'route_notifications',         []],
  ['POST', '#^notifications/read-all$#',              'route_notifications_read_all', []],
  ['POST', '#^notifications/(\d+)/read$#',            'route_notification_read',     ['id']],
];

if (function_exists('admin_routes')) {
  $routes = array_merge($routes, admin_routes());
}

$path_matched = false;

foreach ($routes as [$route_method, $pattern, $handler, $names]) {
  if (!preg_match($pattern, $path, $matches)) {
    continue;
  }

  $path_matched = true;

  if ($route_method !== $method) {
    continue;
  }

  // Every request that changes something must carry the CSRF token (the website sends it automatically).
  if (!in_array($method, ['GET', 'HEAD', 'OPTIONS'], true) && $handler !== 'route_paystack_webhook') {
    validate_csrf_token();
  }

  array_shift($matches);
  $params = array_combine($names, array_map('urldecode', $matches)) ?: [];

  try {
    $handler($params);
  } catch (PDOException $e) {
    error_log('STAY MEDIA database error on ' . $method . ' /api/' . $path . ': ' . $e->getMessage());
    fail_json('Something went wrong on our side. Please try again.', 500);
  }

  exit;
}

if ($path_matched) {
  fail_json('Method not allowed.', 405);
}

fail_json('Not found.', 404);
