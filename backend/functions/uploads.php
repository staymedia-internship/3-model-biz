<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Upload Configuration
|--------------------------------------------------------------------------
*/

define('STAY_MEDIA_UPLOAD_MAX_SIZE', 5 * 1024 * 1024);

define('STAY_MEDIA_MENU_UPLOAD_DIR', dirname(__DIR__) . '/uploads/menu-items/');

define(
  'STAY_MEDIA_MENU_UPLOAD_URL',
  'http://localhost/stay-media-3-model-biz/backend/uploads/menu-items/'
);

define(
  'STAY_MEDIA_CATEGORY_UPLOAD_DIR',
  dirname(__DIR__) . '/uploads/menu-categories/'
);

define(
  'STAY_MEDIA_CATEGORY_UPLOAD_URL',
  'http://localhost/stay-media-3-model-biz/backend/uploads/menu-categories/'
);


/*
|--------------------------------------------------------------------------
| Upload Menu Item Image
|--------------------------------------------------------------------------
*/

function upload_menu_item_image(array $file): string
{
  // Check upload error.
  if (!isset($file['error']) || is_array($file['error'])) {
    throw new RuntimeException('Invalid image upload.');
  }

  if ($file['error'] !== UPLOAD_ERR_OK) {

    $errors = [
      UPLOAD_ERR_INI_SIZE => 'Image exceeds the server upload limit.',
      UPLOAD_ERR_FORM_SIZE => 'Image exceeds the allowed size.',
      UPLOAD_ERR_PARTIAL => 'Image was only partially uploaded.',
      UPLOAD_ERR_NO_FILE => 'No image was uploaded.',
      UPLOAD_ERR_NO_TMP_DIR => 'Server temporary directory is missing.',
      UPLOAD_ERR_CANT_WRITE => 'Server could not save the image.',
      UPLOAD_ERR_EXTENSION => 'Image upload was blocked by the server.'
    ];

    throw new RuntimeException(
      $errors[$file['error']] ?? 'Image upload failed.'
    );
  }

  // Check file size.
  if (
    !isset($file['size']) ||
    $file['size'] < 1 ||
    $file['size'] > STAY_MEDIA_UPLOAD_MAX_SIZE
  ) {
    throw new RuntimeException('Image must be between 1 byte and 5 MB.');
  }

  // Confirm that the temporary uploaded file exists.
  if (
    !isset($file['tmp_name']) ||
    !is_uploaded_file($file['tmp_name'])
  ) {
    throw new RuntimeException('Invalid uploaded file.');
  }

  // Detect the actual MIME type.
  $finfo = new finfo(FILEINFO_MIME_TYPE);
  $mime_type = $finfo->file($file['tmp_name']);

  $allowed_types = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
  ];

  if (!isset($allowed_types[$mime_type])) {
    throw new RuntimeException(
      'Only JPEG, PNG and WebP images are allowed.'
    );
  }

  // Confirm that PHP can recognize the image.
  $image_info = getimagesize($file['tmp_name']);

  if ($image_info === false) {
    throw new RuntimeException('The uploaded file is not a valid image.');
  }

  // Ensure the upload directory exists.
  if (!is_dir(STAY_MEDIA_MENU_UPLOAD_DIR)) {

    if (!mkdir(STAY_MEDIA_MENU_UPLOAD_DIR, 0755, true)) {
      throw new RuntimeException('Unable to create upload directory.');
    }
  }

  if (!is_writable(STAY_MEDIA_MENU_UPLOAD_DIR)) {
    throw new RuntimeException('Upload directory is not writable.');
  }

  // Generate a random filename.
  $filename = bin2hex(random_bytes(16))
    . '.'
    . $allowed_types[$mime_type];

  $destination = STAY_MEDIA_MENU_UPLOAD_DIR . $filename;

  // Move uploaded image.
  if (!move_uploaded_file($file['tmp_name'], $destination)) {
    throw new RuntimeException('Unable to save uploaded image.');
  }

  // Return public image URL.
  return STAY_MEDIA_MENU_UPLOAD_URL . $filename;
}


