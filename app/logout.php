<?php

require __DIR__ . '/src/bootstrap.php';

RedaxoRemote\Session::logout();
header('Location: index.php');
