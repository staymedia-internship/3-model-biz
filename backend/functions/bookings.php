<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Bookings (restaurant, hotel and club share one table)
|--------------------------------------------------------------------------
*/

const BOOKING_PREFIX = ['restaurant' => 'BKG', 'hotel' => 'HTL', 'club' => 'CLB'];

/** Turns a database row into the shape the website expects. */
function booking_to_api(array $row): array
{
  $details = $row['details'] ? json_decode($row['details'], true) : [];

  return [
    'id' => (int) $row['id'],
    'reference' => $row['reference'],
    'userId' => $row['user_id'] !== null ? (int) $row['user_id'] : null,
    'unit' => $row['unit'],
    'roomId' => $row['room_id'],
    'eventId' => $row['event_id'],
    'tableType' => $row['table_type'],
    'title' => $row['title'],
    'startDate' => $row['start_date'],
    'endDate' => $row['end_date'],
    'time' => $row['start_time'],
    'guests' => (int) $row['guests'],
    'total' => (int) $row['total'],
    'amountPaid' => (int) $row['amount_paid'],
    'amountDue' => (int) $row['amount_due'],
    'status' => $row['status'],
    'paymentStatus' => $row['payment_status'],
    'details' => is_array($details) ? $details : [],
    'requests' => $row['requests'] ?? '',
    'adminNote' => $row['admin_note'] ?? '',
    'customer' => [
      'name' => $row['customer_name'],
      'email' => $row['customer_email'],
      'phone' => $row['customer_phone'],
    ],
    'createdAt' => iso_time($row['created_at']),
  ];
}

function booking_find(PDO $pdo, string $reference): ?array
{
  $stmt = $pdo->prepare('SELECT * FROM bookings WHERE reference = ? LIMIT 1');
  $stmt->execute([strtoupper(trim($reference))]);

  return $stmt->fetch() ?: null;
}

/** Hours from now until the booking starts (negative = already started). */
function booking_hours_until(array $row): float
{
  $time = $row['start_time'] ?? '';
  $when = strtotime($row['start_date'] . ' ' . ($time !== '' && strtotime($time) !== false ? $time : '00:00'));

  return ($when - time()) / 3600;
}

/** Splits a total into "pay now" and "pay later" (same rule as the website: deposit rounded to the nearest N100). */
function split_payment(PDO $pdo, int $total, string $option): array
{
  $percent = (float) site_setting($pdo, 'depositPercent', 30);
  $deposit = (int) (round(($total * $percent) / 100 / 100) * 100);
  $pay = $option === 'full' ? $total : min($deposit, $total);

  return ['pay' => $pay, 'balance' => $total - $pay];
}

/*
|--------------------------------------------------------------------------
| Hotel availability
|--------------------------------------------------------------------------
*/

/** Returns ['reason' => null|'sold_out'|'too_many_guests', 'left' => int] for one room and date range. */
function room_availability(PDO $pdo, array $room, string $check_in, string $check_out, int $guests): array
{
  if ($guests > (int) ($room['maxGuests'] ?? 99)) {
    return ['reason' => 'too_many_guests', 'left' => 0];
  }

  // Dates the admin blocked (the block's end date counts as blocked too).
  foreach (content_all($pdo, 'roomBlocks') as $block) {
    if (
      ($block['roomId'] ?? null) === $room['id']
      && $check_in < add_days($block['endDate'], 1)
      && $check_out > $block['startDate']
    ) {
      return ['reason' => 'sold_out', 'left' => 0];
    }
  }

  $stmt = $pdo->prepare(
    "SELECT COUNT(*) AS taken FROM bookings
     WHERE unit = 'hotel' AND room_id = ? AND status <> 'cancelled'
       AND start_date < ? AND end_date > ?"
  );
  $stmt->execute([(string) $room['id'], $check_out, $check_in]);
  $left = max(0, (int) ($room['roomsTotal'] ?? 1) - (int) $stmt->fetch()['taken']);

  return ['reason' => $left === 0 ? 'sold_out' : null, 'left' => $left];
}

/*
|--------------------------------------------------------------------------
| Create a booking (public: guests allowed)
|--------------------------------------------------------------------------
*/

