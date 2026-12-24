<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| ADMIN ROUTES - every handler starts with require_admin()
|--------------------------------------------------------------------------
| Only a logged-in user whose role is "admin" gets past. Hiding screens in the browser is NOT security;
| this check on the server is. Never add an admin route without it.
*/

function admin_routes(): array
{
  return [
    ['GET',    '#^admin/overview$#',                               'admin_overview',        []],
    ['GET',    '#^admin/bookings$#',                               'admin_bookings',        []],
    ['POST',   '#^admin/bookings$#',                               'admin_create_booking',  []],
    ['GET',    '#^admin/bookings/([A-Za-z0-9-]+)$#',               'admin_booking',         ['ref']],
    ['PUT',    '#^admin/bookings/([A-Za-z0-9-]+)$#',               'admin_update_booking',  ['ref']],
    ['DELETE', '#^admin/bookings/([A-Za-z0-9-]+)$#',               'admin_delete_booking',  ['ref']],
    ['POST',   '#^admin/bookings/([A-Za-z0-9-]+)/payments$#',      'admin_record_payment',  ['ref']],
    ['POST',   '#^admin/bookings/([A-Za-z0-9-]+)/refund$#',        'admin_refund',          ['ref']],
    ['GET',    '#^admin/payments$#',                               'admin_payments',        []],
    ['GET',    '#^admin/customers$#',                              'admin_customers',       []],
    ['POST',   '#^admin/customers$#',                              'admin_create_customer', []],
    ['GET',    '#^admin/customers/(\d+)$#',                        'admin_customer',        ['id']],
    ['PUT',    '#^admin/customers/(\d+)$#',                        'admin_update_customer', ['id']],
    ['DELETE', '#^admin/customers/(\d+)$#',                        'admin_delete_customer', ['id']],
    ['GET',    '#^admin/content/([A-Za-z]+)$#',                    'admin_content_list',    ['name']],
    ['POST',   '#^admin/content/([A-Za-z]+)$#',                    'admin_content_create',  ['name']],
    ['GET',    '#^admin/content/([A-Za-z]+)/([^/]+)$#',            'admin_content_get',     ['name', 'id']],
    ['PUT',    '#^admin/content/([A-Za-z]+)/([^/]+)$#',            'admin_content_update',  ['name', 'id']],
    ['DELETE', '#^admin/content/([A-Za-z]+)/([^/]+)$#',            'admin_content_delete',  ['name', 'id']],
    ['POST',   '#^admin/uploads$#',                                'admin_upload',          []],
    ['GET',    '#^admin/reports/([A-Za-z]+)$#',                    'admin_report',          ['type']],
  ];
}

/* ---------- small helpers ---------- */

function customer_to_api(array $row): array
{
  return [
    'id' => (int) $row['id'],
    'name' => trim($row['first_name'] . ' ' . $row['last_name']),
    'email' => $row['email'],
    'phone' => $row['phone'] ?? '',
    'active' => $row['status'] === 'active',
    'createdAt' => iso_time($row['created_at']),
  ];
}

function payment_to_api(array $row): array
{
  return [
    'id' => (int) $row['id'],
    'reference' => $row['reference'],
    'bookingRef' => $row['booking_ref'],
    'unit' => $row['unit'],
    'customerName' => $row['customer_name'],
    'customerEmail' => $row['customer_email'],
    'amount' => (int) $row['amount'],
    'status' => $row['status'],
    'method' => $row['method'],
    'createdAt' => iso_time($row['created_at']),
  ];
}

function admin_booking_or_404(PDO $pdo, string $reference): array
{
  $row = booking_find($pdo, $reference);

  if (!$row) {
    fail_json('Booking not found.', 404);
  }

  return $row;
}

function split_name_server(string $name): array
{
  $parts = preg_split('/\s+/', trim($name), 2);

  return [$parts[0] ?? '', $parts[1] ?? ''];
}

function sum_rows(array $rows, callable $pick): int
{
  return (int) array_sum(array_map($pick, $rows));
}

