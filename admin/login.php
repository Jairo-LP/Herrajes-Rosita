<?php
require 'config.php';

$error = '';

if (empty($_SESSION['login_csrf'])) {
  $_SESSION['login_csrf'] = bin2hex(random_bytes(16));
}

const MAX_INTENTOS = 5;
const BLOQUEO_SEGUNDOS = 300;

$_SESSION['login_attempts'] = $_SESSION['login_attempts'] ?? 0;
$_SESSION['login_locked_until'] = $_SESSION['login_locked_until'] ?? 0;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $token = $_POST['csrf'] ?? '';
  $bloqueado = $_SESSION['login_locked_until'] > time();

  if ($bloqueado) {
    $error = 'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.';
  } elseif (!hash_equals($_SESSION['login_csrf'], $token)) {
    $error = 'La sesión expiró. Inténtalo de nuevo.';
  } elseif (($_POST['user'] ?? '') === ADMIN_USER && password_verify($_POST['pass'] ?? '', ADMIN_HASH)) {
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    $_SESSION['login_attempts'] = 0;
    $_SESSION['login_locked_until'] = 0;
    unset($_SESSION['login_csrf']);
    header('Location: panel.php');
    exit;
  } else {
    $_SESSION['login_attempts']++;
    if ($_SESSION['login_attempts'] >= MAX_INTENTOS) {
      $_SESSION['login_locked_until'] = time() + BLOQUEO_SEGUNDOS;
      $_SESSION['login_attempts'] = 0;
      $error = 'Demasiados intentos. Espera 5 minutos antes de volver a intentarlo.';
    } else {
      usleep(300000);
      $restantes = MAX_INTENTOS - $_SESSION['login_attempts'];
      $error = "Usuario o contraseña incorrectos. Te quedan $restantes intentos.";
    }
  }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Acceso | Herrajes Rosita</title>
  <link rel="icon" href="../logo.jpg" type="image/jpeg">
  <style>
    body { font-family: system-ui, sans-serif; background: #f3f4f6; margin: 0; display: grid; min-height: 100vh; place-items: center; color: #111827; }
    form { display: grid; gap: 12px; width: min(340px, 90vw); padding: 28px; background: #fff; border-radius: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
    h1 { margin: 0 0 6px; font-size: 1.15rem; }
    input { padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 9px; font-size: .95rem; }
    button { padding: 11px; border: 0; border-radius: 9px; background: #f97316; color: #fff; font-weight: 600; cursor: pointer; }
    p { margin: 0; font-size: .82rem; color: #b91c1c; min-height: 1em; }
  </style>
</head>
<body>
  <form method="post">
    <h1>Panel de Herrajes Rosita</h1>
    <input type="hidden" name="csrf" value="<?= htmlspecialchars($_SESSION['login_csrf'], ENT_QUOTES) ?>">
    <input type="text" name="user" placeholder="Usuario" autocomplete="username" required>
    <input type="password" name="pass" placeholder="Contraseña" autocomplete="current-password" required>
    <button>Entrar</button>
    <p><?= htmlspecialchars($error) ?></p>
  </form>
</body>
</html>
