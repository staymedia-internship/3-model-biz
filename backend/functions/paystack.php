<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| PAYSTACK (online card / transfer payment)
|--------------------------------------------------------------------------
| Flow: we ask Paystack for a payment page -> customer pays there -> Paystack sends them back to the website
| -> the website asks US "did it work?" -> WE ask Paystack (never trust the browser) -> mark the booking paid.
| A "webhook" (Paystack calling us directly) does the same check, in case the customer closes the tab.
| The secret key lives ONLY in the Render environment variable PAYSTACK_SECRET_KEY.
*/

function paystack_call(string $method, string $path, ?array $body = null): ?array
{
  $curl = curl_init(rtrim(PAYSTACK_BASE_URL, '/') . $path);
  curl_setopt_array($curl, [
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 20,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . PAYSTACK_SECRET_KEY, 'Content-Type: application/json'],
  ]);
  if ($body !== null) {
    curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($body));
  }
  $response = curl_exec($curl);
  curl_close($curl);

  $data = is_string($response) ? json_decode($response, true) : null;

  return is_array($data) ? $data : null;
}

function payments_ready(): bool
{
  return PAYMENTS_ENABLED && PAYSTACK_SECRET_KEY !== '';
}

/** Creates a pending payment and returns the Paystack page address, or null if Paystack could not be reached. */
function paystack_start(PDO $pdo, array $booking, int $amount): ?string
{
  if ($amount <= 0) {
    return null;
  }

  $number = (int) $pdo->query("SELECT nextval('booking_number_seq') AS n")->fetch()['n'];
  $reference = 'PAY-' . $number . '-' . bin2hex(random_bytes(3));

  $result = paystack_call('POST', '/transaction/initialize', [
    'email' => $booking['customer_email'],
    'amount' => $amount * 100, // Paystack counts in kobo
    'currency' => 'NGN',
    'reference' => $reference,
    'callback_url' => rtrim(STAY_MEDIA_FRONTEND_URL, '/') . '/payment/callback',
    'metadata' => ['booking' => $booking['reference'], 'customer' => $booking['customer_name']],
  ]);

  $url = $result['data']['authorization_url'] ?? null;

  if (empty($result['status']) || !$url) {
    error_log('STAY MEDIA Paystack initialize failed: ' . substr(json_encode($result), 0, 300));

    return null;
  }

  $pdo->prepare("INSERT INTO payments (reference, booking_id, amount, status, method) VALUES (?, ?, ?, 'pending', 'card')")
    ->execute([$reference, (int) $booking['id'], $amount]);

  return $url;
}

/** Marks one pending payment as paid (only after Paystack itself confirmed it). Safe to run twice. */
function paystack_settle(PDO $pdo, array $payment, array $tx): bool
{
  $ok = ($tx['status'] ?? '') === 'success'
    && ($tx['currency'] ?? 'NGN') === 'NGN'
    && (int) ($tx['amount'] ?? 0) === (int) $payment['amount'] * 100;

  try {
    db_begin_transaction($pdo);

    $stmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? FOR UPDATE');
    $stmt->execute([(int) $payment['id']]);
    $current = $stmt->fetch();

    if (!$current || $current['status'] !== 'pending') {
      db_commit($pdo);

      return $current && $current['status'] === 'success';
    }

    if (!$ok) {
      if (($tx['status'] ?? '') === 'failed') {
        $pdo->prepare("UPDATE payments SET status = 'failed', gateway_data = ?::jsonb WHERE id = ?")
          ->execute([json_encode($tx), (int) $payment['id']]);
      }
      db_commit($pdo);

      return false;
    }

    $stmt = $pdo->prepare('SELECT * FROM bookings WHERE id = ? FOR UPDATE');
    $stmt->execute([(int) $current['booking_id']]);
    $booking = $stmt->fetch();

    $paid = (int) $booking['amount_paid'] + (int) $current['amount'];
    $pdo->prepare("UPDATE payments SET status = 'success', method = ?, gateway_data = ?::jsonb WHERE id = ?")
      ->execute([$tx['channel'] ?? 'card', json_encode($tx), (int) $current['id']]);
    $pdo->prepare('UPDATE bookings SET amount_paid = ?, payment_status = ?, status = ? WHERE id = ?')->execute([
      $paid,
      $paid >= (int) $booking['total'] ? 'paid' : 'deposit_paid',
      $booking['status'] === 'pending' ? 'confirmed' : $booking['status'],
      (int) $booking['id'],
    ]);

    if ($booking['user_id']) {
      notify_user($pdo, (int) $booking['user_id'], 'payment', 'Payment received',
        'We received your payment of N' . number_format((int) $current['amount']) . " for {$booking['reference']}.", "/account/bookings/{$booking['reference']}");
    }

    db_commit($pdo);
  } catch (Throwable $e) {
    db_rollback($pdo);
    error_log('STAY MEDIA settle error: ' . $e->getMessage());

    return false;
  }

  try {
    send_booking_email($booking['customer_email'], $booking['customer_name'], $booking['reference'], (string) $booking['title'], (string) $booking['start_date']);
  } catch (Throwable $e) {
    error_log('STAY MEDIA payment email failed: ' . $e->getMessage());
  }

  return true;
}

