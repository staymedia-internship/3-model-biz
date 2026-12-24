<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Get JSON Request Body
|--------------------------------------------------------------------------
*/

function get_request_body(): array
{
  $raw = file_get_contents('php://input');

  if (empty($raw)) {
    return [];
  }

  $data = json_decode($raw, true);

  if (json_last_error() !== JSON_ERROR_NONE) {
    send_json([
      'success' => false,
      'message' => 'Invalid JSON request body.'
    ], 400);
  }

  if (!is_array($data) || array_is_list($data)) {
    send_json([
      'success' => false,
      'message' => 'Request body must be a JSON object.'
    ], 400);
  }

  return $data;
}
