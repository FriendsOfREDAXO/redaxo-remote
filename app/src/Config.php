<?php

namespace RedaxoRemote;

class Config
{
    private static ?array $data = null;

    public static function load(): array
    {
        if (null !== self::$data) {
            return self::$data;
        }

        $path = self::path();
        if (!is_file($path)) {
            throw new \RuntimeException(
                'Keine Konfiguration gefunden. Kopiere config.local.php.example nach data/config.local.php ' .
                'und trage einen Passwort-Hash ein (siehe Kommentar in der Datei).'
            );
        }

        $data = require $path;
        if (!is_array($data) || empty($data['app_password_hash'])) {
            throw new \RuntimeException('data/config.local.php ist ungültig: "app_password_hash" fehlt.');
        }

        return self::$data = $data;
    }

    public static function passwordHash(): string
    {
        return self::load()['app_password_hash'];
    }

    public static function dataDir(): string
    {
        return __DIR__ . '/../data';
    }

    private static function path(): string
    {
        return self::dataDir() . '/config.local.php';
    }
}
