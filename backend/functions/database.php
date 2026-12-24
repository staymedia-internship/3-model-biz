<?php

function db_begin_transaction(PDO $pdo): void
{
  $pdo->beginTransaction();
}

function db_commit(PDO $pdo): void
{
  $pdo->commit();
}

function db_rollback(PDO $pdo): void
{
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }
}

if (!defined('STAY_MEDIA_API')) {
  exit;
}

function db(): PDO
{
  static $pdo = null;

  if ($pdo === null) {

    $dsn =
      'pgsql:host=' . DB_HOST .
      ';port=' . DB_PORT .
      ';dbname=' . DB_NAME .
      ';sslmode=' . DB_SSLMODE;

    $pdo = new PDO(
      $dsn,
      DB_USER,
      DB_PASS,
      [
        PDO::ATTR_ERRMODE =>
          PDO::ERRMODE_EXCEPTION,

        PDO::ATTR_DEFAULT_FETCH_MODE =>
          PDO::FETCH_ASSOC,

        PDO::ATTR_EMULATE_PREPARES =>
          false,
      ]
    );
  }

  return $pdo;
}