/* ---------- overview ---------- */

function admin_overview(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $bookings = $pdo->query('SELECT * FROM bookings ORDER BY created_at DESC, id DESC')->fetchAll();
  $payments = $pdo->query(
    "SELECT p.amount, p.created_at, b.unit FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.status = 'success'"
  )->fetchAll();
  $customers = (int) $pdo->query("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'")->fetch()['n'];

  $today = today_string();
  $month = substr($today, 0, 7);

  $daily = [];
  for ($i = 13; $i >= 0; $i--) {
    $date = add_days($today, -$i);
    $daily[] = [
      'date' => $date,
      'bookings' => count(array_filter($bookings, fn($b) => str_starts_with($b['created_at'], $date))),
      'revenue' => sum_rows(array_filter($payments, fn($x) => str_starts_with($x['created_at'], $date)), fn($x) => $x['amount']),
    ];
  }

  ok_json([
    'totals' => [
      'bookings' => count($bookings),
      'pending' => count(array_filter($bookings, fn($b) => $b['status'] === 'pending')),
      'revenue' => sum_rows($payments, fn($x) => $x['amount']),
      'revenueThisMonth' => sum_rows(array_filter($payments, fn($x) => str_starts_with($x['created_at'], $month)), fn($x) => $x['amount']),
      'customers' => $customers,
      'outstanding' => sum_rows(array_filter($bookings, fn($b) => $b['status'] !== 'cancelled'), fn($b) => $b['total'] - $b['amount_paid']),
      'todayArrivals' => count(array_filter($bookings, fn($b) => $b['start_date'] === $today && $b['status'] !== 'cancelled')),
    ],
    'byUnit' => array_map(fn($unit) => [
      'unit' => $unit,
      'bookings' => count(array_filter($bookings, fn($b) => $b['unit'] === $unit)),
      'revenue' => sum_rows(array_filter($payments, fn($x) => $x['unit'] === $unit), fn($x) => $x['amount']),
    ], ['restaurant', 'hotel', 'club']),
    'byStatus' => array_map(fn($status) => [
      'status' => $status,
      'count' => count(array_filter($bookings, fn($b) => $b['status'] === $status)),
    ], ['pending', 'confirmed', 'completed', 'cancelled']),
    'daily' => $daily,
    'recent' => array_map('booking_to_api', array_slice($bookings, 0, 6)),
  ]);
}

/* ---------- bookings ---------- */

/** Builds "WHERE ..." for the bookings list from the filters the dashboard sends. */
function booking_filter_sql(array $f): array
{
  $where = [];
  $args = [];

  foreach (['unit' => 'unit', 'status' => 'status', 'payment' => 'payment_status'] as $key => $column) {
    if (!empty($f[$key]) && $f[$key] !== 'all') {
      $where[] = "$column = ?";
      $args[] = (string) $f[$key];
    }
  }
  if (!empty($f['roomId'])) {
    $where[] = 'room_id = ?';
    $args[] = (string) $f['roomId'];
  }
  if (!empty($f['eventId'])) {
    $where[] = 'event_id = ?';
    $args[] = (string) $f['eventId'];
  }
  if (!empty($f['from']) && valid_date($f['from'])) {
    $where[] = 'created_at::date >= ?::date';
    $args[] = $f['from'];
  }
  if (!empty($f['to']) && valid_date($f['to'])) {
    $where[] = 'created_at::date <= ?::date';
    $args[] = $f['to'];
  }
  $q = trim((string) ($f['q'] ?? ''));
  if ($q !== '') {
    $where[] = '(reference ILIKE ? OR title ILIKE ? OR customer_name ILIKE ? OR customer_email ILIKE ? OR customer_phone ILIKE ?)';
    array_push($args, ...array_fill(0, 5, '%' . $q . '%'));
  }

  return [$where ? 'WHERE ' . implode(' AND ', $where) : '', $args];
}