/*
|--------------------------------------------------------------------------
| Delete Uploaded Menu Item Image
|--------------------------------------------------------------------------
*/

function delete_menu_item_image(?string $image_url): bool
{
  if (empty($image_url)) {
    return false;
  }

  // Only delete images belonging to our menu upload directory.
  $base_url = STAY_MEDIA_MENU_UPLOAD_URL;

  if (strpos($image_url, $base_url) !== 0) {
    return false;
  }

  $filename = basename(parse_url($image_url, PHP_URL_PATH));

  // Only allow generated image filenames.
  if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $filename)) {
    return false;
  }

  $file_path = STAY_MEDIA_MENU_UPLOAD_DIR . $filename;

  if (is_file($file_path)) {
    return unlink($file_path);
  }

  return false;
}


/*
|--------------------------------------------------------------------------
| Upload Menu Category Image
|--------------------------------------------------------------------------
*/

function upload_menu_category_image(array $file): string
{
  if (!isset($file['error']) || is_array($file['error'])) {
    throw new RuntimeException('Invalid image upload.');
  }

  if ($file['error'] !== UPLOAD_ERR_OK) {
    throw new RuntimeException('Category image upload failed.');
  }

  if (
    !isset($file['size']) ||
    $file['size'] < 1 ||
    $file['size'] > STAY_MEDIA_UPLOAD_MAX_SIZE
  ) {
    throw new RuntimeException('Image must be between 1 byte and 5 MB.');
  }

  if (
    !isset($file['tmp_name']) ||
    !is_uploaded_file($file['tmp_name'])
  ) {
    throw new RuntimeException('Invalid uploaded file.');
  }

  $finfo = new finfo(FILEINFO_MIME_TYPE);
  $mime_type = $finfo->file($file['tmp_name']);

  $allowed_types = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
  ];

  if (!isset($allowed_types[$mime_type])) {
    throw new RuntimeException(
      'Only JPEG, PNG and WebP images are allowed.'
    );
  }

  if (getimagesize($file['tmp_name']) === false) {
    throw new RuntimeException('The uploaded file is not a valid image.');
  }

  if (!is_dir(STAY_MEDIA_CATEGORY_UPLOAD_DIR)) {
    if (!mkdir(STAY_MEDIA_CATEGORY_UPLOAD_DIR, 0755, true)) {
      throw new RuntimeException('Unable to create category upload directory.');
    }
  }

  if (!is_writable(STAY_MEDIA_CATEGORY_UPLOAD_DIR)) {
    throw new RuntimeException('Category upload directory is not writable.');
  }

  $filename = bin2hex(random_bytes(16))
    . '.'
    . $allowed_types[$mime_type];

  $destination = STAY_MEDIA_CATEGORY_UPLOAD_DIR . $filename;

  if (!move_uploaded_file($file['tmp_name'], $destination)) {
    throw new RuntimeException('Unable to save category image.');
  }

  return STAY_MEDIA_CATEGORY_UPLOAD_URL . $filename;
}


/*
|--------------------------------------------------------------------------
| Delete Uploaded Menu Category Image
|--------------------------------------------------------------------------
*/

function delete_menu_category_image(?string $image_url): bool
{
  if (empty($image_url)) {
    return false;
  }

  if (strpos($image_url, STAY_MEDIA_CATEGORY_UPLOAD_URL) !== 0) {
    return false;
  }

  $filename = basename(parse_url($image_url, PHP_URL_PATH));

  if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $filename)) {
    return false;
  }

  $file_path = STAY_MEDIA_CATEGORY_UPLOAD_DIR . $filename;

  if (is_file($file_path)) {
    return unlink($file_path);
  }

  return false;
}
