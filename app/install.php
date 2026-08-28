<?php

/**
 * One-time setup wizard: asks for the app password once, writes
 * data/config.local.php with its hash, then deletes itself. Deliberately
 * has no session/auth dependency (nothing is configured yet) — the only
 * safety net is that it refuses to run at all once a config already
 * exists, so a stray copy of this file left on a live server can't be
 * used to silently reset the password.
 */

$dataDir = __DIR__ . '/data';
$configPath = $dataDir . '/config.local.php';
$alreadyConfigured = is_file($configPath);

$error = null;
$done = false;

if (!$alreadyConfigured && 'POST' === $_SERVER['REQUEST_METHOD']) {
    $password = (string) ($_POST['password'] ?? '');
    $confirm = (string) ($_POST['password_confirm'] ?? '');

    if (strlen($password) < 8) {
        $error = 'Das Passwort muss mindestens 8 Zeichen lang sein.';
    } elseif ($password !== $confirm) {
        $error = 'Die beiden Passwörter stimmen nicht überein.';
    } else {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $content = "<?php\n\nreturn [\n    'app_password_hash' => '" . addslashes($hash) . "',\n];\n";

        if (!is_dir($dataDir)) {
            @mkdir($dataDir, 0700, true);
        }

        $tmp = $configPath . '.tmp' . bin2hex(random_bytes(4));
        if (false === file_put_contents($tmp, $content, LOCK_EX)) {
            $error = 'data/config.local.php konnte nicht geschrieben werden (Schreibrechte prüfen).';
        } else {
            chmod($tmp, 0600);
            rename($tmp, $configPath);
            $done = true;
            // Best-effort self-removal — if the webserver user can't
            // delete its own file, the "already configured" guard above
            // still keeps this page harmless on every future visit.
            @unlink(__FILE__);
        }
    }
}
?>
<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>REDAXO Remote — Einrichtung</title>
<style>
:root{--bg:#eef1f4;--card:#ffffff;--text:#283542;--muted:#64748b;--border:#dfe3e9;--primary:#4b9ad9;--primary-dark:#2a81c7;--success:#5bb585;--danger:#d9534f}
*{box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:var(--bg);color:var(--text);display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:1rem}
.card{width:100%;max-width:400px;background:var(--card);border:1px solid var(--border);border-radius:10px;padding:2rem;box-shadow:0 16px 32px -12px rgba(40,53,66,.28)}
h1{font-size:1.2rem;margin:0 0 .5rem;letter-spacing:-.01em}
p{color:var(--muted);font-size:.9rem;line-height:1.5}
label{display:block;font-size:.85rem;color:var(--muted);margin-bottom:.35rem;font-weight:500;margin-top:1rem}
input[type=password]{width:100%;padding:.6rem .75rem;border-radius:7px;border:1px solid var(--border);background:#fff;color:var(--text);font-size:1rem}
input[type=password]:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px #e4eeff}
button{width:100%;margin-top:1.25rem;padding:.65rem;border:0;border-radius:7px;background:var(--primary);color:#fff;font-size:1rem;cursor:pointer;font-weight:500}
button:hover{background:var(--primary-dark)}
.error{background:#fbeceb;color:#c9302c;border:1px solid #f3c6c4;border-radius:7px;padding:.6rem .75rem;margin-top:1rem;font-size:.85rem}
.success{background:#eaf7f0;color:#2e7d52;border:1px solid #bfe6cf;border-radius:7px;padding:.6rem .75rem;margin-top:1rem;font-size:.85rem}
.note{background:#f6f8fa;border:1px solid var(--border);border-radius:7px;padding:.6rem .75rem;margin-top:1rem;font-size:.82rem;color:var(--muted)}
a{color:var(--primary)}
code{background:#f6f8fa;border:1px solid var(--border);padding:.1em .35em;border-radius:4px}
</style>
</head>
<body>
<div class="card">

<?php if ($alreadyConfigured && !$done): ?>
    <h1>Bereits eingerichtet</h1>
    <p>Es existiert schon eine <code>data/config.local.php</code>. Diese Datei richtet nichts
    doppelt ein, damit niemand über eine vergessene Kopie dieser Seite unbemerkt das
    App-Passwort zurücksetzen kann.</p>
    <p>Neues Passwort gewünscht? <code>data/config.local.php</code> manuell löschen und diese
    Seite erneut aufrufen — oder direkt einen neuen Hash erzeugen:</p>
    <p><code>php -r "echo password_hash('neues-passwort', PASSWORD_DEFAULT);"</code></p>
    <p><a href="index.php">&larr; Zur Anmeldung</a></p>

<?php elseif ($done): ?>
    <h1>Eingerichtet</h1>
    <div class="success">Passwort gespeichert. Diese Datei (<code>install.php</code>) hat sich
    selbst entfernt.</div>
    <p style="margin-top:1rem"><a href="index.php">Weiter zur Anmeldung &rarr;</a></p>

<?php else: ?>
    <h1>REDAXO Remote einrichten</h1>
    <p>Lege das App-Passwort fest, mit dem sich diese Installation künftig schützt.</p>
    <?php if ($error): ?>
        <div class="error"><?= htmlspecialchars($error) ?></div>
    <?php endif; ?>
    <form method="post">
        <label for="password">Passwort</label>
        <input type="password" id="password" name="password" autofocus required minlength="8" autocomplete="new-password">
        <label for="password_confirm">Passwort bestätigen</label>
        <input type="password" id="password_confirm" name="password_confirm" required minlength="8" autocomplete="new-password">
        <button type="submit">Einrichten</button>
    </form>
    <div class="note">Mindestens 8 Zeichen. Nur der Hash wird gespeichert — in
    <code>data/config.local.php</code>, gesperrt per <code>.htaccess</code> und gitignored.</div>
<?php endif; ?>

</div>
</body>
</html>