function admin_bookings(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  [$where, $args] = booking_filter_sql($_GET);
  $stmt = $pdo->prepare("SELECT * FROM bookings $where ORDER BY created_at DESC, id DESC LIMIT 1000");
  $stmt->execute($args);

  ok_json(['bookings' => array_map('booking_to_api', $stmt->fetchAll())]);
}

function admin_booking(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $row = admin_booking_or_404($pdo, $p['ref']);

  $stmt = $pdo->prepare(
    'SELECT p.*, b.reference AS booking_ref, b.unit, b.customer_name, b.customer_email
     FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.booking_id = ? ORDER BY p.created_at DESC'
  );
  $stmt->execute([(int) $row['id']]);

  ok_json(['booking' => booking_to_api($row), 'payments' => array_map('payment_to_api', $stmt->fetchAll())]);
}

function send_status_email(array $row, string $status): void
{
  try {
    $name = htmlspecialchars($row['customer_name'], ENT_QUOTES, 'UTF-8');
    $title = htmlspecialchars((string) $row['title'], ENT_QUOTES, 'UTF-8');
    $word = $status === 'confirmed' ? 'confirmed' : ($status === 'cancelled' ? 'cancelled' : $status);

    send_email(
      $row['customer_email'],
      "Your booking {$row['reference']} is {$word}",
      "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:30px\">
        <h2>Hello {$name},</h2>
        <p>Your booking <strong>{$row['reference']}</strong> ({$title}, {$row['start_date']}) is now <strong>{$word}</strong>.</p>
        <p>Regards,<br>STAY MEDIA</p></div>"
    );
  } catch (Throwable $e) {
    error_log('STAY MEDIA status email failed: ' . $e->getMessage());
  }
}

function admin_update_booking(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $row = admin_booking_or_404($pdo, $p['ref']);
  $in = json_body();

  $statuses = ['pending', 'confirmed', 'cancelled', 'completed'];
  $payment_statuses = ['unpaid', 'deposit_paid', 'paid', 'not_required', 'refund_pending', 'refunded'];

  $status = $in['status'] ?? $row['status'];
  $payment_status = $in['paymentStatus'] ?? $row['payment_status'];
  $note = array_key_exists('adminNote', $in) ? trim((string) $in['adminNote']) : $row['admin_note'];

  if (!in_array($status, $statuses, true) || !in_array($payment_status, $payment_statuses, true)) {
    fail_json('Unknown status.', 422);
  }

  $stmt = $pdo->prepare('UPDATE bookings SET status = ?, payment_status = ?, admin_note = ? WHERE id = ?');
  $stmt->execute([$status, $payment_status, $note !== '' ? $note : null, (int) $row['id']]);

  if ($status !== $row['status']) {
    if ($row['user_id']) {
      notify_user($pdo, (int) $row['user_id'], 'booking', 'Booking ' . $status,
        "Your booking {$row['reference']} is now {$status}.", "/account/bookings/{$row['reference']}");
    }
    if (in_array($status, ['confirmed', 'cancelled'], true)) {
      send_status_email($row, $status);
    }
  }

  ok_json(['booking' => booking_to_api(booking_find($pdo, $row['reference']))]);
}

