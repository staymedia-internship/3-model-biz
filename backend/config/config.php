<?php

if (!defined('STAY_MEDIA_API')) {
  define('STAY_MEDIA_API', true);
}

function env_or(string $key, $default)
{
  $value = getenv($key);
  return ($value === false || $value === '') ? $default : $value;
}

// Database (Postgres)
define('DB_HOST', env_or('DB_HOST', 'localhost'));
define('DB_PORT', env_or('DB_PORT', '5432'));
define('DB_NAME', env_or('DB_NAME', 'stay-media'));
define('DB_USER', env_or('DB_USER', 'postgres'));
define('DB_PASS', env_or('DB_PASS', ''));
define('DB_SSLMODE', env_or('DB_SSLMODE', 'prefer'));
define('DB_CHARSET', 'utf8');

// Frontend
define('STAY_MEDIA_FRONTEND_URL', env_or('FRONTEND_URL', 'http://localhost:5173'));

// API secret
define('STAY_MEDIA_API_SECRET', env_or('API_SECRET', 'stay-media-local-api-2026-secret'));

// Email
define('MAIL_HOST', env_or('MAIL_HOST', 'localhost'));
define('MAIL_PORT', (int) env_or('MAIL_PORT', 1025));
define('MAIL_USERNAME', env_or('MAIL_USERNAME', ''));
define('MAIL_PASSWORD', env_or('MAIL_PASSWORD', ''));
define('MAIL_ENCRYPTION', env_or('MAIL_ENCRYPTION', ''));
define('MAIL_FROM_ADDRESS', env_or('MAIL_FROM_ADDRESS', 'no-reply@staymedia.local'));
define('MAIL_FROM_NAME', env_or('MAIL_FROM_NAME', 'STAY MEDIA'));

// Cloudinary (admin image uploads). Leave empty to switch uploads off.
define('CLOUDINARY_CLOUD_NAME', env_or('CLOUDINARY_CLOUD_NAME', ''));
define('CLOUDINARY_API_KEY', env_or('CLOUDINARY_API_KEY', ''));
define('CLOUDINARY_API_SECRET', env_or('CLOUDINARY_API_SECRET', ''));

// Turn on once Paystack/Flutterwave is connected. Until then bookings are "pay later" (the team contacts the customer).
define('PAYMENTS_ENABLED', env_or('PAYMENTS_ENABLED', 'false') === 'true');

// Paystack. The SECRET key goes only in the Render environment, never in code or GitHub.
define('PAYSTACK_SECRET_KEY', env_or('PAYSTACK_SECRET_KEY', ''));
define('PAYSTACK_BASE_URL', env_or('PAYSTACK_BASE_URL', 'https://api.paystack.co'));
