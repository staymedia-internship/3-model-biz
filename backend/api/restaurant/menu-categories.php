<?php

require_once __DIR__ . '/../../bootstrap.php';

authenticate_api_request();

$method = strtoupper($_SERVER['REQUEST_METHOD']);

/*
|--------------------------------------------------------------------------
| Business Unit
|--------------------------------------------------------------------------
*/

$business_unit_id = 1;

/*
|--------------------------------------------------------------------------
| GET - List Categories
|--------------------------------------------------------------------------
*/

if ($method === 'GET') {

  try {

    $stmt = db()->prepare("
            SELECT
                id,
                name,
                description,
                image_url,
                status,
                sort_order,
                created_at,
                updated_at
            FROM menu_categories
            WHERE business_unit_id = ?
            ORDER BY sort_order ASC, id ASC
        ");

    $stmt->execute([$business_unit_id]);

    send_json([
      'success' => true,
      'data' => $stmt->fetchAll()
    ]);

  } catch (Throwable $e) {

    send_json([
      'success' => false,
      'message' => 'Unable to retrieve menu categories.'
    ], 500);
  }
}

/*
|--------------------------------------------------------------------------
| POST - Create Category
|--------------------------------------------------------------------------
| Accepts JSON or multipart/form-data.
| The image field is optional.
|--------------------------------------------------------------------------
*/

if ($method === 'POST') {

  $is_multipart = strpos(
    $_SERVER['CONTENT_TYPE'] ?? '',
    'multipart/form-data'
  ) === 0;

  $data = $is_multipart ? $_POST : get_request_body();

  $name = trim($data['name'] ?? '');
  $description = trim($data['description'] ?? '');
  $sort_order = (int) ($data['sort_order'] ?? 0);

  if ($name === '') {
    send_json([
      'success' => false,
      'message' => 'Category name is required.'
    ], 422);
  }

  if (mb_strlen($name) > 100) {
    send_json([
      'success' => false,
      'message' => 'Category name cannot exceed 100 characters.'
    ], 422);
  }

  $image_url = null;

  try {

    // Upload an image only when one was actually provided.
    if (
      isset($_FILES['image']) &&
      $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE
    ) {
      $image_url = upload_menu_category_image($_FILES['image']);
    }

    $stmt = db()->prepare("
            INSERT INTO menu_categories
                (business_unit_id, name, description, image_url, sort_order)
            VALUES (?, ?, ?, ?, ?)
        ");

    $stmt->execute([
      $business_unit_id,
      $name,
      $description !== '' ? $description : null,
      $image_url,
      $sort_order
    ]);

    $category_id = (int) db()->lastInsertId();

    send_json([
      'success' => true,
      'message' => 'Menu category created successfully.',
      'data' => [
        'id' => $category_id,
        'image_url' => $image_url
      ]
    ], 201);

  } catch (Throwable $e) {

    // Remove the uploaded file if the database insert failed.
    if ($image_url !== null) {
      delete_menu_category_image($image_url);
    }

    $status_code = $e instanceof RuntimeException ? 422 : 500;

    send_json([
      'success' => false,
      'message' => $e instanceof RuntimeException
        ? $e->getMessage()
        : 'Unable to create menu category.'
    ], $status_code);
  }
}

/*
|--------------------------------------------------------------------------
| PATCH - Update Category Details
|--------------------------------------------------------------------------
| Image uploads are handled by menu-category-image.php.
|--------------------------------------------------------------------------
*/

if ($method === 'PATCH') {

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

  $data = get_request_body();

  $name = trim($data['name'] ?? '');
  $description = trim($data['description'] ?? '');
  $sort_order = (int) ($data['sort_order'] ?? 0);
  $status = $data['status'] ?? 'active';

  if ($name === '') {
    send_json([
      'success' => false,
      'message' => 'Category name is required.'
    ], 422);
  }

  if (mb_strlen($name) > 100) {
    send_json([
      'success' => false,
      'message' => 'Category name cannot exceed 100 characters.'
    ], 422);
  }

  if (!in_array($status, ['active', 'inactive'], true)) {
    send_json([
      'success' => false,
      'message' => 'Invalid category status.'
    ], 422);
  }

  try {

    $stmt = db()->prepare("
            UPDATE menu_categories
            SET
                name = ?,
                description = ?,
                status = ?,
                sort_order = ?
            WHERE id = ?
              AND business_unit_id = ?
        ");

    $stmt->execute([
      $name,
      $description !== '' ? $description : null,
      $status,
      $sort_order,
      $category_id,
      $business_unit_id
    ]);

    $check = db()->prepare("
            SELECT id
            FROM menu_categories
            WHERE id = ?
              AND business_unit_id = ?
        ");

    $check->execute([
      $category_id,
      $business_unit_id
    ]);

    if (!$check->fetch()) {
      send_json([
        'success' => false,
        'message' => 'Menu category not found.'
      ], 404);
    }

    send_json([
      'success' => true,
      'message' => 'Menu category updated successfully.'
    ]);

  } catch (Throwable $e) {

    send_json([
      'success' => false,
      'message' => 'Unable to update menu category.'
    ], 500);
  }
}

/*
|--------------------------------------------------------------------------
| DELETE - Deactivate Category
|--------------------------------------------------------------------------
*/

if ($method === 'DELETE') {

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

  try {

    $stmt = db()->prepare("
            UPDATE menu_categories
            SET status = 'inactive'
            WHERE id = ?
              AND business_unit_id = ?
        ");

    $stmt->execute([
      $category_id,
      $business_unit_id
    ]);

    if ($stmt->rowCount() === 0) {
      send_json([
        'success' => false,
        'message' => 'Category not found or already inactive.'
      ], 404);
    }

    send_json([
      'success' => true,
      'message' => 'Menu category deactivated successfully.'
    ]);

  } catch (Throwable $e) {

    send_json([
      'success' => false,
      'message' => 'Unable to deactivate menu category.'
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
