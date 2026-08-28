<?php

require __DIR__ . '/src/bootstrap.php';

use RedaxoRemote\Config;
use RedaxoRemote\Session;

if ('POST' !== $_SERVER['REQUEST_METHOD']) {
    header('Location: index.php');
    exit;
}

if (Session::isLocked()) {
    header('Location: index.php?error=locked');
    exit;
}

try {
    $hash = Config::passwordHash();
} catch (\RuntimeException $e) {
    header('Location: index.php?error=setup');
    exit;
}

$password = (string) ($_POST['password'] ?? '');

if ('' !== $password && password_verify($password, $hash)) {
    Session::login();
    header('Location: index.php');
    exit;
}

Session::registerFailedLogin();
header('Location: index.php?error=1');
