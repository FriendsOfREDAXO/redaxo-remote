<?php

require __DIR__ . '/../src/bootstrap.php';

use RedaxoRemote\Http;
use RedaxoRemote\Instance;
use RedaxoRemote\InstanceStore;
use RedaxoRemote\ProxyClient;
use RedaxoRemote\Session;

Session::requireAuthOrExit();
Session::checkCsrfOrExit();

$method = Http::method();
$action = $_GET['action'] ?? '';

function rr_public_instances(): array
{
    return array_map(static fn (Instance $i) => $i->toPublicArray(), InstanceStore::all());
}

switch (true) {
    case 'GET' === $method && 'me' === $action:
        Http::json(['authed' => true]);
        break;

    case 'GET' === $method && 'instances.list' === $action:
        Http::json([
            'instances' => rr_public_instances(),
            'active_id' => Session::activeInstanceId(),
        ]);
        break;

    case 'POST' === $method && 'instances.create' === $action:
        $body = Http::jsonBody();
        $name = trim((string) ($body['name'] ?? ''));
        $baseUrl = trim((string) ($body['base_url'] ?? ''));
        $token = trim((string) ($body['token'] ?? ''));
        if ('' === $name || '' === $baseUrl || '' === $token) {
            Http::json(['error' => 'name, base_url und token sind erforderlich'], 422);
        }
        if (!filter_var($baseUrl, FILTER_VALIDATE_URL)) {
            Http::json(['error' => 'base_url ist keine gültige URL'], 422);
        }
        $instance = InstanceStore::create($name, $baseUrl, $token, (string) ($body['notes'] ?? ''), (string) ($body['color'] ?? ''));
        Http::json(['instance' => $instance->toPublicArray()], 201);
        break;

    case 'PUT' === $method && 'instances.update' === $action:
        $id = (string) ($_GET['id'] ?? '');
        $body = Http::jsonBody();
        if (isset($body['base_url']) && '' !== $body['base_url'] && !filter_var($body['base_url'], FILTER_VALIDATE_URL)) {
            Http::json(['error' => 'base_url ist keine gültige URL'], 422);
        }
        $instance = InstanceStore::update($id, $body);
        if (null === $instance) {
            Http::json(['error' => 'not found'], 404);
        }
        Http::json(['instance' => $instance->toPublicArray()]);
        break;

    case 'DELETE' === $method && 'instances.delete' === $action:
        $id = (string) ($_GET['id'] ?? '');
        $ok = InstanceStore::delete($id);
        if (!$ok) {
            Http::json(['error' => 'not found'], 404);
        }
        if (Session::activeInstanceId() === $id) {
            Session::setActiveInstanceId(null);
        }
        Http::json(['deleted' => true]);
        break;

    case 'POST' === $method && 'instances.activate' === $action:
        $id = (string) ($_GET['id'] ?? '');
        $instance = InstanceStore::find($id);
        if (null === $instance) {
            Http::json(['error' => 'not found'], 404);
        }
        Session::setActiveInstanceId($id);
        Http::json(['active_id' => $id]);
        break;

    case 'POST' === $method && 'instances.test' === $action:
        $id = (string) ($_GET['id'] ?? '');
        $instance = InstanceStore::find($id);
        if (null === $instance) {
            Http::json(['error' => 'not found'], 404);
        }
        // ProxyClient streams the upstream response directly — exactly what
        // we want here too (status + body of GET /api/me passed straight through).
        ProxyClient::forward($instance, 'me', 'GET', ['format' => 'compact']);
        break;

    default:
        Http::json(['error' => 'unknown action'], 404);
}
