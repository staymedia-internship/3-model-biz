<?php

require_once __DIR__ . '/../../bootstrap.php';

authenticate_api_request();

/*
|--------------------------------------------------------------------------
| Request Method
|--------------------------------------------------------------------------
*/

$method = strtoupper($_SERVER['REQUEST_METHOD']);

/*
|--------------------------------------------------------------------------
| Business Unit
|--------------------------------------------------------------------------
*/

$business_unit_id = 1;

/*
|--------------------------------------------------------------------------
| GET - Retrieve Menu Items
|--------------------------------------------------------------------------
|
| Supported query parameters:
|
| ?id=1
| ?category_id=2
| ?status=active
| ?is_featured=1
|
*/

if ($method === 'GET') {

  try {

    $sql = "
            SELECT
                mi.id,
                mi.business_unit_id,
                mi.category_id,
                mc.name AS category_name,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                mi.status,
                mi.is_featured,
                mi.sort_order,
                mi.created_at,
                mi.updated_at
            FROM menu_items mi
            LEFT JOIN menu_categories mc
                ON mi.category_id = mc.id
                AND mc.business_unit_id = mi.business_unit_id
            WHERE mi.business_unit_id = ?
        ";

    $params = [$business_unit_id];

    /*
    |--------------------------------------------------------------------------
    | Filter By Item ID
    |--------------------------------------------------------------------------
    */

    if (isset($_GET['id'])) {

      $item_id = filter_var(
        $_GET['id'],
        FILTER_VALIDATE_INT
      );

      if (!$item_id || $item_id < 1) {

        send_json([
          'success' => false,
          'message' => 'A valid menu item ID is required.'
        ], 422);
      }

      $sql .= " AND mi.id = ?";
      $params[] = $item_id;
    }

    /*
    |--------------------------------------------------------------------------
    | Filter By Category
    |--------------------------------------------------------------------------
    */

    if (isset($_GET['category_id'])) {

      $category_id = filter_var(
        $_GET['category_id'],
        FILTER_VALIDATE_INT
      );

      if (!$category_id || $category_id < 1) {

        send_json([
          'success' => false,
          'message' => 'A valid category ID is required.'
        ], 422);
      }

      $sql .= " AND mi.category_id = ?";
      $params[] = $category_id;
    }

    /*
    |--------------------------------------------------------------------------
    | Filter By Status
    |--------------------------------------------------------------------------
    */

    if (isset($_GET['status'])) {

      $status = $_GET['status'];

      if (!in_array($status, ['active', 'inactive'], true)) {

        send_json([
          'success' => false,
          'message' => 'Invalid menu item status.'
        ], 422);
      }

      $sql .= " AND mi.status = ?";
      $params[] = $status;
    }

    /*
    |--------------------------------------------------------------------------
    | Filter Featured Items
    |--------------------------------------------------------------------------
    */

    if (isset($_GET['is_featured'])) {

      $is_featured = filter_var(
        $_GET['is_featured'],
        FILTER_VALIDATE_INT
      );

      if (!in_array($is_featured, [0, 1], true)) {

        send_json([
          'success' => false,
          'message' => 'is_featured must be 0 or 1.'
        ], 422);
      }

      $sql .= " AND mi.is_featured = ?";
      $params[] = $is_featured;
    }

    /*
    |--------------------------------------------------------------------------
    | Ordering
    |--------------------------------------------------------------------------
    */

    $sql .= " ORDER BY mi.sort_order ASC, mi.id DESC";

    $stmt = db()->prepare($sql);
    $stmt->execute($params);

    $items = $stmt->fetchAll();

    /*
    |--------------------------------------------------------------------------
    | Single Item Response
    |--------------------------------------------------------------------------
    */

    if (isset($_GET['id'])) {

      if (!$items) {

        send_json([
          'success' => false,
          'message' => 'Menu item not found.'
        ], 404);
      }

      send_json([
        'success' => true,
        'data' => $items[0]
      ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Multiple Items Response
    |--------------------------------------------------------------------------
    */

    send_json([
      'success' => true,
      'data' => $items,
      'count' => count($items)
    ]);

  } catch (Throwable $e) {

    send_json([
      'success' => false,
      'message' => 'Unable to retrieve menu items.'
    ], 500);
  }
}


/*
|--------------------------------------------------------------------------
| POST - Create Menu Item
|--------------------------------------------------------------------------
*/

if ($method === 'POST') {

  $content_type = $_SERVER['CONTENT_TYPE'] ?? '';

  if (stripos($content_type, 'application/json') !== false) {

    // Existing JSON requests remain supported.
    $data = get_request_body();

  } elseif (stripos($content_type, 'multipart/form-data') !== false) {

    // Multipart requests allow image uploads.
    $data = $_POST;

  } else {

    send_json([
      'success' => false,
      'message' => 'Content-Type must be application/json or multipart/form-data.'
    ], 415);
  }

  $image_file = $_FILES['image'] ?? null;

  $name = trim($data['name'] ?? '');
  $description = trim($data['description'] ?? '');
  $category_id = $data['category_id'] ?? null;
  $price = $data['price'] ?? null;
  $image_url = trim($data['image_url'] ?? '');
  $status = $data['status'] ?? 'active';
  $is_featured = $data['is_featured'] ?? 0;
  $sort_order = $data['sort_order'] ?? 0;

  /*
  |--------------------------------------------------------------------------
  | Validate Name
  |--------------------------------------------------------------------------
  */

  if ($name === '') {

    send_json([
      'success' => false,
      'message' => 'Menu item name is required.'
    ], 422);
  }

  if (mb_strlen($name) > 150) {

    send_json([
      'success' => false,
      'message' => 'Menu item name cannot exceed 150 characters.'
    ], 422);
  }

  /*
  |--------------------------------------------------------------------------
  | Validate Price
  |--------------------------------------------------------------------------
  */

  if (
    $price === null ||
    !is_numeric($price) ||
    !is_finite((float) $price) ||
    (float) $price < 0 ||
    (float) $price > 9999999999.99
  ) {

    send_json([
      'success' => false,
      'message' => 'A valid menu item price is required.'
    ], 422);
  }

  /*
  |--------------------------------------------------------------------------
  | Validate Category
  |--------------------------------------------------------------------------
  */

  if ($category_id !== null && $category_id !== '') {

    $category_id = filter_var(
      $category_id,
      FILTER_VALIDATE_INT
    );

    if (!$category_id || $category_id < 1) {

      send_json([
        'success' => false,
        'message' => 'Invalid category ID.'
      ], 422);
    }

    $check = db()->prepare("
            SELECT id
            FROM menu_categories
            WHERE id = ?
            AND business_unit_id = ?
            AND status = 'active'
            LIMIT 1
        ");

    $check->execute([
      $category_id,
      $business_unit_id
    ]);

    if (!$check->fetch()) {

      send_json([
        'success' => false,
        'message' => 'Selected menu category does not exist or is inactive.'
      ], 422);
    }

  } else {

    $category_id = null;
  }

  /*
  |--------------------------------------------------------------------------
  | Validate Status
  |--------------------------------------------------------------------------
  */

  if (!in_array($status, ['active', 'inactive'], true)) {

    send_json([
      'success' => false,
      'message' => 'Invalid menu item status.'
    ], 422);
  }

  /*
  |--------------------------------------------------------------------------
  | Validate Featured Status
  |--------------------------------------------------------------------------
  */

  if (!in_array($is_featured, [0, 1, '0', '1', true, false], true)) {

    send_json([
      'success' => false,
      'message' => 'is_featured must be 0 or 1.'
    ], 422);
  }

  $is_featured = (int) (bool) $is_featured;

  /*
  |--------------------------------------------------------------------------
  | Validate Sort Order
  |--------------------------------------------------------------------------
  */

  $sort_order = filter_var(
    $sort_order,
    FILTER_VALIDATE_INT
  );

  if ($sort_order === false || $sort_order < 0) {

    send_json([
      'success' => false,
      'message' => 'Sort order must be a non-negative integer.'
    ], 422);
  }

  /*
  |--------------------------------------------------------------------------
  | Validate Image URL
  |--------------------------------------------------------------------------
  */

  if ($image_url !== '') {

    if (
      mb_strlen($image_url) > 500 ||
      !filter_var($image_url, FILTER_VALIDATE_URL) ||
      !in_array(
        strtolower((string) parse_url($image_url, PHP_URL_SCHEME)),
        ['http', 'https'],
        true
      )
    ) {

      send_json([
        'success' => false,
        'message' => 'A valid HTTP or HTTPS image URL is required.'
      ], 422);
    }

  } else {

    $image_url = null;
  }

  /*
|--------------------------------------------------------------------------
| Upload Menu Item Image
|--------------------------------------------------------------------------
*/

  $uploaded_image_url = null;

  if (
    $image_file !== null &&
    ($image_file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE
  ) {

    // Do not accept both an uploaded image and an external image URL.
    if ($image_url !== null) {
      send_json([
        'success' => false,
        'message' => 'Provide either an image upload or an image URL, not both.'
      ], 422);
    }

    try {

      $uploaded_image_url = upload_menu_item_image($image_file);
      $image_url = $uploaded_image_url;

    } catch (RuntimeException $e) {

      send_json([
        'success' => false,
        'message' => $e->getMessage()
      ], 422);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Insert Menu Item
  |--------------------------------------------------------------------------
  */

  try {

    $stmt = db()->prepare("
            INSERT INTO menu_items (
                business_unit_id,
                category_id,
                name,
                description,
                price,
                image_url,
                status,
                is_featured,
                sort_order
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");

    $stmt->execute([
      $business_unit_id,
      $category_id,
      $name,
      $description !== '' ? $description : null,
      number_format((float) $price, 2, '.', ''),
      $image_url,
      $status,
      $is_featured,
      $sort_order
    ]);

    $item_id = (int) db()->lastInsertId();

    send_json([
      'success' => true,
      'message' => 'Menu item created successfully.',
      'data' => [
        'id' => $item_id
      ]
    ], 201);

  } catch (Throwable $e) {

    // Remove the newly uploaded image if the database insert fails.
    if ($uploaded_image_url !== null) {
      delete_menu_item_image($uploaded_image_url);
    }

    error_log('STAY MEDIA menu item creation error: ' . $e->getMessage());

    send_json([
      'success' => false,
      'message' => 'Unable to create menu item.'
    ], 500);
  }
}


/*
|--------------------------------------------------------------------------
| PATCH - Update Menu Item
|--------------------------------------------------------------------------
*/

if ($method === 'PATCH') {

  try {

    // Get the menu item ID from the URL.
    $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);

    if (!$id || $id < 1) {
      send_json([
        'success' => false,
        'message' => 'A valid menu item ID is required.'
      ], 400);
    }

    // Check whether the menu item exists.
    $stmt = db()->prepare("
            SELECT *
            FROM menu_items
            WHERE id = ?
            AND business_unit_id = ?
            LIMIT 1
        ");

    $stmt->execute([$id, $business_unit_id]);
    $existing_item = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$existing_item) {
      send_json([
        'success' => false,
        'message' => 'Menu item not found.'
      ], 404);
    }

    // Get submitted JSON data.
    $data = get_request_body();

    if (empty($data)) {
      send_json([
        'success' => false,
        'message' => 'Provide at least one field to update.'
      ], 400);
    }

    $updates = [];
    $values = [];

    /*
    |--------------------------------------------------------------------------
    | Name
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('name', $data)) {

      $name = trim((string) $data['name']);

      if ($name === '' || strlen($name) > 150) {
        send_json([
          'success' => false,
          'message' => 'Name is required and must not exceed 150 characters.'
        ], 422);
      }

      $updates[] = "name = ?";
      $values[] = $name;
    }

    /*
    |--------------------------------------------------------------------------
    | Description
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('description', $data)) {

      $description = $data['description'];

      if ($description !== null && !is_string($description)) {
        send_json([
          'success' => false,
          'message' => 'Description must be a string or null.'
        ], 422);
      }

      $updates[] = "description = ?";
      $values[] = $description;
    }

    /*
    |--------------------------------------------------------------------------
    | Price
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('price', $data)) {

      $price = $data['price'];

      if (
        !is_numeric($price) ||
        !is_finite((float) $price) ||
        (float) $price < 0 ||
        (float) $price > 9999999999.99
      ) {
        send_json([
          'success' => false,
          'message' => 'Price must be a valid non-negative number.'
        ], 422);
      }

      $updates[] = "price = ?";
      $values[] = $price;
    }

    /*
    |--------------------------------------------------------------------------
    | Category
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('category_id', $data)) {

      $category_id = $data['category_id'];

      if ($category_id === null || $category_id === '') {

        $category_id = null;

      } else {

        $category_id = filter_var(
          $category_id,
          FILTER_VALIDATE_INT
        );

        if (!$category_id || $category_id < 1) {
          send_json([
            'success' => false,
            'message' => 'Invalid category ID.'
          ], 422);
        }

        $stmt = db()->prepare("
    SELECT id, status
    FROM menu_categories
    WHERE id = ?
    AND business_unit_id = ?
    LIMIT 1
");

        $stmt->execute([
          $category_id,
          $business_unit_id
        ]);

        $category_check = $stmt->fetch(PDO::FETCH_ASSOC);

        error_log(
          'STAY MEDIA CATEGORY DEBUG: ' .
          json_encode([
            'submitted_category_id' => $category_id,
            'business_unit_id' => $business_unit_id,
            'matched_category' => $category_check
          ])
        );

        if (!$category_check) {
          send_json([
            'success' => false,
            'message' => 'Selected category does not exist.'
          ], 422);
        }

        if (
          $category_check['status'] !== 'active' &&
          (int) $category_id !== (int) $existing_item['category_id']
        ) {
          send_json([
            'success' => false,
            'message' => 'You cannot assign an inactive category to a menu item.'
          ], 422);
        }
      }

      $updates[] = "category_id = ?";
      $values[] = $category_id;
    }

    /*
    |--------------------------------------------------------------------------
    | Image URL
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('image_url', $data)) {

      $image_url = $data['image_url'];

      if ($image_url !== null && $image_url !== '') {

        if (
          !is_string($image_url) ||
          strlen($image_url) > 500 ||
          !filter_var($image_url, FILTER_VALIDATE_URL) ||
          !in_array(
            strtolower(parse_url($image_url, PHP_URL_SCHEME) ?? ''),
            ['http', 'https'],
            true
          )
        ) {
          send_json([
            'success' => false,
            'message' => 'Image URL must be a valid HTTP or HTTPS URL.'
          ], 422);
        }

      } else {
        $image_url = null;
      }

      $updates[] = "image_url = ?";
      $values[] = $image_url;
    }

    /*
    |--------------------------------------------------------------------------
    | Status
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('status', $data)) {

      $status = $data['status'];

      if (!in_array($status, ['active', 'inactive'], true)) {
        send_json([
          'success' => false,
          'message' => 'Status must be active or inactive.'
        ], 422);
      }

      $updates[] = "status = ?";
      $values[] = $status;
    }

    /*
    |--------------------------------------------------------------------------
    | Featured
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('is_featured', $data)) {

      $is_featured = filter_var(
        $data['is_featured'],
        FILTER_VALIDATE_BOOLEAN,
        FILTER_NULL_ON_FAILURE
      );

      if ($is_featured === null) {
        send_json([
          'success' => false,
          'message' => 'is_featured must be true or false.'
        ], 422);
      }

      $updates[] = "is_featured = ?";
      $values[] = $is_featured ? 1 : 0;
    }

    /*
    |--------------------------------------------------------------------------
    | Sort Order
    |--------------------------------------------------------------------------
    */

    if (array_key_exists('sort_order', $data)) {

      $sort_order = filter_var(
        $data['sort_order'],
        FILTER_VALIDATE_INT
      );

      if ($sort_order === false || $sort_order < 0) {
        send_json([
          'success' => false,
          'message' => 'Sort order must be a non-negative integer.'
        ], 422);
      }

      $updates[] = "sort_order = ?";
      $values[] = $sort_order;
    }

    // Ensure at least one supported field was submitted.
    if (empty($updates)) {
      send_json([
        'success' => false,
        'message' => 'No valid fields were provided for update.'
      ], 400);
    }

    // Add the WHERE values.
    $values[] = $id;
    $values[] = $business_unit_id;

    // Build and execute the update query.
    $sql = "
            UPDATE menu_items
            SET " . implode(', ', $updates) . "
            WHERE id = ?
            AND business_unit_id = ?
        ";

    $stmt = db()->prepare($sql);
    $stmt->execute($values);

    send_json([
      'success' => true,
      'message' => 'Menu item updated successfully.',
      'data' => [
        'id' => $id
      ]
    ]);

  } catch (PDOException $e) {

    error_log('STAY MEDIA menu item update error: ' . $e->getMessage());

    send_json([
      'success' => false,
      'message' => 'Unable to update menu item.'
    ], 500);
  }
}



/*
|--------------------------------------------------------------------------
| DELETE - Deactivate Menu Item
|--------------------------------------------------------------------------
*/

if ($method === 'DELETE') {

  try {

    // Validate menu item ID.
    $id = filter_var(
      $_GET['id'] ?? null,
      FILTER_VALIDATE_INT
    );

    if (!$id || $id < 1) {
      send_json([
        'success' => false,
        'message' => 'A valid menu item ID is required.'
      ], 422);
    }

    // Check whether the menu item exists.
    $stmt = db()->prepare("
            SELECT id, status
            FROM menu_items
            WHERE id = ?
            AND business_unit_id = ?
            LIMIT 1
        ");

    $stmt->execute([
      $id,
      $business_unit_id
    ]);

    $item = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$item) {
      send_json([
        'success' => false,
        'message' => 'Menu item not found.'
      ], 404);
    }

    // Avoid unnecessary database updates.
    if ($item['status'] === 'inactive') {
      send_json([
        'success' => true,
        'message' => 'Menu item is already inactive.',
        'data' => [
          'id' => (int) $id,
          'status' => 'inactive'
        ]
      ]);
    }

    // Soft-delete: change status instead of deleting the record.
    $stmt = db()->prepare("
            UPDATE menu_items
            SET status = 'inactive'
            WHERE id = ?
            AND business_unit_id = ?
        ");

    $stmt->execute([
      $id,
      $business_unit_id
    ]);

    send_json([
      'success' => true,
      'message' => 'Menu item deactivated successfully.',
      'data' => [
        'id' => (int) $id,
        'status' => 'inactive'
      ]
    ]);

  } catch (Throwable $e) {

    error_log('STAY MEDIA menu item deletion error: ' . $e->getMessage());

    send_json([
      'success' => false,
      'message' => 'Unable to deactivate menu item.'
    ], 500);
  }
}



