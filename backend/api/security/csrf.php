<?php

session_start();

require_once __DIR__ . "/../../bootstrap.php";

header('Content-Type: application/json');

send_json([
  'success' => true,
  'csrf_token' => generate_csrf_token()
]);