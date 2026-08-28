<?php

namespace RedaxoRemote;

/**
 * Small helpers for reading the incoming request and writing JSON responses.
 * Not a framework — this app has exactly two JSON entry points (api/app.php,
 * api/proxy.php) that both need the same handful of primitives.
 */
class Http
{
    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    public static function jsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if ('' === $raw || false === $raw) {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    public static function rawBody(): string
    {
        $raw = file_get_contents('php://input');
        return false === $raw ? '' : $raw;
    }

    public static function header(string $name): ?string
    {
        $key = 'HTTP_' . str_replace('-', '_', strtoupper($name));
        return $_SERVER[$key] ?? null;
    }

    public static function contentType(): string
    {
        return $_SERVER['CONTENT_TYPE'] ?? ($_SERVER['HTTP_CONTENT_TYPE'] ?? '');
    }

    /**
     * @param mixed $data
     */
    public static function json($data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        exit;
    }
}
