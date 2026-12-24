<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Public routes (no login needed unless said otherwise)
|--------------------------------------------------------------------------
*/

/* ---------- website content ---------- */

function route_content(array $p): void
{
  $name = $p['name'];

  if (!in_array($name, PUBLIC_COLLECTIONS, true)) {
    fail_json('Content not found.', 404);
  }

  ok_json(['items' => content_public(db(), $name)]);
}

function route_menu(array $p): void
{
  $pdo = db();
  $items = content_public($pdo, 'menuItems');
  $categories = content_all($pdo, 'menuCategories');

  usort($categories, fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));

  foreach ($categories as &$category) {
    $category['count'] = count(array_filter($items, fn($item) => ($item['category'] ?? null) === $category['id']));
  }
  unset($category);

  ok_json(['totalItems' => count($items), 'categories' => $categories, 'items' => $items]);
}

function route_menu_item(array $p): void
{
  $item = content_find(db(), 'menuItems', $p['id']);

  if (!$item || !content_is_public('menuItems', $item)) {
    fail_json('This dish could not be found.', 404);
  }

  ok_json($item);
}

/* ---------- hotel ---------- */

function route_rooms(array $p): void
{
  ok_json(['rooms' => content_public(db(), 'rooms')]);
}

function route_availability(array $p): void
{
  $pdo = db();
  $check_in = (string) ($_GET['checkIn'] ?? '');
  $check_out = (string) ($_GET['checkOut'] ?? '');
  $guests = (int) ($_GET['guests'] ?? 1);

  if (!valid_date($check_in)) {
    fail_json('Please choose a check-in date.', 422, ['checkIn' => 'Choose a date.']);
  }
  if (!valid_date($check_out) || $check_out <= $check_in) {
    fail_json('Check-out must be after check-in.', 422, ['checkOut' => 'Choose a later date.']);
  }

  $nights = nights_between($check_in, $check_out);
  $rooms = [];

  foreach (content_public($pdo, 'rooms') as $room) {
    $result = room_availability($pdo, $room, $check_in, $check_out, $guests);
    $available = $result['reason'] === null;

    $rooms[] = [
      'id' => $room['id'],
      'available' => $available,
      'reason' => $result['reason'],
      'roomsLeft' => $available ? $result['left'] : 0,
      'nights' => $nights,
      'totalPrice' => (int) $room['pricePerNight'] * $nights,
    ];
  }

  ok_json(['checkIn' => $check_in, 'checkOut' => $check_out, 'nights' => $nights, 'rooms' => $rooms]);
}

/* ---------- club ---------- */

function route_events(array $p): void
{
  $pdo = db();
  $today = today_string();

  $events = array_values(array_filter(
    content_public($pdo, 'events'),
    fn($event) => ($event['date'] ?? '') >= $today
  ));
  usort($events, fn($a, $b) => strcmp($a['date'], $b['date']));

  ok_json(['events' => $events, 'tables' => content_all($pdo, 'clubTables')]);
}

/* ---------- bookings ---------- */

function route_create_booking(array $p): void
{
  $pdo = db();
  $result = create_booking($pdo, json_body(), optional_customer($pdo));

  ok_json($result, 'Booking received.', 201);
}

function route_my_bookings(array $p): void
{
  $pdo = db();
  $user = require_customer_auth($pdo);

  $stmt = $pdo->prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC, id DESC');
  $stmt->execute([(int) $user['id']]);

  ok_json(['bookings' => array_map('booking_to_api', $stmt->fetchAll())]);
}

function route_booking_lookup(array $p): void
{
  $pdo = db();
  $row = booking_find($pdo, (string) ($_GET['reference'] ?? ''));
  $email = strtolower(trim((string) ($_GET['email'] ?? '')));

  // The same answer for "no such reference" and "wrong e-mail", so nobody can guess references.
  if (!$row || strtolower($row['customer_email']) !== $email) {
    fail_json('We could not find a booking with those details. Check the reference and the email you used.', 404);
  }

  ok_json(booking_to_api($row));
}

function route_booking(array $p): void
{
  $pdo = db();
  $user = require_customer_auth($pdo);
  $row = booking_find($pdo, $p['ref']);

  if (!$row || ((int) $row['user_id'] !== (int) $user['id'] && $user['role'] !== 'admin')) {
    fail_json('We could not find this booking.', 404);
  }

  ok_json(booking_to_api($row));
}

function route_cancel_booking(array $p): void
{
  $pdo = db();
  $body = json_body();
  $row = booking_find($pdo, $p['ref']);
  $user = optional_customer($pdo);

  $is_owner = $row && $user && (int) $row['user_id'] === (int) $user['id'];
  $is_guest_match = $row && strtolower($row['customer_email']) === strtolower(trim((string) ($body['email'] ?? '')));

  if (!$row || (!$is_owner && !$is_guest_match)) {
    fail_json('We could not find this booking.', 404);
  }
  if (in_array($row['status'], ['cancelled', 'completed'], true)) {
    fail_json('This booking can no longer be cancelled.', 409);
  }

  $hours = (int) site_setting($pdo, 'cancelHoursBefore', 48);

  if (booking_hours_until($row) < $hours) {
    fail_json("Online cancellation closes {$hours} hours before the booking. Please contact us.", 409);
  }

  $payment_status = (int) $row['amount_paid'] > 0 ? 'refund_pending' : $row['payment_status'];

  $stmt = $pdo->prepare('UPDATE bookings SET status = ?, payment_status = ? WHERE id = ?');
  $stmt->execute(['cancelled', $payment_status, (int) $row['id']]);

  if ($row['user_id']) {
    notify_user($pdo, (int) $row['user_id'], 'booking', 'Booking cancelled',
      "Your booking {$row['reference']} was cancelled.", "/account/bookings/{$row['reference']}");
  }

  ok_json(booking_to_api(booking_find($pdo, $row['reference'])), 'Booking cancelled.');
}

