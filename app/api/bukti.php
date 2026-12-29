<?php
/* Menampilkan file bukti:
   - ?id=PAY...    bukti pembayaran : klien pemilik order, Finance, CS, Manajemen
   - ?klaim=KLM... bukti kejadian   : driver pengaju klaim, Operasional, Finance, Manajemen */
declare(strict_types=1);
require __DIR__ . '/lib.php';
start_session();
try {
    $u = need();
    if (isset($_GET['klaim'])) {
        $k = row('SELECT k.buktiKejadian, k.idDriver FROM KlaimAsuransi k WHERE k.idKlaim = ?', [(string) $_GET['klaim']]);
        if (!$k || ($u['role'] === 'driver' && $k['idDriver'] !== $u['id'])) fail('Bukti tidak ditemukan.', 404);
        if ($u['role'] !== 'driver' && !in_array($u['role'], ['operasional', 'finance', 'manajemen'], true)) fail('Anda tidak memiliki akses.', 403);
        [$rel, $folder, $dir] = [(string) $k['buktiKejadian'], 'klaim', cfg('klaim_dir')];
    } else {
        $p = row('SELECT p.buktiPembayaran, o.idKlien FROM Payment p JOIN Orders o ON o.idOrder = p.idOrder WHERE p.idPayment = ?', [(string) ($_GET['id'] ?? '')]);
        if (!$p || ($u['role'] === 'klien' && $p['idKlien'] !== $u['id'])) fail('Bukti tidak ditemukan.', 404);
        if ($u['role'] !== 'klien' && !in_array($u['role'], ['finance', 'cs', 'manajemen'], true)) fail('Anda tidak memiliki akses.', 403);
        [$rel, $folder, $dir] = [(string) $p['buktiPembayaran'], 'bukti', cfg('upload_dir')];
    }
    if (!preg_match('#^storage/' . $folder . '/([a-z0-9]+\.(jpg|png|webp|pdf))$#', $rel, $m)) fail('File bukti tidak tersedia (data contoh).', 404);
    $path = realpath($dir . '/' . $m[1]);
    if (!$path || !is_file($path)) fail('File bukti tidak ditemukan di server.', 404);
    $types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'pdf' => 'application/pdf'];
    header('Content-Type: ' . $types[$m[2]]);
    header('Content-Length: ' . filesize($path));
    header('Content-Disposition: inline; filename="' . $m[1] . '"');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store');
    readfile($path);
} catch (DbConnError $e) {
    fail($e->getMessage(), 503);
}
