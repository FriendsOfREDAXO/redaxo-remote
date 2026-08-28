<?php

namespace RedaxoRemote;

class Session
{
    private const MAX_ATTEMPTS = 5;
    private const LOCK_SECONDS = 300;

    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }

        $secure = (!empty($_SERVER['HTTPS']) && 'off' !== $_SERVER['HTTPS'])
            || ('https' === ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));

        session_name('redaxo_remote_sess');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => self::basePath(),
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => $secure,
        ]);
        session_start();
    }

    public static function isAuthed(): bool
    {
        return true === ($_SESSION['authed'] ?? false);
    }

    public static function requireAuthOrExit(): void
    {
        if (!self::isAuthed()) {
            Http::json(['error' => 'unauthorized'], 401);
        }
    }

    public static function isLocked(): bool
    {
        $until = $_SESSION['login_locked_until'] ?? 0;
        return $until > time();
    }

    public static function lockedSecondsRemaining(): int
    {
        return max(0, ($_SESSION['login_locked_until'] ?? 0) - time());
    }

    public static function registerFailedLogin(): void
    {
        $attempts = ($_SESSION['login_attempts'] ?? 0) + 1;
        $_SESSION['login_attempts'] = $attempts;
        if ($attempts >= self::MAX_ATTEMPTS) {
            $_SESSION['login_locked_until'] = time() + self::LOCK_SECONDS;
            $_SESSION['login_attempts'] = 0;
        }
    }

    public static function login(): void
    {
        session_regenerate_id(true);
        $_SESSION['authed'] = true;
        $_SESSION['login_attempts'] = 0;
        $_SESSION['login_locked_until'] = 0;
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }

    public static function logout(): void
    {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
    }

    public static function csrfToken(): string
    {
        return $_SESSION['csrf'] ?? '';
    }

    public static function checkCsrfOrExit(): void
    {
        $method = Http::method();
        if (!in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            return;
        }
        $sent = Http::header('X-CSRF-Token') ?? '';
        $expected = self::csrfToken();
        if ('' === $expected || !hash_equals($expected, $sent)) {
            Http::json(['error' => 'csrf'], 403);
        }
    }

    public static function activeInstanceId(): ?string
    {
        return $_SESSION['active_instance_id'] ?? null;
    }

    public static function setActiveInstanceId(?string $id): void
    {
        $_SESSION['active_instance_id'] = $id;
    }

    private static function basePath(): string
    {
        // e.g. /redaxo-remote/app/ — scopes the cookie to this app, not the whole site.
        $script = $_SERVER['SCRIPT_NAME'] ?? '/';
        $dir = str_replace('\\', '/', dirname($script));
        // Normalize .../app/api -> .../app
        if (str_ends_with($dir, '/api')) {
            $dir = substr($dir, 0, -4);
        }
        return '' === $dir ? '/' : rtrim($dir, '/') . '/';
    }
}