/** Cash / bank transfer taken at the desk. */
function admin_record_payment(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $row = admin_booking_or_404($pdo, $p['ref']);
  $in = json_body();

  $amount = (int) ($in['amount'] ?? 0);
  $method = in_array($in['method'] ?? 'cash', ['cash', 'transfer', 'pos', 'card', 'bank transfer'], true) ? $in['method'] : 'cash';
  $balance = (int) $row['total'] - (int) $row['amount_paid'];

  if ($amount <= 0) {
    fail_json('Enter an amount above zero.', 422, ['amount' => 'Enter an amount above zero.']);
  }
  if ($amount > $balance) {
    fail_json('That is more than the balance.', 422, ['amount' => 'More than the balance due.']);
  }

  try {
    db_begin_transaction($pdo);

    $paid = (int) $row['amount_paid'] + $amount;
    $pdo->prepare('UPDATE bookings SET amount_paid = ?, payment_status = ?, status = ? WHERE id = ?')->execute([
      $paid, $paid >= (int) $row['total'] ? 'paid' : 'deposit_paid', $row['status'] === 'pending' ? 'confirmed' : $row['status'], (int) $row['id'],
    ]);

    $number = (int) $pdo->query("SELECT nextval('booking_number_seq') AS n")->fetch()['n'];
    $pdo->prepare("INSERT INTO payments (reference, booking_id, amount, status, method) VALUES (?, ?, ?, 'success', ?)")
      ->execute(['PAY-' . $number, (int) $row['id'], $amount, $method]);

    if ($row['user_id']) {
      notify_user($pdo, (int) $row['user_id'], 'payment', 'Payment received',
        'We recorded a payment of N' . number_format($amount) . " for {$row['reference']}.", "/account/bookings/{$row['reference']}");
    }

    db_commit($pdo);
  } catch (Throwable $e) {
    db_rollback($pdo);
    error_log('STAY MEDIA record payment error: ' . $e->getMessage());
    fail_json('Could not record the payment.', 500);
  }

  ok_json(['booking' => booking_to_api(booking_find($pdo, $row['reference']))]);
}

function admin_refund(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $row = admin_booking_or_404($pdo, $p['ref']);

  $pdo->prepare("UPDATE bookings SET payment_status = 'refunded' WHERE id = ?")->execute([(int) $row['id']]);
  $pdo->prepare("UPDATE payments SET status = 'refunded' WHERE booking_id = ? AND status = 'success'")->execute([(int) $row['id']]);

  ok_json(['booking' => booking_to_api(booking_find($pdo, $row['reference']))]);
}

function admin_delete_booking(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $row = admin_booking_or_404($pdo, $p['ref']);

  if ((int) $row['amount_paid'] > 0 && $row['payment_status'] !== 'refunded') {
    fail_json('This booking has payments on it. Cancel it and refund instead of deleting.', 409);
  }

  $pdo->prepare('DELETE FROM bookings WHERE id = ?')->execute([(int) $row['id']]);

  ok_json();
}

/** Walk-in / phone booking created by staff for a customer. */
function admin_create_booking(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $in = json_body();

  $errors = [];
  $unit = $in['unit'] ?? '';

  if (!isset(BOOKING_PREFIX[$unit])) {
    $errors['unit'] = 'Choose a business.';
  }

  $customer = null;
  if (isset($in['customerId']) && $in['customerId'] !== '') {
    $customer = user_find_by_id($pdo, (int) $in['customerId']);
    if (!$customer) {
      fail_json('Customer not found.', 404);
    }
  } else {
    $email = strtolower(trim((string) ($in['email'] ?? '')));
    if (trim((string) ($in['name'] ?? '')) === '') {
      $errors['name'] = "Enter the customer's name.";
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
      $errors['email'] = 'Enter a valid email.';
    } elseif (user_exists_by_email($pdo, $email)) {
      $errors['email'] = 'A customer with this email exists. Choose them from the list.';
    }
    if (trim((string) ($in['phone'] ?? '')) === '') {
      $errors['phone'] = 'Enter a phone number.';
    }
  }

  if ($errors) {
    fail_json('Please fix the highlighted fields.', 422, $errors);
  }

  if (!$customer) {
    $customer = admin_make_customer($pdo, (string) $in['name'], strtolower(trim($in['email'])), trim($in['phone']));
  }

  $booking_in = array_merge($in, [
    'businessUnit' => $unit,
    'name' => trim($customer['first_name'] . ' ' . $customer['last_name']),
    'email' => $customer['email'],
    'phone' => $customer['phone'] ?? '',
    'category' => $in['seating'] ?? null,
    '_staff' => true, // staff take payment at the desk; do not open a Paystack page
  ]);

  $received = max(0, (int) ($in['amountReceived'] ?? 0));
  $result = create_booking($pdo, $booking_in, $customer);
  $row = booking_find($pdo, $result['reference']);

  if ($received > (int) $row['total']) {
    $pdo->prepare('DELETE FROM bookings WHERE id = ?')->execute([(int) $row['id']]);
    fail_json("Amount received can't be more than the total.", 422, ['amountReceived' => 'More than the total.']);
  }

  $status = in_array($in['status'] ?? 'confirmed', ['pending', 'confirmed'], true) ? ($in['status'] ?? 'confirmed') : 'confirmed';
  $payment_status = (int) $row['total'] === 0 ? 'not_required' : ($received >= (int) $row['total'] ? 'paid' : ($received > 0 ? 'deposit_paid' : 'unpaid'));

  $pdo->prepare('UPDATE bookings SET status = ?, payment_status = ?, amount_paid = ?, admin_note = ? WHERE id = ?')
    ->execute([$status, $payment_status, $received, 'Created by staff', (int) $row['id']]);

  if ($received > 0) {
    $number = (int) $pdo->query("SELECT nextval('booking_number_seq') AS n")->fetch()['n'];
    $method = in_array($in['method'] ?? 'cash', ['cash', 'transfer', 'pos', 'card', 'bank transfer'], true) ? $in['method'] : 'cash';
    $pdo->prepare("INSERT INTO payments (reference, booking_id, amount, status, method) VALUES (?, ?, ?, 'success', ?)")
      ->execute(['PAY-' . $number, (int) $row['id'], $received, $method]);
  }

  ok_json(['booking' => booking_to_api(booking_find($pdo, $row['reference']))], 'Booking created.', 201);
}

