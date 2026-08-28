<?php

namespace RedaxoRemote;

/**
 * Server-to-server forwarder to a managed REDAXO instance's /api/* routes.
 * Solves CORS/mixed-content entirely (this is not a browser request) and
 * keeps the instance's Bearer token off the client.
 */
class ProxyClient
{
    /**
     * Forwards the current request to $instance's API and streams the
     * upstream response (status, headers, body) straight to php://output.
     */
    public static function forward(Instance $instance, string $path, string $method, array $query): void
    {
        $url = self::buildUrl($instance->baseUrl, $path, $query);

        $ch = curl_init($url);
        $headers = [
            'Authorization: Bearer ' . $instance->token,
            'Accept: application/json',
        ];

        $contentType = Http::contentType();
        $infile = null;

        if ('multipart/form-data' === self::baseContentType($contentType)) {
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
            curl_setopt($ch, CURLOPT_POSTFIELDS, self::buildMultipart($_POST, $_FILES));
            // Let cURL set its own multipart Content-Type (with boundary).
        } elseif ('application/octet-stream' === self::baseContentType($contentType)) {
            $infile = fopen('php://input', 'rb');
            $size = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
            curl_setopt($ch, CURLOPT_UPLOAD, true);
            curl_setopt($ch, CURLOPT_INFILE, $infile);
            curl_setopt($ch, CURLOPT_INFILESIZE, $size);
            if ('PUT' !== $method) {
                // CURLOPT_UPLOAD always issues PUT at the wire level; if the
                // caller asked for POST we still need PUT semantics here, so
                // the frontend contract requires chunk uploads to use PUT.
                curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
            }
            $headers[] = 'Content-Type: application/octet-stream';
        } else {
            $body = Http::rawBody();
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
            if ('' !== $body) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
                $headers[] = 'Content-Type: application/json';
            }
        }

        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
        curl_setopt($ch, CURLOPT_TIMEOUT, 0);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, false);

        $responseHeaders = [];
        curl_setopt($ch, CURLOPT_HEADERFUNCTION, static function ($ch, $headerLine) use (&$responseHeaders) {
            $len = strlen($headerLine);
            $parts = explode(':', $headerLine, 2);
            if (2 === count($parts)) {
                $name = strtolower(trim($parts[0]));
                if (in_array($name, ['content-type', 'content-disposition', 'content-length'], true)) {
                    $responseHeaders[$name] = trim($parts[1]);
                }
            }
            return $len;
        });

        $bodyStarted = false;
        curl_setopt($ch, CURLOPT_WRITEFUNCTION, static function ($ch, $chunk) use (&$bodyStarted, &$responseHeaders) {
            if (!$bodyStarted) {
                $bodyStarted = true;
                $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
                http_response_code($status > 0 ? $status : 502);
                foreach (['content-type', 'content-disposition'] as $name) {
                    if (isset($responseHeaders[$name])) {
                        header(ucwords($name, '-') . ': ' . $responseHeaders[$name]);
                    }
                }
            }
            echo $chunk;
            return strlen($chunk);
        });

        $ok = curl_exec($ch);
        $error = curl_error($ch);
        curl_close($ch);
        if (null !== $infile) {
            fclose($infile);
        }

        if (false === $ok && !$bodyStarted) {
            Http::json(['error' => 'instance unreachable: ' . $error], 502);
        }
    }

    private static function buildUrl(string $baseUrl, string $path, array $query): string
    {
        $url = rtrim($baseUrl, '/') . '/api/' . ltrim($path, '/');
        if ([] !== $query) {
            $url .= '?' . http_build_query($query);
        }
        return $url;
    }

    private static function baseContentType(string $contentType): string
    {
        $parts = explode(';', $contentType, 2);
        return strtolower(trim($parts[0]));
    }

    /**
     * Rebuilds a multipart body from already-parsed $_POST/$_FILES so PHP's
     * own multipart parser (which already streamed uploads to disk) does
     * the work — we never buffer file contents in memory here.
     */
    private static function buildMultipart(array $post, array $files): array
    {
        $fields = [];
        foreach ($post as $key => $value) {
            $fields[$key] = (string) $value;
        }
        foreach ($files as $key => $file) {
            if (UPLOAD_ERR_OK !== ($file['error'] ?? UPLOAD_ERR_NO_FILE)) {
                continue;
            }
            $fields[$key] = new \CURLFile($file['tmp_name'], $file['type'] ?: 'application/octet-stream', $file['name']);
        }
        return $fields;
    }
}
