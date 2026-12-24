<?php

if (!defined('STAY_MEDIA_API')) {
  exit;
}

/*
|--------------------------------------------------------------------------
| Website content (menu, rooms, events, blog, FAQs ...) stored as JSON records
|--------------------------------------------------------------------------
*/

const PUBLIC_COLLECTIONS = [
  'menuCategories', 'menuItems', 'rooms', 'events', 'clubTables', 'clubFacilities', 'clubRules',
  'hotelFacilities', 'hotelRules', 'restaurantFacilities', 'restaurantServices', 'openingHours',
  'gallery', 'posts', 'reviews', 'faqs', 'timeline', 'team', 'pages', 'siteInfo',
];

const ADMIN_COLLECTIONS = [...PUBLIC_COLLECTIONS, 'roomBlocks'];

function content_all(PDO $pdo, string $collection): array
{
  $stmt = $pdo->prepare('SELECT data FROM content_items WHERE collection = ? ORDER BY id');
  $stmt->execute([$collection]);

  return array_map(
    fn($row) => json_decode($row['data'], true),
    $stmt->fetchAll()
  );
}

function content_find(PDO $pdo, string $collection, string $key): ?array
{
  $stmt = $pdo->prepare('SELECT data FROM content_items WHERE collection = ? AND item_key = ? LIMIT 1');
  $stmt->execute([$collection, $key]);
  $row = $stmt->fetch();

  return $row ? json_decode($row['data'], true) : null;
}

/** Hidden dishes/rooms, unpublished posts/reviews and inactive events are not public. */
function content_is_public(string $collection, array $item): bool
{
  if ($collection === 'menuCategories') {
    return true; // hidden categories are still sent; the page decides not to show their card
  }

  return empty($item['hidden'])
    && ($item['published'] ?? true) !== false
    && ($item['active'] ?? true) !== false;
}

function content_public(PDO $pdo, string $collection): array
{
  return array_values(array_filter(
    content_all($pdo, $collection),
    fn($item) => content_is_public($collection, $item)
  ));
}

function site_setting(PDO $pdo, string $name, $default)
{
  $info = content_all($pdo, 'siteInfo')[0] ?? [];

  return $info[$name] ?? $default;
}

/** Create or replace one record. The record's own id is its key; new records get the next number. */
function content_save(PDO $pdo, string $collection, array $record, ?string $key = null): array
{
  if ($key === null) {
    $key = isset($record['id']) && $record['id'] !== '' ? (string) $record['id'] : null;
  }

  if ($key === null) {
    $stmt = $pdo->prepare(
      "SELECT COALESCE(MAX(CASE WHEN item_key ~ '^[0-9]+$' THEN item_key::bigint END), 0) + 1 AS next_id
       FROM content_items WHERE collection = ?"
    );
    $stmt->execute([$collection]);
    $key = (string) $stmt->fetch()['next_id'];
  }

  $record['id'] = ctype_digit($key) ? (int) $key : $key;

  $stmt = $pdo->prepare(
    'INSERT INTO content_items (collection, item_key, data) VALUES (?, ?, ?::jsonb)
     ON CONFLICT (collection, item_key) DO UPDATE SET data = EXCLUDED.data'
  );
  $stmt->execute([$collection, $key, json_encode($record, JSON_UNESCAPED_UNICODE)]);

  return $record;
}
