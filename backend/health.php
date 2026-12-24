<?php

define('STAY_MEDIA_API', true);

require_once __DIR__ . '/config/config.php';

require_once __DIR__ . '/functions/response.php';
require_once __DIR__ . '/functions/api-auth.php';
require_once __DIR__ . '/functions/database.php';

authenticate_api_request();

try {

  db();

  send_json([
    'success' => true,
    'message' => 'STAY MEDIA API is running.',
    'database' => 'connected'
  ]);

} catch (Throwable $e) {

  send_json([
    'success' => false,
    'message' => 'API is running but database connection failed.'
  ], 500);
}