/* ---------- payments ---------- */

function admin_payments(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $where = [];
  $args = [];

  if (!empty($_GET['status']) && $_GET['status'] !== 'all') {
    $where[] = 'p.status = ?';
    $args[] = (string) $_GET['status'];
  }
  if (!empty($_GET['unit']) && $_GET['unit'] !== 'all') {
    $where[] = 'b.unit = ?';
    $args[] = (string) $_GET['unit'];
  }
  if (!empty($_GET['from']) && valid_date($_GET['from'])) {
    $where[] = 'p.created_at::date >= ?::date';
    $args[] = $_GET['from'];
  }
  if (!empty($_GET['to']) && valid_date($_GET['to'])) {
    $where[] = 'p.created_at::date <= ?::date';
    $args[] = $_GET['to'];
  }
  $q = trim((string) ($_GET['q'] ?? ''));
  if ($q !== '') {
    $where[] = '(p.reference ILIKE ? OR b.reference ILIKE ? OR b.customer_name ILIKE ? OR b.customer_email ILIKE ?)';
    array_push($args, ...array_fill(0, 4, '%' . $q . '%'));
  }

  $stmt = $pdo->prepare(
    'SELECT p.*, b.reference AS booking_ref, b.unit, b.customer_name, b.customer_email
     FROM payments p JOIN bookings b ON b.id = p.booking_id ' . ($where ? 'WHERE ' . implode(' AND ', $where) : '') .
    ' ORDER BY p.created_at DESC, p.id DESC LIMIT 1000'
  );
  $stmt->execute($args);

  ok_json(['payments' => array_map('payment_to_api', $stmt->fetchAll())]);
}

/* ---------- customers ---------- */

/**
 * A customer made by staff gets a real account with a random password the customer does not know.
 * They can choose their own with "Forgot password".
 */
function admin_make_customer(PDO $pdo, string $name, string $email, string $phone): array
{
  [$first, $last] = split_name_server($name);

  $stmt = $pdo->prepare(
    "INSERT INTO users (first_name, last_name, email, phone, password, role, email_verified_at)
     VALUES (?, ?, ?, ?, ?, 'customer', CURRENT_TIMESTAMP)"
  );
  $stmt->execute([$first, $last !== '' ? $last : '-', $email, $phone !== '' ? $phone : null, password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT)]);

  return user_find_by_id($pdo, (int) $pdo->lastInsertId());
}