/** Asks Paystack about every payment of this booking that is still waiting. */
function paystack_check_pending(PDO $pdo, int $booking_id): void
{
  if (PAYSTACK_SECRET_KEY === '') {
    return;
  }

  $stmt = $pdo->prepare("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 5");
  $stmt->execute([$booking_id]);

  foreach ($stmt->fetchAll() as $payment) {
    $result = paystack_call('GET', '/transaction/verify/' . rawurlencode($payment['reference']));

    if (!empty($result['status']) && !empty($result['data'])) {
      paystack_settle($pdo, $payment, $result['data']);
    }
  }
}

/* ---------- routes ---------- */

/** Paystack calls this itself. No login / CSRF - the signature proves it really came from Paystack. */
function route_paystack_webhook(array $p): void
{
  $raw = file_get_contents('php://input') ?: '';
  $signature = $_SERVER['HTTP_X_PAYSTACK_SIGNATURE'] ?? '';

  if (PAYSTACK_SECRET_KEY === '' || !hash_equals(hash_hmac('sha512', $raw, PAYSTACK_SECRET_KEY), $signature)) {
    send_json(['success' => false, 'message' => 'Bad signature.'], 401);
  }

  $event = json_decode($raw, true);
  $reference = $event['data']['reference'] ?? '';

  if (($event['event'] ?? '') === 'charge.success' && $reference !== '') {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM payments WHERE reference = ?');
    $stmt->execute([$reference]);
    $payment = $stmt->fetch();

    if ($payment) {
      // Do not trust the message itself: ask Paystack again.
      $result = paystack_call('GET', '/transaction/verify/' . rawurlencode($reference));
      if (!empty($result['data'])) {
        paystack_settle($pdo, $payment, $result['data']);
      }
    }
  }

  send_json(['success' => true, 'message' => 'OK']);
}

/** Customer pays what is left on a booking (the "Pay balance" button). */
function route_pay_balance(array $p): void
{
  if (!payments_ready()) {
    fail_json('Online payment is not available yet. Please contact us to pay.', 501);
  }

  $pdo = db();
  $row = booking_find($pdo, strtoupper($p['ref']));
  $user = optional_customer($pdo);

  $allowed = $row && (
    in_array($row['reference'], $_SESSION['my_bookings'] ?? [], true)
    || ($user && (int) $row['user_id'] === (int) $user['id'])
  );

  if (!$allowed) {
    fail_json('We could not find this booking.', 404);
  }

  $balance = (int) $row['total'] - (int) $row['amount_paid'];

  if ($row['status'] === 'cancelled' || $balance <= 0) {
    fail_json('Nothing is left to pay on this booking.', 422);
  }

  $url = paystack_start($pdo, $row, $balance);

  if (!$url) {
    fail_json('We could not open the payment page. Please try again in a moment.', 502);
  }

  ok_json(['paymentUrl' => $url]);
}