function validate_booking_input(array $in): array
{
  $errors = [];

  $name = trim((string) ($in['name'] ?? ''));
  $phone = trim((string) ($in['phone'] ?? ''));
  $email = strtolower(trim((string) ($in['email'] ?? '')));
  $guests = (int) ($in['guests'] ?? 0);

  if ($name === '' || mb_strlen($name) > 200) {
    $errors['name'] = 'Please enter your name.';
  }
  if ($phone === '' || mb_strlen($phone) > 30) {
    $errors['phone'] = 'Please enter a valid phone number.';
  }
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
  }
  if ($guests < 1 || $guests > 100) {
    $errors['guests'] = 'Please choose the number of guests.';
  }

  return [$errors, $name, $phone, $email, $guests];
}

function create_booking(PDO $pdo, array $in, ?array $customer): array
{
  $unit = $in['businessUnit'] ?? '';

  if (!isset(BOOKING_PREFIX[$unit])) {
    fail_json('Unknown business unit.', 422, ['businessUnit' => 'Choose restaurant, hotel or club.']);
  }

  [$errors, $name, $phone, $email, $guests] = validate_booking_input($in);

  $row = [
    'unit' => $unit,
    'title' => null,
    'start_date' => null,
    'end_date' => null,
    'start_time' => null,
    'room_id' => null,
    'event_id' => null,
    'table_type' => null,
    'total' => 0,
    'details' => [],
  ];
  $extra = [];
  $lock = null;

  if ($unit === 'restaurant') {
    $date = (string) ($in['date'] ?? '');
    $time = (string) ($in['time'] ?? '');

    if (!valid_date($date) || $date < today_string()) {
      $errors['date'] = 'Please choose a date that is not in the past.';
    }
    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) {
      $errors['time'] = 'Please choose a time.';
    }

    $row['title'] = 'Table for ' . $guests;
    $row['start_date'] = $date;
    $row['start_time'] = $time;
    if (!empty($in['category'])) {
      $row['details'][] = ['Seating', (string) $in['category']];
    }
  }

  if ($unit === 'hotel') {
    $room = content_find($pdo, 'rooms', (string) ($in['roomId'] ?? ''));
    $check_in = (string) ($in['checkIn'] ?? '');
    $check_out = (string) ($in['checkOut'] ?? '');

    if (!$room || !empty($room['hidden'])) {
      $errors['roomId'] = 'Please choose a room.';
    }
    if (!valid_date($check_in) || $check_in < today_string()) {
      $errors['checkIn'] = 'Please choose a check-in date that is not in the past.';
    }
    if (!valid_date($check_out) || (valid_date($check_in) && $check_out <= $check_in)) {
      $errors['checkOut'] = 'Check-out must be after check-in.';
    }
    if ($room && $guests > (int) ($room['maxGuests'] ?? 99)) {
      $errors['guests'] = 'This room sleeps up to ' . (int) $room['maxGuests'] . ' guests.';
    }

    if (!$errors) {
      $nights = nights_between($check_in, $check_out);
      $row['title'] = $room['name'];
      $row['start_date'] = $check_in;
      $row['end_date'] = $check_out;
      $row['room_id'] = (string) $room['id'];
      $row['total'] = (int) $room['pricePerNight'] * $nights;
      $row['details'] = [['Nights', (string) $nights], ['Bed', (string) ($room['bed'] ?? '')]];
      $extra = ['nights' => $nights, 'totalPrice' => $row['total']];
      $lock = 'room:' . $row['room_id'];
    }
  }

  if ($unit === 'club') {
    $event = content_find($pdo, 'events', (string) ($in['eventId'] ?? ''));
    $table = content_find($pdo, 'clubTables', (string) ($in['tableType'] ?? ''));

    if (!$event || ($event['active'] ?? true) === false || ($event['date'] ?? '') < today_string()) {
      $errors['eventId'] = 'Please choose an event.';
    }
    if (!$table) {
      $errors['tableType'] = 'Please choose a table option.';
    }
    if ($table && $guests > (int) ($table['maxGuests'] ?? 100)) {
      $errors['guests'] = 'This option allows up to ' . (int) $table['maxGuests'] . ' guests.';
    }

    if (!$errors) {
      $row['title'] = $event['title'];
      $row['start_date'] = $event['date'];
      $row['start_time'] = $event['time'] ?? null;
      $row['event_id'] = (string) $event['id'];
      $row['table_type'] = (string) $table['id'];
      $row['total'] = (int) ($table['minSpend'] ?? 0) > 0
        ? (int) $table['minSpend']
        : (int) ($event['entryFee'] ?? 0) * $guests;
      $row['details'] = [['Table', (string) ($table['label'] ?? $table['id'])]];
    }
  }

  if ($errors) {
    fail_json('Please fix the highlighted fields.', 422, $errors);
  }

  $split = split_payment($pdo, $row['total'], (string) ($in['paymentOption'] ?? 'deposit'));
  $payment_status = $row['total'] === 0 ? 'not_required' : 'unpaid';

  try {
    db_begin_transaction($pdo);

    if ($lock !== null) {
      // One person at a time per room, so the last room can't be sold twice.
      $pdo->prepare('SELECT pg_advisory_xact_lock(hashtext(?))')->execute([$lock]);

      $availability = room_availability($pdo, $room, $row['start_date'], $row['end_date'], $guests);

      if ($availability['reason'] !== null) {
        db_rollback($pdo);
        fail_json('Sorry, this room is no longer available for those dates. Please choose other dates or another room.', 409);
      }
    }

    $number = (int) $pdo->query("SELECT nextval('booking_number_seq') AS n")->fetch()['n'];
    $reference = BOOKING_PREFIX[$unit] . '-' . $number;

    $stmt = $pdo->prepare(
      'INSERT INTO bookings
        (reference, unit, user_id, status, payment_status, customer_name, customer_email, customer_phone, title, guests,
         start_date, end_date, start_time, room_id, event_id, table_type, total, amount_paid, amount_due, requests, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?::jsonb)'
    );
    $stmt->execute([
      $reference, $unit, $customer['id'] ?? null, 'pending', $payment_status, $name, $email, $phone, $row['title'], $guests,
      $row['start_date'], $row['end_date'], $row['start_time'], $row['room_id'], $row['event_id'], $row['table_type'],
      $row['total'], $split['pay'], trim((string) ($in['requests'] ?? '')) ?: null,
      json_encode($row['details'], JSON_UNESCAPED_UNICODE),
    ]);

    if ($customer) {
      notify_user($pdo, (int) $customer['id'], 'booking', 'Reservation received',
        "We received your booking {$reference}. We will confirm it soon.", "/account/bookings/{$reference}");
    }

    db_commit($pdo);
  } catch (Throwable $e) {
    db_rollback($pdo);
    error_log('STAY MEDIA booking error: ' . $e->getMessage());
    fail_json('We could not save your booking. Please try again.', 500);
  }

  send_booking_email($email, $name, $reference, $row['title'], $row['start_date']);

  // So the guest who just booked may see this booking on the confirmation page (without logging in).
  $_SESSION['my_bookings'] = array_slice(array_merge([$reference], $_SESSION['my_bookings'] ?? []), 0, 20);

  $result = array_merge(
    ['reference' => $reference, 'amountDue' => $split['pay'], 'balance' => $split['balance']],
    $extra
  );

  // Online payment is not connected yet (see PAYMENTS_ENABLED). Until it is, send the customer to the
  // "booking received" page instead of a payment gateway. Free bookings (restaurant) skip this.
  if ($split['pay'] > 0 && payments_ready() && empty($in['_staff'])) {
    $url = paystack_start($pdo, booking_find($pdo, $reference), (int) $split['pay']);
    if ($url) {
      $result['paymentUrl'] = $url;
    }
  }

  if ($split['pay'] > 0 && empty($result['paymentUrl'])) {
    $result['paymentUrl'] = rtrim(STAY_MEDIA_FRONTEND_URL, '/') . '/payment/callback?pay=later&reference=' . urlencode($reference);
  }

  return $result;
}

