<?php

namespace RedaxoRemote;

/**
 * Minimal i18n for the server-rendered login screen (runs before the JS
 * app — and its own i18n.js — is loaded). The SPA itself translates via
 * assets/js/i18n.js; this only covers index.php/login.php strings.
 */
class Lang
{
    private const COOKIE = 'rr_lang';
    private const DEFAULT = 'de';

    private const STRINGS = [
        'de' => [
            'login_title' => 'REDAXO Remote — Anmeldung',
            'login_heading' => 'Anmeldung',
            'login_password' => 'Passwort',
            'login_submit' => 'Anmelden',
            'login_error' => 'Falsches Passwort.',
            'login_locked' => 'Zu viele Fehlversuche. Bitte in %d Sekunden erneut versuchen.',
            'setup_title' => 'Einrichtung erforderlich',
            'setup_heading' => 'Einrichtung erforderlich',
            'setup_body' => 'Es wurde keine gültige Konfiguration gefunden.',
            'setup_steps' => 'Kopiere <code>config.local.php.example</code> nach <code>data/config.local.php</code> und trage einen Passwort-Hash ein.',
        ],
        'en' => [
            'login_title' => 'REDAXO Remote — Sign in',
            'login_heading' => 'Sign in',
            'login_password' => 'Password',
            'login_submit' => 'Sign in',
            'login_error' => 'Wrong password.',
            'login_locked' => 'Too many failed attempts. Please try again in %d seconds.',
            'setup_title' => 'Setup required',
            'setup_heading' => 'Setup required',
            'setup_body' => 'No valid configuration was found.',
            'setup_steps' => 'Copy <code>config.local.php.example</code> to <code>data/config.local.php</code> and set a password hash.',
        ],
    ];

    public static function current(): string
    {
        if (isset($_GET['lang']) && isset(self::STRINGS[$_GET['lang']])) {
            $locale = $_GET['lang'];
            setcookie(self::COOKIE, $locale, time() + 31536000, '/');
            return $locale;
        }

        $cookie = $_COOKIE[self::COOKIE] ?? null;
        if (null !== $cookie && isset(self::STRINGS[$cookie])) {
            return $cookie;
        }

        $header = $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '';
        if (str_starts_with($header, 'en')) {
            return 'en';
        }

        return self::DEFAULT;
    }

    public static function t(string $key, ...$args): string
    {
        $locale = self::current();
        $str = self::STRINGS[$locale][$key] ?? self::STRINGS[self::DEFAULT][$key] ?? $key;
        return $args ? vsprintf($str, $args) : $str;
    }

    public static function available(): array
    {
        return array_keys(self::STRINGS);
    }
}