function admin_customers(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $q = trim((string) ($_GET['q'] ?? ''));
  $args = [];
  $where = "WHERE u.role = 'customer'";

  if ($q !== '') {
    $where .= " AND (u.first_name || ' ' || u.last_name ILIKE ? OR u.email ILIKE ? OR COALESCE(u.phone, '') ILIKE ?)";
    $args = array_fill(0, 3, '%' . $q . '%');
  }

  $stmt = $pdo->prepare(
    "SELECT u.*, COUNT(b.id) AS booking_count, COALESCE(SUM(b.amount_paid), 0) AS total_spent
     FROM users u LEFT JOIN bookings b ON b.user_id = u.id $where GROUP BY u.id ORDER BY u.created_at DESC"
  );
  $stmt->execute($args);

  ok_json(['customers' => array_map(
    fn($r) => customer_to_api($r) + ['bookingCount' => (int) $r['booking_count'], 'totalSpent' => (int) $r['total_spent']],
    $stmt->fetchAll()
  )]);
}

function admin_customer(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $user = user_find_by_id($pdo, (int) $p['id']);
  if (!$user || $user['role'] !== 'customer') {
    fail_json('Customer not found.', 404);
  }

  $stmt = $pdo->prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC');
  $stmt->execute([(int) $user['id']]);

  ok_json(['customer' => customer_to_api($user), 'bookings' => array_map('booking_to_api', $stmt->fetchAll())]);
}

function admin_create_customer(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $in = json_body();

  $errors = [];
  $name = trim((string) ($in['name'] ?? ''));
  $email = strtolower(trim((string) ($in['email'] ?? '')));
  $phone = trim((string) ($in['phone'] ?? ''));

  if ($name === '') {
    $errors['name'] = 'Enter a name.';
  }
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Enter a valid email.';
  } elseif (user_exists_by_email($pdo, $email)) {
    $errors['email'] = 'A customer with this email already exists.';
  }
  if ($phone === '') {
    $errors['phone'] = 'Enter a phone number.';
  }
  if ($errors) {
    fail_json('Please fix the highlighted fields.', 422, $errors);
  }

  ok_json(['customer' => customer_to_api(admin_make_customer($pdo, $name, $email, $phone))], 'Customer created.', 201);
}

function admin_update_customer(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $user = user_find_by_id($pdo, (int) $p['id']);
  if (!$user || $user['role'] !== 'customer') {
    fail_json('Customer not found.', 404);
  }

  $in = json_body();
  $first = $user['first_name'];
  $last = $user['last_name'];

  if (isset($in['name']) && trim((string) $in['name']) !== '') {
    [$first, $last] = split_name_server((string) $in['name']);
    $last = $last !== '' ? $last : '-';
  }

  $phone = array_key_exists('phone', $in) ? (trim((string) $in['phone']) ?: null) : $user['phone'];
  $status = array_key_exists('active', $in) ? ($in['active'] ? 'active' : 'inactive') : $user['status'];

  // Deactivating logs the customer out everywhere (session_version no longer matches).
  $pdo->prepare('UPDATE users SET first_name = ?, last_name = ?, phone = ?, status = ?, session_version = session_version + ? WHERE id = ?')
    ->execute([$first, $last, $phone, $status, $status !== $user['status'] ? 1 : 0, (int) $user['id']]);

  ok_json();
}

function admin_delete_customer(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $user = user_find_by_id($pdo, (int) $p['id']);
  if (!$user || $user['role'] !== 'customer') {
    fail_json('Customer not found.', 404);
  }

  $stmt = $pdo->prepare('SELECT COUNT(*) AS n FROM bookings WHERE user_id = ?');
  $stmt->execute([(int) $user['id']]);

  if ((int) $stmt->fetch()['n'] > 0) {
    fail_json("This customer has bookings, so the record can't be deleted. Deactivate the account instead.", 409);
  }

  $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([(int) $user['id']]);

  ok_json();
}

/* ---------- editable website content ---------- */

function admin_collection(string $name): string
{
  if (!in_array($name, ADMIN_COLLECTIONS, true)) {
    fail_json('Unknown section.', 404);
  }

  return $name;
}

function admin_content_list(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  ok_json(['items' => content_all($pdo, admin_collection($p['name']))]);
}

