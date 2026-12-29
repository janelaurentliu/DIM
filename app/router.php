<?php
/* Router untuk server bawaan PHP (php -S localhost:8000 router.php).
   Menolak akses langsung ke folder data & konfigurasi; file lain dilayani apa adanya. */
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
if (preg_match('#^/(storage|database)(/|$)#i', $path)
    || preg_match('#^/api/(config|lib)\.php$#i', $path)
    || preg_match('#/\.|^/router\.php$#i', $path)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}
return false;
