<?php

require __DIR__ . '/../src/bootstrap.php';

use RedaxoRemote\Http;
use RedaxoRemote\InstanceStore;
use RedaxoRemote\ProxyClient;
use RedaxoRemote\Session;

Session::requireAuthOrExit();
Session::checkCsrfOrExit();

$path = (string) ($_GET['path'] ?? '');
if ('' === $path) {
    Http::json(['error' => 'missing path'], 400);
}

$activeId = Session::activeInstanceId();
if (null === $activeId) {
    Http::json(['error' => 'no active instance selected'], 400);
}

$instance = InstanceStore::find($activeId);
if (null === $instance) {
    Http::json(['error' => 'active instance no longer exists'], 400);
}

$query = $_GET;
unset($query['path']);

ProxyClient::forward($instance, $path, Http::method(), $query);
