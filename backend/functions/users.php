<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Find User By Email
|--------------------------------------------------------------------------
*/

function user_find_by_email(PDO $pdo, string $email): ?array
{
  $stmt = $pdo->prepare("
        SELECT
            id,
            first_name,
            last_name,
            email,
            phone,
            password,
            role,
            email_verified_at,
            status,
            session_version,
            last_login_at,
            created_at,
            updated_at
        FROM users
        WHERE email = ?
        LIMIT 1
    ");

  $stmt->execute([$email]);

  $user = $stmt->fetch();

  return $user ?: null;
}

/*
|--------------------------------------------------------------------------
| Find User By ID
|--------------------------------------------------------------------------
*/

function user_find_by_id(PDO $pdo, int $user_id): ?array
{
  $stmt = $pdo->prepare("
        SELECT
            id,
            first_name,
            last_name,
            email,
            phone,
            role,
            email_verified_at,
            status,
            session_version,
            last_login_at,
            created_at,
            updated_at
        FROM users
        WHERE id = ?
        LIMIT 1
    ");

  $stmt->execute([$user_id]);

  $user = $stmt->fetch();

  return $user ?: null;
}

/*
|--------------------------------------------------------------------------
| Check Whether Email Exists
|--------------------------------------------------------------------------
*/

function user_exists_by_email(PDO $pdo, string $email): bool
{
  $stmt = $pdo->prepare("
        SELECT id
        FROM users
        WHERE email = ?
        LIMIT 1
    ");

  $stmt->execute([$email]);

  return $stmt->fetch() !== false;
}

/*
|--------------------------------------------------------------------------
| Create Customer
|--------------------------------------------------------------------------
*/

function create_user(
  PDO $pdo,
  string $first_name,
  string $last_name,
  string $email,
  ?string $phone,
  string $password
): int {

  $password_hash = password_hash(
    $password,
    PASSWORD_DEFAULT
  );

  if ($password_hash === false) {
    throw new RuntimeException(
      'Unable to securely hash password.'
    );
  }

  $stmt = $pdo->prepare("
        INSERT INTO users
            (
                first_name,
                last_name,
                email,
                phone,
                password,
                role
            )
        VALUES
            (?, ?, ?, ?, ?, 'customer')
    ");

  $stmt->execute([
    $first_name,
    $last_name,
    $email,
    $phone,
    $password_hash
  ]);

  return (int) $pdo->lastInsertId();
}

/*
|--------------------------------------------------------------------------
| Update Last Login
|--------------------------------------------------------------------------
*/

function user_update_last_login(
  PDO $pdo,
  int $user_id
): void {

  $stmt = $pdo->prepare("
        UPDATE users
        SET last_login_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ");

  $stmt->execute([
    $user_id
  ]);
}

/*
|--------------------------------------------------------------------------
| Mark Email As Verified
|--------------------------------------------------------------------------
*/

function user_mark_email_verified(
  PDO $pdo,
  int $user_id
): void {

  $stmt = $pdo->prepare("
        UPDATE users
        SET email_verified_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ");

  $stmt->execute([
    $user_id
  ]);
}

/*
|--------------------------------------------------------------------------
| Create Email Verification Token
|--------------------------------------------------------------------------
*/

function create_email_verification_token(
  PDO $pdo,
  int $user_id
): string {

  /*
   * Remove any existing verification tokens
   * for this user.
   */
  $delete = $pdo->prepare("
        DELETE FROM email_verification_tokens
        WHERE user_id = ?
    ");

  $delete->execute([
    $user_id
  ]);

  /*
   * Generate a cryptographically secure token.
   */
  $token = bin2hex(
    random_bytes(32)
  );

  /*
   * Store only the hash in the database.
   */
  $token_hash = hash(
    'sha256',
    $token
  );

  /*
   * Verification link will expire after 24 hours.
   */
  $expires_at = date(
    'Y-m-d H:i:s',
    time() + (24 * 60 * 60)
  );

  $stmt = $pdo->prepare("
        INSERT INTO email_verification_tokens
            (
                user_id,
                token_hash,
                expires_at
            )
        VALUES
            (?, ?, ?)
    ");

  $stmt->execute([
    $user_id,
    $token_hash,
    $expires_at
  ]);

  /*
   * Return the raw token.
   *
   * It is sent to the customer but never
   * stored directly in the database.
   */
  return $token;
}

/*
|--------------------------------------------------------------------------
| Find Email Verification Token
|--------------------------------------------------------------------------
*/

function find_email_verification_token(
  PDO $pdo,
  string $token
): ?array {

  $token_hash = hash(
    'sha256',
    $token
  );

  $stmt = $pdo->prepare("
        SELECT
            id,
            user_id,
            expires_at
        FROM email_verification_tokens
        WHERE token_hash = ?
        LIMIT 1
    ");

  $stmt->execute([
    $token_hash
  ]);

  $verification = $stmt->fetch();

  return $verification ?: null;
}


/*
|--------------------------------------------------------------------------
| Delete Email Verification Token
|--------------------------------------------------------------------------
*/

function delete_email_verification_token(
  PDO $pdo,
  int $token_id
): void {

  $stmt = $pdo->prepare("
        DELETE FROM email_verification_tokens
        WHERE id = ?
    ");

  $stmt->execute([
    $token_id
  ]);
}

/*
|--------------------------------------------------------------------------
| Update Customer Profile
|--------------------------------------------------------------------------
*/

function user_update_profile(
  PDO $pdo,
  int $user_id,
  string $first_name,
  string $last_name,
  ?string $phone
): void {

  $stmt = $pdo->prepare("
        UPDATE users
        SET
            first_name = ?,
            last_name = ?,
            phone = ?
        WHERE id = ?
    ");

  $stmt->execute([
    $first_name,
    $last_name,
    $phone,
    $user_id
  ]);
}

/*
|--------------------------------------------------------------------------
| Update Password
|--------------------------------------------------------------------------
*/


function user_update_password(
  PDO $pdo,
  int $user_id,
  string $password
): void {

  $password_hash = password_hash(
    $password,
    PASSWORD_DEFAULT
  );

  if ($password_hash === false) {
    throw new RuntimeException(
      'Unable to securely hash password.'
    );
  }

  $stmt = $pdo->prepare("
        UPDATE users
        SET
            password = ?,
            session_version = session_version + 1
        WHERE id = ?
    ");

  $stmt->execute([
    $password_hash,
    $user_id
  ]);
}


function create_password_reset_token(
  PDO $pdo,
  int $user_id
): string {

  // Invalidate previous reset tokens.
  $delete = $pdo->prepare("
        DELETE FROM password_reset_tokens
        WHERE user_id = ?
    ");

  $delete->execute([$user_id]);

  // Generate a secure random token.
  $token = bin2hex(random_bytes(32));

  // Store only its SHA-256 hash.
  $token_hash = hash('sha256', $token);

  // Reset link expires after one hour.
  $expires_at = date(
    'Y-m-d H:i:s',
    time() + (60 * 60)
  );

  $stmt = $pdo->prepare("
        INSERT INTO password_reset_tokens
            (
                user_id,
                token_hash,
                expires_at
            )
        VALUES
            (?, ?, ?)
    ");

  $stmt->execute([
    $user_id,
    $token_hash,
    $expires_at
  ]);

  return $token;
}


function delete_password_reset_tokens(
  PDO $pdo,
  int $user_id
): void {

  $stmt = $pdo->prepare("
        DELETE FROM password_reset_tokens
        WHERE user_id = ?
    ");

  $stmt->execute([$user_id]);
}


function find_password_reset_token(
  PDO $pdo,
  string $token
): ?array {

  $token_hash = hash('sha256', $token);

  $stmt = $pdo->prepare("
        SELECT
            id,
            user_id,
            expires_at,
            used_at
        FROM password_reset_tokens
        WHERE token_hash = ?
        LIMIT 1
    ");

  $stmt->execute([$token_hash]);

  $reset = $stmt->fetch();

  return $reset ?: null;
}
