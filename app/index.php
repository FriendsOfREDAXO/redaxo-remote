<?php

require __DIR__ . '/src/bootstrap.php';

use RedaxoRemote\Config;
use RedaxoRemote\Lang;
use RedaxoRemote\Session;

$locale = Lang::current();

function rr_lang_switcher(string $current): string
{
    $links = [];
    foreach (RedaxoRemote\Lang::available() as $code) {
        $label = strtoupper($code);
        if ($code === $current) {
            $links[] = "<strong>{$label}</strong>";
        } else {
            $qs = $_GET;
            $qs['lang'] = $code;
            $links[] = '<a href="index.php?' . htmlspecialchars(http_build_query($qs), ENT_QUOTES) . "\">{$label}</a>";
        }
    }
    return implode(' · ', $links);
}

// ---- Config missing: setup instructions -----------------------------------
try {
    Config::load();
    $configOk = true;
} catch (\RuntimeException $e) {
    $configOk = false;
}

if (!$configOk) {
    http_response_code(500);
    ?>
<!doctype html>
<html lang="<?= htmlspecialchars($locale) ?>">
<head>
<meta charset="utf-8">
<title><?= htmlspecialchars(Lang::t('setup_title')) ?></title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#eef1f4;color:#283542;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
.box{max-width:520px;padding:2rem;background:#ffffff;border:1px solid #dfe3e9;border-radius:10px;box-shadow:0 4px 10px -2px rgba(40,53,66,.1)}
code{background:#f6f8fa;border:1px solid #dfe3e9;padding:.15em .4em;border-radius:4px}
</style>
</head>
<body>
<div class="box">
<h1><?= htmlspecialchars(Lang::t('setup_heading')) ?></h1>
<p><?= htmlspecialchars(Lang::t('setup_body')) ?></p>
<p><?= Lang::t('setup_steps') ?></p>
</div>
</body>
</html>
    <?php
    exit;
}

// ---- Not authed: login screen ----------------------------------------------
if (!Session::isAuthed()) {
    $error = $_GET['error'] ?? null;
    ?>
<!doctype html>
<html lang="<?= htmlspecialchars($locale) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= htmlspecialchars(Lang::t('login_title')) ?></title>
<style>
:root{--bg:#eef1f4;--card:#ffffff;--text:#283542;--muted:#64748b;--border:#dfe3e9;--primary:#4b9ad9;--primary-dark:#2a81c7}
*{box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:var(--bg);color:var(--text);display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
.card{width:100%;max-width:360px;background:var(--card);border:1px solid var(--border);border-radius:10px;padding:2rem;box-shadow:0 16px 32px -12px rgba(40,53,66,.28)}
h1{font-size:1.2rem;margin:0 0 1.25rem;letter-spacing:-.01em}
label{display:block;font-size:.85rem;color:var(--muted);margin-bottom:.35rem;font-weight:500}
input[type=password]{width:100%;padding:.6rem .75rem;border-radius:7px;border:1px solid var(--border);background:#fff;color:var(--text);font-size:1rem}
input[type=password]:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px #e4eeff}
button{width:100%;margin-top:1rem;padding:.65rem;border:0;border-radius:7px;background:var(--primary);color:#fff;font-size:1rem;cursor:pointer;font-weight:500}
button:hover{background:var(--primary-dark)}
.error{background:#fbeceb;color:#c9302c;border:1px solid #f3c6c4;border-radius:7px;padding:.6rem .75rem;margin-bottom:1rem;font-size:.9rem}
.langs{margin-top:1.25rem;text-align:center;font-size:.8rem;color:var(--muted)}
.langs a{color:var(--muted)}
</style>
</head>
<body>
<div class="card">
<h1><?= htmlspecialchars(Lang::t('login_heading')) ?></h1>
<?php if ('locked' === $error): ?>
<div class="error"><?= htmlspecialchars(Lang::t('login_locked', Session::lockedSecondsRemaining())) ?></div>
<?php elseif ($error): ?>
<div class="error"><?= htmlspecialchars(Lang::t('login_error')) ?></div>
<?php endif; ?>
<form method="post" action="login.php">
<label for="password"><?= htmlspecialchars(Lang::t('login_password')) ?></label>
<input type="password" id="password" name="password" autofocus required autocomplete="current-password">
<button type="submit"><?= htmlspecialchars(Lang::t('login_submit')) ?></button>
</form>
<div class="langs"><?= rr_lang_switcher($locale) ?></div>
</div>
</body>
</html>
    <?php
    exit;
}

// ---- Authed: SPA shell -------------------------------------------------
?>
<!doctype html>
<html lang="<?= htmlspecialchars($locale) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="csrf-token" content="<?= htmlspecialchars(Session::csrfToken()) ?>">
<meta name="rr-locale" content="<?= htmlspecialchars($locale) ?>">
<title>REDAXO Remote</title>
<link rel="stylesheet" href="assets/css/app.css">
</head>
<body>
<div id="app">Loading…</div>
<script type="module" src="assets/js/app.js"></script>
</body>
</html>
