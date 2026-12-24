<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

function send_json(
  array $data,
  int $statusCode = 200
): never {

  http_response_code($statusCode);

  header(
    'Content-Type: application/json; charset=utf-8'
  );

  echo json_encode(
    $data,
    JSON_UNESCAPED_UNICODE
  );

  exit;
}