/*
|--------------------------------------------------------------------------
| Notifications and e-mail
|--------------------------------------------------------------------------
*/

function notify_user(PDO $pdo, int $user_id, string $type, string $title, string $text, ?string $link = null): void
{
  $stmt = $pdo->prepare('INSERT INTO notifications (user_id, type, title, text, link) VALUES (?, ?, ?, ?, ?)');
  $stmt->execute([$user_id, $type, $title, $text, $link]);
}

function send_booking_email(string $email, string $name, string $reference, string $title, string $date): void
{
  try {
    $safe_name = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
    $safe_title = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
    $url = rtrim(STAY_MEDIA_FRONTEND_URL, '/') . '/booking-lookup';

    send_email(
      $email,
      "We received your booking {$reference}",
      "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:30px\">
        <h2>Thank you, {$safe_name}!</h2>
        <p>We received your booking <strong>{$reference}</strong> for <strong>{$safe_title}</strong> on {$date}.</p>
        <p>We will confirm it shortly. You can look it up any time with your reference and this email address:
        <a href=\"{$url}\">{$url}</a></p>
        <p>Regards,<br>STAY MEDIA</p></div>"
    );
  } catch (Throwable $e) {
    error_log('STAY MEDIA booking email failed: ' . $e->getMessage());
  }
}
