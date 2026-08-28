<?php

namespace RedaxoRemote;

/**
 * Symmetric encryption for the instance store at rest. Uses libsodium's
 * secretbox when available (it is, on this project's PHP build), falls
 * back to OpenSSL AES-256-GCM otherwise so the app still runs on a host
 * without the sodium extension.
 */
class Crypto
{
    private const KEY_FILE = 'secret.key';

    public static function ensureKey(): string
    {
        $path = Config::dataDir() . '/' . self::KEY_FILE;

        if (is_file($path)) {
            $key = file_get_contents($path);
            if (false === $key || 32 !== strlen($key)) {
                throw new \RuntimeException('data/secret.key ist beschädigt (falsche Länge).');
            }
            return $key;
        }

        $key = random_bytes(32);
        $tmp = $path . '.tmp' . bin2hex(random_bytes(4));
        file_put_contents($tmp, $key, LOCK_EX);
        chmod($tmp, 0600);
        rename($tmp, $path);
        chmod($path, 0600);

        return $key;
    }

    public static function encrypt(string $plaintext, string $key): string
    {
        if (extension_loaded('sodium')) {
            $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
            $cipher = sodium_crypto_secretbox($plaintext, $nonce, $key);
            return base64_encode('s1' . $nonce . $cipher);
        }

        $nonce = random_bytes(12);
        $tag = '';
        $cipher = openssl_encrypt($plaintext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $nonce, $tag);
        if (false === $cipher) {
            throw new \RuntimeException('Verschlüsselung fehlgeschlagen.');
        }
        return base64_encode('o1' . $nonce . $tag . $cipher);
    }

    public static function decrypt(string $encoded, string $key): string
    {
        $raw = base64_decode($encoded, true);
        if (false === $raw || strlen($raw) < 2) {
            throw new \RuntimeException('Ungültige verschlüsselte Daten.');
        }

        $format = substr($raw, 0, 2);
        $body = substr($raw, 2);

        if ('s1' === $format) {
            $nonceLen = SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;
            $nonce = substr($body, 0, $nonceLen);
            $cipher = substr($body, $nonceLen);
            $plain = sodium_crypto_secretbox_open($cipher, $nonce, $key);
            if (false === $plain) {
                throw new \RuntimeException('Entschlüsselung fehlgeschlagen (falscher Schlüssel oder beschädigte Daten).');
            }
            return $plain;
        }

        if ('o1' === $format) {
            $nonce = substr($body, 0, 12);
            $tag = substr($body, 12, 16);
            $cipher = substr($body, 28);
            $plain = openssl_decrypt($cipher, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $nonce, $tag);
            if (false === $plain) {
                throw new \RuntimeException('Entschlüsselung fehlgeschlagen (falscher Schlüssel oder beschädigte Daten).');
            }
            return $plain;
        }

        throw new \RuntimeException('Unbekanntes Verschlüsselungsformat.');
    }
}
