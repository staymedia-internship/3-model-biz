<?php

require_once __DIR__ . '/../../bootstrap.php';

authenticate_api_request();

/*
|--------------------------------------------------------------------------
| Validate Request Method
|--------------------------------------------------------------------------
*/

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if (!in_array($method, ['POST', 'DELETE'], true)) {
  header('Allow: POST, DELETE');

  send_json([
    'success' => false,
    'message' => 'Method not allowed.'
  ], 405);
}

/*
|--------------------------------------------------------------------------
| Validate Menu Item ID
|--------------------------------------------------------------------------
*/

$item_id = filter_var(
  $_GET['id'] ?? null,
  FILTER_VALIDATE_INT
);

if (!$item_id || $item_id < 1) {
  send_json([
    'success' => false,
    'message' => 'A valid menu item ID is required.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Find Existing Menu Item
|--------------------------------------------------------------------------
*/

try {

  $stmt = db()->prepare("
        SELECT id, image_url
        FROM menu_items
        WHERE id = ?
        AND business_unit_id = ?
        LIMIT 1
    ");

  $stmt->execute([
    $item_id,
    1
  ]);

  $menu_item = $stmt->fetch(PDO::FETCH_ASSOC);

  if (!$menu_item) {
    send_json([
      'success' => false,
      'message' => 'Menu item not found.'
    ], 404);
  }

  $old_image_url = $menu_item['image_url'];

} catch (Throwable $e) {

  error_log(
    'STAY MEDIA menu item image lookup error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' => 'Unable to retrieve menu item.'
  ], 500);
}

/*
|--------------------------------------------------------------------------
| DELETE: Remove Current Image
|--------------------------------------------------------------------------
*/

if ($method === 'DELETE') {

  try {

    $stmt = db()->prepare("
            UPDATE menu_items
            SET image_url = NULL
            WHERE id = ?
            AND business_unit_id = ?
        ");

    $stmt->execute([
      $item_id,
      1
    ]);

    // Delete only images managed by our upload helper.
    // External image URLs are left untouched.
    if (!empty($old_image_url)) {
      delete_menu_item_image($old_image_url);
    }

    send_json([
      'success' => true,
      'message' => 'Menu item image removed successfully.',
      'data' => [
        'id' => (int) $item_id,
        'image_url' => null
      ]
    ]);

  } catch (Throwable $e) {

    error_log(
      'STAY MEDIA menu item image deletion error: ' .
      $e->getMessage()
    );

    send_json([
      'success' => false,
      'message' => 'Unable to remove menu item image.'
    ], 500);
  }
}

/*
|--------------------------------------------------------------------------
| POST: Validate Uploaded Image
|--------------------------------------------------------------------------
*/

if (!isset($_FILES['image'])) {
  send_json([
    'success' => false,
    'message' => 'Please select an image to upload.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Upload New Image
|--------------------------------------------------------------------------
*/

$new_image_url = null;

try {

  $new_image_url = upload_menu_item_image($_FILES['image']);

} catch (RuntimeException $e) {

  send_json([
    'success' => false,
    'message' => $e->getMessage()
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Update Menu Item Image
|--------------------------------------------------------------------------
*/

try {

  $stmt = db()->prepare("
        UPDATE menu_items
        SET image_url = ?
        WHERE id = ?
        AND business_unit_id = ?
    ");

  $stmt->execute([
    $new_image_url,
    $item_id,
    1
  ]);

} catch (Throwable $e) {

  // Remove the newly uploaded image if the database update fails.
  delete_menu_item_image($new_image_url);

  error_log(
    'STAY MEDIA menu item image update error: ' .
    $e->getMessage()
  );

  send_json([
    'success' => false,
    'message' => 'Unable to update menu item image.'
  ], 500);
}

/*
|--------------------------------------------------------------------------
| Delete Previous Locally Uploaded Image
|--------------------------------------------------------------------------
*/

if ($old_image_url !== $new_image_url) {
  delete_menu_item_image($old_image_url);
}

/*
|--------------------------------------------------------------------------
| Success Response
|--------------------------------------------------------------------------
*/

send_json([
  'success' => true,
  'message' => 'Menu item image updated successfully.',
  'data' => [
    'id' => (int) $item_id,
    'image_url' => $new_image_url
  ]
]);
