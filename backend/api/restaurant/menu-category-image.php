<?php

require_once __DIR__ . '/../../bootstrap.php';

authenticate_api_request();

/*
|--------------------------------------------------------------------------
| Business Unit
|--------------------------------------------------------------------------
*/

$business_unit_id = 1;

/*
|--------------------------------------------------------------------------
| Category ID
|--------------------------------------------------------------------------
*/

$category_id = filter_input(
  INPUT_GET,
  'id',
  FILTER_VALIDATE_INT
);

if (!$category_id) {
  send_json([
    'success' => false,
    'message' => 'A valid category ID is required.'
  ], 422);
}

/*
|--------------------------------------------------------------------------
| Find Category
|--------------------------------------------------------------------------
*/

try {

  $stmt = db()->prepare("
        SELECT id, image_url
        FROM menu_categories
        WHERE id = ?
          AND business_unit_id = ?
        LIMIT 1
    ");

  $stmt->execute([
    $category_id,
    $business_unit_id
  ]);

  $category = $stmt->fetch();

  if (!$category) {
    send_json([
      'success' => false,
      'message' => 'Menu category not found.'
    ], 404);
  }

} catch (Throwable $e) {

  send_json([
    'success' => false,
    'message' => 'Unable to retrieve menu category.'
  ], 500);
}

/*
|--------------------------------------------------------------------------
| POST - Replace Category Image
|--------------------------------------------------------------------------
*/

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

  if (
    !isset($_FILES['image']) ||
    $_FILES['image']['error'] === UPLOAD_ERR_NO_FILE
  ) {
    send_json([
      'success' => false,
      'message' => 'Please select an image to upload.'
    ], 422);
  }

  $new_image_url = null;

  try {

    // Upload the new image.
    $new_image_url = upload_menu_category_image($_FILES['image']);

    // Update the category record.
    $stmt = db()->prepare("
            UPDATE menu_categories
            SET image_url = ?
            WHERE id = ?
              AND business_unit_id = ?
        ");

    $stmt->execute([
      $new_image_url,
      $category_id,
      $business_unit_id
    ]);

    // Delete the previous image only after the DB update succeeds.
    if (!empty($category['image_url'])) {
      delete_menu_category_image($category['image_url']);
    }

    send_json([
      'success' => true,
      'message' => 'Category image updated successfully.',
      'data' => [
        'id' => (int) $category_id,
        'image_url' => $new_image_url
      ]
    ]);

  } catch (Throwable $e) {

    // Clean up the newly uploaded file if the update failed.
    if ($new_image_url !== null) {
      delete_menu_category_image($new_image_url);
    }

    $status_code = $e instanceof RuntimeException ? 422 : 500;

    send_json([
      'success' => false,
      'message' => $e instanceof RuntimeException
        ? $e->getMessage()
        : 'Unable to update category image.'
    ], $status_code);
  }
}

/*
|--------------------------------------------------------------------------
| DELETE - Remove Category Image
|--------------------------------------------------------------------------
*/

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {

  try {

    // Set the image URL to NULL.
    $stmt = db()->prepare("
            UPDATE menu_categories
            SET image_url = NULL
            WHERE id = ?
              AND business_unit_id = ?
        ");

    $stmt->execute([
      $category_id,
      $business_unit_id
    ]);

    // Delete the old file after the database update.
    if (!empty($category['image_url'])) {
      delete_menu_category_image($category['image_url']);
    }

    send_json([
      'success' => true,
      'message' => 'Category image removed successfully.'
    ]);

  } catch (Throwable $e) {

    send_json([
      'success' => false,
      'message' => 'Unable to remove category image.'
    ], 500);
  }
}

/*
|--------------------------------------------------------------------------
| Unsupported Method
|--------------------------------------------------------------------------
*/

send_json([
  'success' => false,
  'message' => 'Method not allowed.'
], 405);