function admin_content_get(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $item = content_find($pdo, admin_collection($p['name']), $p['id']);

  if (!$item) {
    fail_json('Not found.', 404);
  }

  ok_json(['item' => $item]);
}

function admin_content_record(): array
{
  $record = json_body();

  if (!$record || strlen(json_encode($record)) > 1000000) {
    fail_json('Send the record as a JSON object (up to 1 MB).', 422);
  }

  return $record;
}

function admin_content_create(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $name = admin_collection($p['name']);
  $record = admin_content_record();

  if (isset($record['id']) && content_find($pdo, $name, (string) $record['id'])) {
    fail_json('A record with this id already exists.', 409);
  }

  ok_json(['item' => content_save($pdo, $name, $record)], 'Saved.', 201);
}

function admin_content_update(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $name = admin_collection($p['name']);
  $existing = content_find($pdo, $name, $p['id']);

  if (!$existing) {
    fail_json('Not found.', 404);
  }

  ok_json(['item' => content_save($pdo, $name, array_merge($existing, admin_content_record()), $p['id'])], 'Saved.');
}

function admin_content_delete(array $p): void
{
  $pdo = db();
  require_admin($pdo);
  $pdo->prepare('DELETE FROM content_items WHERE collection = ? AND item_key = ?')->execute([admin_collection($p['name']), $p['id']]);

  ok_json();
}

/* ---------- image upload (Cloudinary) ---------- */

function admin_upload(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  if (CLOUDINARY_CLOUD_NAME === '' || CLOUDINARY_API_KEY === '' || CLOUDINARY_API_SECRET === '') {
    fail_json('Image upload is not set up yet. Add the Cloudinary settings on the server.', 501);
  }

  $file = $_FILES['file'] ?? null;

  if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
    fail_json('Choose a picture to upload.', 422);
  }
  if ($file['size'] < 1 || $file['size'] > 5 * 1024 * 1024) {
    fail_json('The picture must be smaller than 5 MB.', 422);
  }

  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
  if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true) || getimagesize($file['tmp_name']) === false) {
    fail_json('Only JPEG, PNG and WebP pictures are allowed.', 422);
  }

  $timestamp = time();
  $folder = 'stay-media';
  $signature = sha1("folder={$folder}&timestamp={$timestamp}" . CLOUDINARY_API_SECRET);

  $curl = curl_init('https://api.cloudinary.com/v1_1/' . rawurlencode(CLOUDINARY_CLOUD_NAME) . '/image/upload');
  curl_setopt_array($curl, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_POSTFIELDS => [
      'file' => new CURLFile($file['tmp_name'], $mime, 'upload'),
      'api_key' => CLOUDINARY_API_KEY,
      'timestamp' => $timestamp,
      'folder' => $folder,
      'signature' => $signature,
    ],
  ]);
  $response = curl_exec($curl);
  $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
  curl_close($curl);

  $data = is_string($response) ? json_decode($response, true) : null;

  if ($status !== 200 || empty($data['secure_url'])) {
    error_log('STAY MEDIA Cloudinary upload failed: ' . substr((string) $response, 0, 300));
    fail_json('The picture could not be uploaded. Please try again.', 502);
  }

  ok_json(['url' => $data['secure_url']], 'Uploaded.', 201);
}

/* ---------- reports ---------- */