/* ---------- payments (waiting for the client to choose Paystack or Flutterwave) ---------- */

function route_payments_unavailable(array $p): void
{
  fail_json('Online payment is not available yet. Please contact us to pay.', 501);
}

/** The page the customer lands on after "paying" - shows the booking. Only its owner (or the visitor who just made it) may see it. */
function route_payment_verify(array $p): void
{
  $pdo = db();
  $reference = strtoupper(trim((string) ($_GET['reference'] ?? '')));

  // Paystack sends the customer back with ITS payment reference (PAY-...). Find the booking it belongs to.
  if (str_starts_with($reference, 'PAY-')) {
    $stmt = $pdo->prepare('SELECT b.reference FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE upper(p.reference) = ?');
    $stmt->execute([$reference]);
    $found = $stmt->fetch();
    $reference = $found ? $found['reference'] : '';
  }

  $row = booking_find($pdo, $reference);
  $user = optional_customer($pdo);

  $allowed = $row && (
    in_array($row['reference'], $_SESSION['my_bookings'] ?? [], true)
    || ($user && ((int) $row['user_id'] === (int) $user['id'] || $user['role'] === 'admin'))
  );

  if (!$allowed) {
    fail_json('We could not find a payment for this booking.', 404);
  }

  // Ask Paystack about anything still waiting, then reload the booking.
  paystack_check_pending($pdo, (int) $row['id']);
  $row = booking_find($pdo, $row['reference']);

  ok_json(['booking' => booking_to_api($row), 'paid' => (int) $row['amount_paid'] > 0]);
}

function route_my_payments(array $p): void
{
  $pdo = db();
  $user = require_customer_auth($pdo);

  $stmt = $pdo->prepare(
    'SELECT p.*, b.reference AS booking_ref, b.unit FROM payments p
     JOIN bookings b ON b.id = p.booking_id WHERE b.user_id = ? ORDER BY p.created_at DESC'
  );
  $stmt->execute([(int) $user['id']]);

  ok_json(['payments' => array_map(fn($r) => [
    'id' => (int) $r['id'], 'reference' => $r['reference'], 'bookingRef' => $r['booking_ref'], 'unit' => $r['unit'],
    'amount' => (int) $r['amount'], 'status' => $r['status'], 'method' => $r['method'], 'createdAt' => iso_time($r['created_at']),
  ], $stmt->fetchAll())]);
}

/* ---------- contact + newsletter ---------- */

function route_contact(array $p): void
{
  $in = json_body();
  $name = trim((string) ($in['name'] ?? ''));
  $email = strtolower(trim((string) ($in['email'] ?? '')));
  $message = trim((string) ($in['message'] ?? ''));
  $errors = [];

  if ($name === '') {
    $errors['name'] = 'Please enter your name.';
  }
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
  }
  if ($message === '' || mb_strlen($message) > 5000) {
    $errors['message'] = 'Please write your message.';
  }
  if ($errors) {
    fail_json('Please fix the highlighted fields.', 422, $errors);
  }

  $stmt = db()->prepare('INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)');
  $stmt->execute([$name, $email, trim((string) ($in['phone'] ?? '')) ?: null, (string) ($in['subject'] ?? 'general'), $message]);

  ok_json([], 'Message sent.', 201);
}

function route_newsletter(array $p): void
{
  $email = strtolower(trim((string) (json_body()['email'] ?? '')));

  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail_json('Please enter a valid email address.', 422, ['email' => 'Please enter a valid email address.']);
  }

  $stmt = db()->prepare('INSERT INTO newsletter_subscribers (email) VALUES (?) ON CONFLICT (email) DO NOTHING');
  $stmt->execute([$email]);

  ok_json([], 'Subscribed.', 201);
}

/* ---------- notifications ---------- */

function route_notifications(array $p): void
{
  $pdo = db();
  $user = require_customer_auth($pdo);

  $stmt = $pdo->prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100');
  $stmt->execute([(int) $user['id']]);

  $list = array_map(fn($r) => [
    'id' => (int) $r['id'], 'type' => $r['type'], 'title' => $r['title'], 'text' => $r['text'], 'link' => $r['link'],
    'read' => (bool) $r['is_read'], 'createdAt' => iso_time($r['created_at']),
  ], $stmt->fetchAll());

  ok_json(['notifications' => $list, 'unread' => count(array_filter($list, fn($n) => !$n['read']))]);
}

function route_notification_read(array $p): void
{
  $pdo = db();
  $user = require_customer_auth($pdo);
  $pdo->prepare('UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?')->execute([(int) $p['id'], (int) $user['id']]);

  ok_json();
}

function route_notifications_read_all(array $p): void
{
  $pdo = db();
  $user = require_customer_auth($pdo);
  $pdo->prepare('UPDATE notifications SET is_read = TRUE WHERE user_id = ?')->execute([(int) $user['id']]);

  ok_json();
}
