<?php
/* =========================================================
   Pemasangan database kudakencana
   - CLI : php api/install.php
   - Web : http://localhost:8000/api/install.php (hanya dari komputer ini)
   PERINGATAN: database lama dengan nama yang sama akan DIHAPUS.
   ========================================================= */
declare(strict_types=1);
require __DIR__ . '/lib.php';

$cli = PHP_SAPI === 'cli';

if (!$cli) {
    $local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
    header('Content-Type: text/html; charset=utf-8');
    if (!$local) { http_response_code(403); exit('Instalasi hanya bisa dijalankan dari komputer server (localhost).'); }
}

function page(string $body): never {
    echo '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Instalasi Database</title>'
       . '<style>body{font-family:Segoe UI,system-ui,sans-serif;max-width:640px;margin:60px auto;padding:0 20px;color:#1d2433}'
       . 'code{background:#f1f3f7;padding:2px 6px;border-radius:4px}.ok{color:#1f8a4c}.err{color:#c0392b}'
       . 'button,a.btn{background:#13213c;color:#fff;border:0;padding:10px 18px;border-radius:8px;font:inherit;cursor:pointer;text-decoration:none;display:inline-block}</style></head><body>'
       . $body . '</body></html>';
    exit;
}

$target = htmlspecialchars(cfg('db_user') . '@' . cfg('db_host') . ':' . cfg('db_port') . ' / database ' . cfg('db_name'));

if (!$cli && ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_POST['confirm'] ?? '') !== 'ya')) {
    page("<h2>Instalasi Database PT Kuda Kencana</h2>
      <p>Server: <code>$target</code></p>
      <p>Skrip ini akan <b>menghapus</b> database <code>" . htmlspecialchars(cfg('db_name')) . "</code> bila sudah ada, lalu membuatnya ulang dari
      semua file <code>database/*.sql</code> secara berurutan (01, 02).</p>
      <form method='post'><input type='hidden' name='confirm' value='ya'><button>Pasang / reset database</button></form>");
}

try {
    run_install();
    $n = (int) connect()->query('SELECT COUNT(*) FROM Orders')->fetchColumn();
    $msg = "Database " . cfg('db_name') . " berhasil dipasang ($n order contoh). Password awal semua akun: " . cfg('default_password');
    if ($cli) { echo $msg . PHP_EOL; exit(0); }
    page("<h2 class='ok'>Berhasil</h2><p>" . htmlspecialchars($msg) . "</p><p><a class='btn' href='../index.html'>Buka aplikasi</a></p>");
} catch (Throwable $e) {
    $m = $e instanceof PDOException ? db_error_msg($e) : $e->getMessage();
    if ($cli) { fwrite(STDERR, 'GAGAL: ' . $m . PHP_EOL); exit(1); }
    page("<h2 class='err'>Gagal</h2><p>" . htmlspecialchars($m) . "</p><p>Periksa pengaturan di <code>api/config.php</code> dan pastikan MySQL sudah berjalan.</p>");
}