function admin_report(array $p): void
{
  $pdo = db();
  require_admin($pdo);

  $f = ['from' => $_GET['from'] ?? '', 'to' => $_GET['to'] ?? ''];
  [$where, $args] = booking_filter_sql($f);

  $stmt = $pdo->prepare("SELECT * FROM bookings $where ORDER BY created_at DESC");
  $stmt->execute($args);
  $bookings = array_map('booking_to_api', $stmt->fetchAll());

  $pay_where = [];
  $pay_args = [];
  if (valid_date($f['from'])) {
    $pay_where[] = 'p.created_at::date >= ?::date';
    $pay_args[] = $f['from'];
  }
  if (valid_date($f['to'])) {
    $pay_where[] = 'p.created_at::date <= ?::date';
    $pay_args[] = $f['to'];
  }
  $stmt = $pdo->prepare(
    'SELECT p.*, b.reference AS booking_ref, b.unit, b.customer_name, b.customer_email FROM payments p JOIN bookings b ON b.id = p.booking_id '
    . ($pay_where ? 'WHERE ' . implode(' AND ', $pay_where) : '') . ' ORDER BY p.created_at DESC'
  );
  $stmt->execute($pay_args);
  $payments = array_map('payment_to_api', $stmt->fetchAll());
  $ok = array_values(array_filter($payments, fn($x) => $x['status'] === 'success'));

  $type = $p['type'];

  if ($type === 'bookings') {
    ok_json([
      'summary' => [
        ['Bookings', count($bookings)],
        ['Confirmed', count(array_filter($bookings, fn($b) => $b['status'] === 'confirmed'))],
        ['Cancelled', count(array_filter($bookings, fn($b) => $b['status'] === 'cancelled'))],
        ['Guests', sum_rows($bookings, fn($b) => $b['guests'])],
      ],
      'columns' => ['Reference', 'Business', 'Booking', 'Customer', 'Date', 'Guests', 'Status', 'Total'],
      'rows' => array_map(fn($b) => [$b['reference'], $b['unit'], $b['title'], $b['customer']['name'], $b['startDate'], $b['guests'], $b['status'], $b['total']], $bookings),
    ]);
  }

  if ($type === 'payments') {
    ok_json([
      'summary' => [['Successful', count($ok)], ['Failed', count($payments) - count($ok)], ['Money received', sum_rows($ok, fn($x) => $x['amount'])]],
      'columns' => ['Payment ref', 'Booking', 'Customer', 'Business', 'Method', 'Status', 'Amount', 'Date'],
      'rows' => array_map(fn($x) => [$x['reference'], $x['bookingRef'], $x['customerName'], $x['unit'], $x['method'], $x['status'], $x['amount'], substr($x['createdAt'], 0, 10)], $payments),
    ]);
  }

  if ($type === 'customers') {
    $stmt = $pdo->query(
      "SELECT u.*, COUNT(b.id) AS booking_count, COALESCE(SUM(b.amount_paid), 0) AS total_spent
       FROM users u LEFT JOIN bookings b ON b.user_id = u.id WHERE u.role = 'customer' GROUP BY u.id ORDER BY u.created_at DESC"
    );
    $rows = $stmt->fetchAll();
    ok_json([
      'summary' => [['Customers', count($rows)], ['Active', count(array_filter($rows, fn($r) => $r['status'] === 'active'))]],
      'columns' => ['Name', 'Email', 'Phone', 'Joined', 'Bookings', 'Total paid', 'Active'],
      'rows' => array_map(fn($r) => [trim($r['first_name'] . ' ' . $r['last_name']), $r['email'], $r['phone'] ?? '', substr($r['created_at'], 0, 10), (int) $r['booking_count'], (int) $r['total_spent'], $r['status'] === 'active' ? 'yes' : 'no'], $rows),
    ]);
  }

  // business activity: one row per business
  ok_json([
    'summary' => [['Bookings', count($bookings)], ['Revenue', sum_rows($ok, fn($x) => $x['amount'])]],
    'columns' => ['Business', 'Bookings', 'Cancelled', 'Guests', 'Booked value', 'Money received'],
    'rows' => array_map(function ($unit) use ($bookings, $ok) {
      $mine = array_filter($bookings, fn($b) => $b['unit'] === $unit);

      return [$unit, count($mine), count(array_filter($mine, fn($b) => $b['status'] === 'cancelled')), sum_rows($mine, fn($b) => $b['guests']),
        sum_rows($mine, fn($b) => $b['total']), sum_rows(array_filter($ok, fn($x) => $x['unit'] === $unit), fn($x) => $x['amount'])];
    }, ['restaurant', 'hotel', 'club']),
  ]);
}
