<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\PHPMailer;

function send_email(
  string $email,
  string $subject,
  string $message
): bool {

  $mail = new PHPMailer(true);

  try {

    $mail->isSMTP();

    $mail->Host = MAIL_HOST;
    $mail->Port = MAIL_PORT;
    $mail->Timeout = 10;

    if (
      MAIL_USERNAME !== '' &&
      MAIL_PASSWORD !== ''
    ) {
      $mail->SMTPAuth = true;
      $mail->Username = MAIL_USERNAME;
      $mail->Password = MAIL_PASSWORD;
    } else {
      $mail->SMTPAuth = false;
    }

    if (MAIL_ENCRYPTION !== '') {
      $mail->SMTPSecure = MAIL_ENCRYPTION;
    }

    $mail->CharSet = 'UTF-8';

    $mail->setFrom(
      MAIL_FROM_ADDRESS,
      MAIL_FROM_NAME
    );

    $mail->addAddress($email);

    $mail->isHTML(true);

    $mail->Subject = $subject;
    $mail->Body = $message;

    $mail->AltBody = strip_tags($message);

    $mail->send();

    return true;

  } catch (Exception $e) {

    error_log(
      'STAY MEDIA email error: ' .
      $mail->ErrorInfo
    );

    return false;
  }
}


function send_verification_email(
  string $email,
  string $name,
  string $token
): bool {

  $verification_url =
    rtrim(
      STAY_MEDIA_FRONTEND_URL,
      '/'
    )
    . '/verify-email?token='
    . urlencode($token);

  $subject =
    'Verify your STAY MEDIA account';

  $message = "
        <div
            style=\"
                font-family: Arial, sans-serif;
                max-width: 600px;
                margin: 0 auto;
                padding: 30px;
            \"
        >

            <h2>
                Welcome to STAY MEDIA, {$name}!
            </h2>

            <p>
                Thank you for creating your customer account.
            </p>

            <p>
                Please verify your email address by
                clicking the button below.
            </p>

            <p style=\"margin: 30px 0;\">
                <a
                    href=\"{$verification_url}\"
                    style=\"
                        display:inline-block;
                        padding:12px 20px;
                        background:#000;
                        color:#fff;
                        text-decoration:none;
                        border-radius:6px;
                    \"
                >
                    Verify Email Address
                </a>
            </p>

            <p>
                This verification link will expire in
                24 hours.
            </p>

            <p>
                If you did not create this account,
                you can safely ignore this email.
            </p>

            <p>
                Regards,<br>
                STAY MEDIA
            </p>

        </div>
    ";

  return send_email(
    $email,
    $subject,
    $message
  );
}


function send_password_reset_email(
  string $email,
  string $name,
  string $token
): bool {

  $reset_url =
    rtrim(STAY_MEDIA_FRONTEND_URL, '/')
    . '/reset-password?token='
    . urlencode($token);

  $safe_name = htmlspecialchars(
    $name,
    ENT_QUOTES,
    'UTF-8'
  );

  $safe_url = htmlspecialchars(
    $reset_url,
    ENT_QUOTES,
    'UTF-8'
  );

  $subject = 'Reset your STAY MEDIA password';

  $message = "
        <div style=\"
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: 0 auto;
            padding: 30px;
        \">

            <h2>Hello {$safe_name},</h2>

            <p>
                We received a request to reset the
                password associated with your STAY MEDIA account.
            </p>

            <p>
                Click the button below to choose a new password.
            </p>

            <p style=\"margin: 30px 0;\">
                <a
                    href=\"{$safe_url}\"
                    style=\"
                        display:inline-block;
                        padding:12px 20px;
                        background:#000;
                        color:#fff;
                        text-decoration:none;
                        border-radius:6px;
                    \"
                >
                    Reset Password
                </a>
            </p>

            <p>
                This link expires in one hour.
            </p>

            <p>
                If you did not request a password reset,
                you can safely ignore this email.
            </p>

            <p>
                Regards,<br>
                STAY MEDIA
            </p>

        </div>
    ";

  return send_email(
    $email,
    $subject,
    $message
  );
}
