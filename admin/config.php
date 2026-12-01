<?php
if (session_status() === PHP_SESSION_NONE) {
  ini_set('session.use_strict_mode', '1');
  session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
  ]);
  session_start();
}

const ADMIN_USER = 'rosita';
// Hash bcrypt de la contraseña del panel. Cámbiala periódicamente.
const ADMIN_HASH = '$2y$10$N/a4FcTvYduku2XaAtKnH.ADnmBpoWjize9/Vs0B1lWVYHi.XCxue';
const JSON_PATH  = __DIR__ . '/../data/products.json';

function require_admin() {
  if (empty($_SESSION['admin'])) {
    header('Location: login.php');
    exit;
  }
}

function load_products() {
  if (!is_file(JSON_PATH)) {
    return [];
  }

  $raw = @file_get_contents(JSON_PATH);
  if ($raw === false) {
    return null;
  }

  $data = json_decode($raw, true);
  return is_array($data) ? $data : null;
}

function save_products($products) {
  $json = json_encode($products, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
  if ($json === false) {
    return false;
  }

  return file_put_contents(JSON_PATH, $json, LOCK_EX) !== false;
}
