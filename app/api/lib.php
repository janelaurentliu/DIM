<?php
/* =========================================================
   Pustaka backend PT Kuda Kencana
   Koneksi DB, sesi & hak akses, validasi (CHECK/UNIQUE/FK),
   dan aturan bisnis (kebijakan DP, jadwal bentrok, status).
   ========================================================= */
declare(strict_types=1);
date_default_timezone_set('Asia/Jakarta');

$GLOBALS['CFG'] = require __DIR__ . '/config.php';
function cfg(string $k) { return $GLOBALS['CFG'][$k]; }

class DbConnError extends RuntimeException {}

/* ---------- koneksi ---------- */
function connect(bool $withDb = true): PDO {
    $dsn = sprintf('mysql:host=%s;port=%d;charset=utf8mb4%s', cfg('db_host'), cfg('db_port'), $withDb ? ';dbname=' . cfg('db_name') : '');
    try {
        return new PDO($dsn, cfg('db_user'), cfg('db_pass'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        $code = (int) ($e->errorInfo[1] ?? $e->getCode());
        if ($code === 1049) throw new DbConnError('Database "' . cfg('db_name') . '" belum dipasang. Jalankan api/install.php terlebih dahulu.');
        if ($code === 1045) throw new DbConnError('Login MySQL ditolak. Periksa db_user / db_pass di api/config.php.');
        throw new DbConnError('Tidak dapat terhubung ke MySQL di ' . cfg('db_host') . ':' . cfg('db_port') . '. Pastikan MySQL sudah berjalan.');
    }
}
function db(): PDO {
    static $pdo = null;
    return $pdo ??= connect();
}
function rows(string $sql, array $p = []): array { $s = db()->prepare($sql); $s->execute($p); return $s->fetchAll(); }
function row(string $sql, array $p = []): ?array { return rows($sql, $p)[0] ?? null; }
function val(string $sql, array $p = []) { $s = db()->prepare($sql); $s->execute($p); return $s->fetchColumn(); }
function run(string $sql, array $p = []): int { $s = db()->prepare($sql); $s->execute($p); return $s->rowCount(); }
function tx(callable $fn) {
    db()->beginTransaction();
    try { $r = $fn(); db()->commit(); return $r; }
    catch (Throwable $e) { if (db()->inTransaction()) db()->rollBack(); throw $e; }
}

/* ---------- respons JSON ---------- */
function out(array $data, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(string $msg, int $code = 400): never { out(['error' => $msg, 'code' => $code], $code); }
function errs(array $e): never { out(['errs' => array_values($e)]); }
function input(): array {
    if (str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        $j = json_decode(file_get_contents('php://input') ?: '', true);
        return is_array($j) ? $j : [];
    }
    return $_POST;
}
function str($v): string { return is_scalar($v) ? trim((string) $v) : ''; }
function today(): string { return date('Y-m-d'); }
function is_date(string $s): bool { return (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) && checkdate((int) substr($s, 5, 2), (int) substr($s, 8, 2), (int) substr($s, 0, 4)); }
function days_incl(string $a, string $b): int { return (int) (new DateTime($a))->diff(new DateTime($b))->format('%r%a') + 1; }
function rp(int $n): string { return 'Rp' . number_format($n, 0, ',', '.'); }

function db_error_msg(PDOException $e): string {
    $code = (int) ($e->errorInfo[1] ?? 0);
    return match ($code) {
        1062 => 'Data duplikat: nilai tersebut sudah terdaftar (UNIQUE).',
        1451 => 'Tidak bisa dihapus: data masih dirujuk tabel lain (ON DELETE RESTRICT).',
        1452 => 'Data referensi tidak ditemukan (FOREIGN KEY).',
        4025, 3819 => 'Data melanggar CHECK constraint basis data: ' . ($e->errorInfo[2] ?? ''),
        default => 'Kesalahan basis data: ' . ($e->errorInfo[2] ?? $e->getMessage()),
    };
}

/* ---------- sesi & hak akses ---------- */
const ROLE_BY_KAT = ['KS01' => 'operasional', 'KS02' => 'cs', 'KS03' => 'finance', 'KS04' => 'marketing', 'KS05' => 'manajemen'];

function start_session(): void {
    session_name('KKSESS');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}
function user(): ?array {
    $u = $_SESSION['user'] ?? null;
    if (!$u) return null;
    if ($u['type'] === 'klien') {
        if (!row('SELECT idKlien FROM Klien WHERE idKlien = ?', [$u['id']])) return null;
        $u['role'] = 'klien';
    } elseif ($u['type'] === 'driver') {
        if (!row('SELECT idDriver FROM Driver WHERE idDriver = ?', [$u['id']])) return null;
        $u['role'] = 'driver';
    } else {
        $s = row('SELECT idKategoriStaff FROM Staff WHERE idStaff = ?', [$u['id']]);
        if (!$s) return null;
        $u['role'] = ROLE_BY_KAT[$s['idKategoriStaff']] ?? 'marketing';
    }
    return $u;
}
function need(string ...$roles): array {
    $u = user();
    if (!$u) fail('Sesi berakhir, silakan login kembali.', 401);
    if ($roles && !in_array($u['role'], $roles, true)) fail('Anda tidak memiliki akses untuk aksi ini.', 403);
    return $u;
}

/* ---------- format ID ---------- */
const IDCFG = [
    'kategoriStaff'  => ['table' => 'KategoriStaff',  'pk' => 'idKategoriStaff',  'prefix' => 'KS',  'digits' => 2],
    'staff'          => ['table' => 'Staff',          'pk' => 'idStaff',          'prefix' => 'STF', 'digits' => 3],
    'klien'          => ['table' => 'Klien',          'pk' => 'idKlien',          'prefix' => 'KLN', 'digits' => 4],
    'jenisLayanan'   => ['table' => 'JenisLayanan',   'pk' => 'idJenisLayanan',   'prefix' => 'JNS', 'digits' => 1],
    'driver'         => ['table' => 'Driver',         'pk' => 'idDriver',         'prefix' => 'DRV', 'digits' => 3],
    'kategoriArmada' => ['table' => 'KategoriArmada', 'pk' => 'idKategoriArmada', 'prefix' => 'KAT', 'digits' => 2],
    'armada'         => ['table' => 'Armada',         'pk' => 'idArmada',         'prefix' => 'ARM', 'digits' => 3],
    'orders'         => ['table' => 'Orders',         'pk' => 'idOrder',          'prefix' => 'ORD', 'digits' => 4, 'monthly' => true],
    'payment'        => ['table' => 'Payment',        'pk' => 'idPayment',        'prefix' => 'PAY', 'digits' => 4, 'monthly' => true],
    'klaim'          => ['table' => 'KlaimAsuransi',  'pk' => 'idKlaim',          'prefix' => 'KLM', 'digits' => 4, 'monthly' => true],
];
/* tabel akun login: tipe sesi => [tabel, primary key] */
const ACCOUNT = ['klien' => ['Klien', 'idKlien'], 'staff' => ['Staff', 'idStaff'], 'driver' => ['Driver', 'idDriver']];
function next_id(string $t): string {
    $c = IDCFG[$t];
    $base = $c['prefix'] . (!empty($c['monthly']) ? date('ym') : '');
    $len = strlen($base) + $c['digits'];
    $max = (int) val("SELECT COALESCE(MAX(CAST(SUBSTRING({$c['pk']}, ?) AS UNSIGNED)), 0) FROM {$c['table']}
                      WHERE {$c['pk']} LIKE ? AND CHAR_LENGTH({$c['pk']}) = ? FOR UPDATE", [strlen($base) + 1, $base . '%', $len]);
    if ($max + 1 >= 10 ** $c['digits']) throw new RuntimeException("Kapasitas ID $base sudah penuh");
    return $base . str_pad((string) ($max + 1), $c['digits'], '0', STR_PAD_LEFT);
}

/* ---------- skema tabel master (sama dengan constraint DDL) ---------- */
const RX = [
    'hp'         => ['/^08[0-9]{8,13}$/', 'harus diawali 08, 10-15 digit'],
    'telpKlien'  => ['/^0[0-9]{8,14}$/', 'harus diawali 0, 9-15 digit'],
    'email'      => ['/^[^@\s]+@[^@\s]+\.[^@\s]+$/', 'formatnya tidak valid'],
    'emailStaff' => ['/^[^@\s]+@kudakencana\.com$/', 'harus berakhiran @kudakencana.com'],
    'noPol'      => ['/^[A-Z]{1,2} [0-9]{1,4} [A-Z]{1,3}$/', 'harus berpola plat Indonesia, mis. B 1234 ABC'],
    'vin'        => ['/^[A-HJ-NPR-Z0-9]{17}$/', 'harus 17 karakter alfanumerik tanpa huruf I, O, Q'],
];
const ENUM = [
    'jabatan' => ['Staff', 'Manager'],
    'statusKetersediaan' => ['Ready', 'Booked', 'In Use', 'Maintenance'],
    'metodeBayar' => ['Bank Transfer', 'Virtual Account', 'QRIS', 'Cash', 'Credit Card'],
    'jenisPembayaran' => ['DP', 'Cicilan', 'Pelunasan', 'Full'],
    'jenisKejadian' => ['Kecelakaan', 'Kerusakan Armada', 'Kehilangan Barang', 'Bencana Alam', 'Lainnya'],
    'statusKlaim' => ['Diajukan', 'Diproses', 'Disetujui', 'Ditolak'],
];
function master_schema(): array {
    return [
        'kategoriStaff' => ['label' => 'Kategori Staff', 'fields' => [
            ['k' => 'namaKategori', 'label' => 'Nama Divisi', 'req' => 1, 'max' => 50, 'unique' => 1],
            ['k' => 'deskripsiJobdesc', 'label' => 'Deskripsi Jobdesc', 'max' => 255],
        ]],
        'staff' => ['label' => 'Staff', 'fields' => [
            ['k' => 'idKategoriStaff', 'label' => 'Divisi', 'req' => 1, 'ref' => 'kategoriStaff'],
            ['k' => 'namaStaff', 'label' => 'Nama Staff', 'req' => 1, 'max' => 100],
            ['k' => 'jabatan', 'label' => 'Jabatan', 'req' => 1, 'opts' => ENUM['jabatan']],
            ['k' => 'email', 'label' => 'Email', 'req' => 1, 'max' => 100, 'unique' => 1, 'lower' => 1, 'rx' => 'emailStaff'],
            ['k' => 'noTelp', 'label' => 'No. HP', 'req' => 1, 'max' => 15, 'rx' => 'hp'],
        ]],
        'klien' => ['label' => 'Klien', 'fields' => [
            ['k' => 'namaKlien', 'label' => 'Nama Penanggung Jawab', 'req' => 1, 'max' => 100],
            ['k' => 'namaPerusahaan', 'label' => 'Nama Perusahaan', 'req' => 1, 'max' => 100],
            ['k' => 'noTelp', 'label' => 'No. Telepon (kantor/HP)', 'req' => 1, 'max' => 15, 'rx' => 'telpKlien'],
            ['k' => 'email', 'label' => 'Email', 'req' => 1, 'max' => 100, 'unique' => 1, 'lower' => 1, 'rx' => 'email'],
            ['k' => 'alamat', 'label' => 'Alamat', 'req' => 1, 'max' => 150],
        ]],
        'jenisLayanan' => ['label' => 'Jenis Layanan', 'fields' => [
            ['k' => 'namaJenisLayanan', 'label' => 'Nama Layanan', 'req' => 1, 'max' => 50, 'unique' => 1],
        ]],
        'kategoriArmada' => ['label' => 'Kategori Armada', 'fields' => [
            ['k' => 'namaKategoriArmada', 'label' => 'Nama Kategori', 'req' => 1, 'max' => 50, 'unique' => 1],
            ['k' => 'deskripsi', 'label' => 'Deskripsi', 'max' => 255],
        ]],
        'armada' => ['label' => 'Armada', 'fields' => [
            ['k' => 'idKategoriArmada', 'label' => 'Kategori', 'req' => 1, 'ref' => 'kategoriArmada'],
            ['k' => 'namaArmada', 'label' => 'Nama/Merek Unit', 'req' => 1, 'max' => 100],
            ['k' => 'noPolisi', 'label' => 'No. Polisi', 'req' => 1, 'max' => 11, 'unique' => 1, 'upper' => 1, 'rx' => 'noPol'],
            ['k' => 'nomorRangka', 'label' => 'Nomor Rangka (VIN)', 'req' => 1, 'max' => 17, 'unique' => 1, 'upper' => 1, 'rx' => 'vin'],
            ['k' => 'tahunPembuatan', 'label' => 'Tahun Pembuatan', 'req' => 1, 'int' => 1, 'min' => 2000, 'maxv' => (int) date('Y') + 1],
            ['k' => 'fotoArmada', 'label' => 'Path/URL Foto', 'max' => 255],
            ['k' => 'priceArmada', 'label' => 'Tarif per Hari (Rp)', 'req' => 1, 'int' => 1, 'min' => 1, 'maxv' => 999999999999],
            ['k' => 'statusKetersediaan', 'label' => 'Status', 'req' => 1, 'opts' => ENUM['statusKetersediaan'], 'def' => 'Ready'],
        ]],
        'driver' => ['label' => 'Driver', 'fields' => [
            ['k' => 'namaDriver', 'label' => 'Nama Driver', 'req' => 1, 'max' => 100],
            ['k' => 'noTelpDriver', 'label' => 'No. HP', 'req' => 1, 'max' => 15, 'rx' => 'hp'],
            ['k' => 'email', 'label' => 'Email login', 'req' => 1, 'max' => 100, 'unique' => 1, 'lower' => 1, 'rx' => 'email'],
        ]],
    ];
}
/* tabel anak yang merujuk (ON DELETE RESTRICT) */
const REFS = [
    'kategoriStaff'  => [['Staff', 'idKategoriStaff']],
    'staff'          => [['Orders', 'idStaff'], ['KlaimAsuransi', 'idStaff'], ['PengingatPembayaran', 'idStaff']],
    'klien'          => [['Orders', 'idKlien']],
    'jenisLayanan'   => [['Orders', 'idJenisLayanan']],
    'kategoriArmada' => [['Armada', 'idKategoriArmada'], ['PermintaanArmada', 'idKategoriArmada']],
    'armada'         => [['DetailOrder', 'idArmada'], ['KlaimAsuransi', 'idArmada']],
    'driver'         => [['DetailOrder', 'idDriver'], ['KlaimAsuransi', 'idDriver']],
];

/** Membersihkan & memvalidasi baris. Mengembalikan [data bersih, daftar error]. */
function validate_row(string $t, array $in, ?string $origId): array {
    $c = IDCFG[$t];
    $clean = []; $e = [];
    foreach (master_schema()[$t]['fields'] as $f) {
        $raw = $in[$f['k']] ?? null;
        $v = is_scalar($raw) ? trim((string) $raw) : '';
        if (!empty($f['upper'])) $v = strtoupper($v);
        if (!empty($f['lower'])) $v = strtolower($v);
        if ($v === '' && !empty($f['def'])) $v = $f['def'];
        if ($v === '') {
            if (!empty($f['req'])) $e[] = "{$f['label']} wajib diisi";
            $clean[$f['k']] = null;
            continue;
        }
        if (!empty($f['max']) && mb_strlen($v) > $f['max']) $e[] = "{$f['label']} maksimal {$f['max']} karakter";
        if (!empty($f['rx']) && !preg_match(RX[$f['rx']][0], $v)) $e[] = "{$f['label']} " . RX[$f['rx']][1];
        if (!empty($f['int'])) {
            if (!preg_match('/^\d+$/', $v)) { $e[] = "{$f['label']} harus bilangan bulat"; continue; }
            $v = (int) $v;
            if (isset($f['min']) && $v < $f['min']) $e[] = "{$f['label']} minimal {$f['min']}";
            if (isset($f['maxv']) && $v > $f['maxv']) $e[] = "{$f['label']} maksimal {$f['maxv']}";
        }
        if (!empty($f['opts']) && !in_array($v, $f['opts'], true)) $e[] = "{$f['label']} tidak valid";
        if (!empty($f['ref'])) {
            $r = IDCFG[$f['ref']];
            if (!val("SELECT COUNT(*) FROM {$r['table']} WHERE {$r['pk']} = ?", [$v])) $e[] = "{$f['label']} tidak ditemukan";
        }
        if (!empty($f['unique']) && val("SELECT COUNT(*) FROM {$c['table']} WHERE {$f['k']} = ? AND {$c['pk']} <> ?", [$v, $origId ?? '']))
            $e[] = "{$f['label']} \"$v\" sudah terdaftar";
        $clean[$f['k']] = $v;
    }
    return [$clean, $e];
}
function insert_row(string $table, array $data): void {
    $cols = array_keys($data);
    run("INSERT INTO $table (" . implode(', ', $cols) . ') VALUES (' . implode(', ', array_fill(0, count($cols), '?')) . ')', array_values($data));
}
function update_row(string $table, string $pk, string $id, array $data): void {
    $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($data)));
    run("UPDATE $table SET $set WHERE $pk = ?", [...array_values($data), $id]);
}

/* ---------- unggahan file ----------
   Mengembalikan [ekstensi|null, error|null]. Tipe dicek dari isi file, bukan dari nama file. */
function check_upload(?array $file, array $allowed, int $maxBytes, string $label): array {
    if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return [null, null];
    if ($file['error'] !== UPLOAD_ERR_OK) return [null, "Unggah $label gagal (kode {$file['error']})"];
    if ($file['size'] > $maxBytes) return [null, "Ukuran $label maksimal " . ($maxBytes / 1048576) . ' MB'];
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset($allowed[$mime])) return [null, ucfirst($label) . ' harus berupa ' . strtoupper(implode(', ', array_unique($allowed)))];
    return [$allowed[$mime], null];
}

/* ---------- aturan bisnis ---------- */
function order_row(string $id): ?array { return row('SELECT * FROM Orders WHERE idOrder = ?', [$id]); }
function lama(array $o): int { return days_incl($o['tglMulaiSewa'], $o['tglSelesaiSewa']); }
function pay_sum(string $id, string $status = 'Berhasil'): int {
    return (int) val('SELECT COALESCE(SUM(jumlahBayar), 0) FROM Payment WHERE idOrder = ? AND statusPembayaran = ?', [$id, $status]);
}
function min_price(string $kat): int { return (int) (val('SELECT MIN(priceArmada) FROM Armada WHERE idKategoriArmada = ?', [$kat]) ?: 0); }
/* Unit kategori yang masih bisa dipesan pada rentang tanggal:
   unit bukan Maintenance yang tidak bentrok jadwal, dikurangi permintaan order lain
   (Pending/Confirmed, tanggal bertumpukan) yang belum dialokasikan unitnya. */
function free_units(string $kat, string $s, string $e): int {
    $free = (int) val("SELECT COUNT(*) FROM Armada a WHERE a.idKategoriArmada = ? AND a.statusKetersediaan <> 'Maintenance'
                         AND NOT EXISTS (SELECT 1 FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder
                                         WHERE d.idArmada = a.idArmada AND o.statusOrder <> 'Canceled'
                                           AND o.tglMulaiSewa <= ? AND o.tglSelesaiSewa >= ?)", [$kat, $e, $s]);
    return max(0, $free - reserved_units($kat, $s, $e));
}
function reserved_units(string $kat, string $s, string $e): int {
    return (int) val("SELECT COALESCE(SUM(GREATEST(CAST(r.jumlah AS SIGNED) - (SELECT COUNT(*) FROM DetailOrder d JOIN Armada a ON a.idArmada = d.idArmada
                                                                          WHERE d.idOrder = r.idOrder AND a.idKategoriArmada = r.idKategoriArmada), 0)), 0)
                      FROM PermintaanArmada r JOIN Orders o ON o.idOrder = r.idOrder
                      WHERE r.idKategoriArmada = ? AND o.statusOrder IN ('Pending', 'Confirmed')
                        AND o.tglMulaiSewa <= ? AND o.tglSelesaiSewa >= ?", [$kat, $e, $s]);
}
function estimate(array $items, string $s, string $e): int {
    $n = days_incl($s, $e); $t = 0;
    foreach ($items as $it) $t += min_price($it['idKategoriArmada']) * (int) $it['jumlah'] * $n;
    return $t;
}
/** Apakah armada/driver sudah dipakai order lain (tidak Canceled) yang jadwalnya beririsan? */
function busy(string $field, string $id, string $s, string $e, string $exclude): bool {
    $col = $field === 'idArmada' ? 'd.idArmada' : 'd.idDriver';
    return (int) val("SELECT COUNT(*) FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder
                      WHERE $col = ? AND o.statusOrder <> 'Canceled' AND o.idOrder <> ?
                        AND o.tglMulaiSewa <= ? AND o.tglSelesaiSewa >= ?", [$id, $exclude, $e, $s]) > 0;
}
function recalc_total(string $id): void {
    $o = order_row($id);
    $sum = (int) val('SELECT COALESCE(SUM(jumlahUnit * hargaSatuan), 0) FROM DetailOrder WHERE idOrder = ?', [$id]);
    if ($sum > 0) $total = $sum * lama($o);
    else {
        $rq = rows('SELECT idKategoriArmada, jumlah FROM PermintaanArmada WHERE idOrder = ?', [$id]);
        if (!$rq) return;
        $total = estimate($rq, $o['tglMulaiSewa'], $o['tglSelesaiSewa']);
    }
    if ($total > 0) run('UPDATE Orders SET totalPrice = ? WHERE idOrder = ?', [$total, $id]);
}
function sync_armada(string $idA): void {
    $a = row('SELECT statusKetersediaan FROM Armada WHERE idArmada = ?', [$idA]);
    if (!$a) return;
    $st = array_column(rows("SELECT DISTINCT o.statusOrder FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder
                             WHERE d.idArmada = ? AND o.statusOrder IN ('Pending','Confirmed','In-Progress')", [$idA]), 'statusOrder');
    if (in_array('In-Progress', $st, true)) $new = 'In Use';
    elseif ($a['statusKetersediaan'] === 'Maintenance') return;
    else $new = $st ? 'Booked' : 'Ready';
    run('UPDATE Armada SET statusKetersediaan = ? WHERE idArmada = ?', [$new, $idA]);
}
function sync_driver(string $idD): void {
    $dr = row('SELECT statusPenugasan FROM Driver WHERE idDriver = ?', [$idD]);
    if (!$dr) return;
    $asg = rows("SELECT o.statusOrder, o.tglMulaiSewa, o.tglSelesaiSewa FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder
                 WHERE d.idDriver = ? AND o.statusOrder <> 'Canceled'", [$idD]);
    $pick = function (array $statuses, string $sortCol, bool $desc) use ($asg) {
        $l = array_values(array_filter($asg, fn($o) => in_array($o['statusOrder'], $statuses, true)));
        usort($l, fn($a, $b) => $desc ? strcmp($b[$sortCol], $a[$sortCol]) : strcmp($a[$sortCol], $b[$sortCol]));
        return $l[0] ?? null;
    };
    $set = fn(?array $o, string $st) => run('UPDATE Driver SET tanggalMulaiPenugasan = ?, tanggalSelesaiPenugasan = ?, statusPenugasan = ? WHERE idDriver = ?',
        [$o['tglMulaiSewa'] ?? null, $o['tglSelesaiSewa'] ?? null, $st, $idD]);
    if ($o = $pick(['In-Progress'], 'tglMulaiSewa', false)) $set($o, 'On-The-Road');
    elseif ($o = $pick(['Pending', 'Confirmed'], 'tglMulaiSewa', false)) $set($o, 'Assigned');
    elseif ($o = $pick(['Completed'], 'tglSelesaiSewa', true)) $set($o, 'Completed');
    elseif ($dr['statusPenugasan'] !== 'Completed') $set(null, 'Available');
}
function sync_order(string $id): void {
    foreach (rows('SELECT idArmada, idDriver FROM DetailOrder WHERE idOrder = ?', [$id]) as $d) {
        sync_armada($d['idArmada']); sync_driver($d['idDriver']);
    }
}
/* ---------- skema pembayaran & cicilan ---------- */
const SKEMA = ['Full', 'DP', 'Cicilan 3x', 'Cicilan 6x'];
function tenor(?string $s): int { return $s === 'Cicilan 6x' ? 6 : ($s === 'Cicilan 3x' ? 3 : 0); }
/* Skema tersimpan; order lama tanpa baris SkemaPembayaran ditebak dari pembayarannya */
function skema_of(string $id): ?array {
    if ($s = row('SELECT idOrder, skema, nominalAwal FROM SkemaPembayaran WHERE idOrder = ?', [$id])) { $s['nominalAwal'] = (int) $s['nominalAwal']; return $s; }
    $j = array_column(rows("SELECT jenisPembayaran FROM Payment WHERE idOrder = ? AND statusPembayaran <> 'Ditolak'", [$id]), 'jenisPembayaran');
    if (!$j) return null;
    return ['idOrder' => $id, 'skema' => in_array('Full', $j, true) ? 'Full' : 'DP', 'nominalAwal' => 0];
}
/* Pembagian cicilan order: sisa setelah DP (totalPrice - nominalAwal) dibagi tenor */
function plan_of(array $o, ?array $sk): array {
    $n = tenor($sk['skema'] ?? null);
    return $n ? angsuran(max(0, (int) $o['totalPrice'] - $sk['nominalAwal']), $n) : [];
}
/* Pembagian cicilan tanpa bunga & tanpa jatuh tempo: dibagi rata, dibulatkan ke atas ke ribuan, pembayaran terakhir = sisanya */
function angsuran(int $total, int $n): array {
    $base = (int) (ceil($total / $n / 1000) * 1000);
    if ($base * ($n - 1) >= $total) $base = intdiv($total, $n);
    $out = [];
    for ($i = 0; $i < $n; $i++) $out[] = ['ke' => $i + 1, 'jumlah' => $i < $n - 1 ? $base : $total - $base * ($n - 1)];
    return $out;
}
/* Sisa angsuran yang sedang berjalan setelah $covered rupiah terbayar ($offset = DP sebelum cicilan) */
function next_angsuran(array $plan, int $covered, int $offset = 0): int {
    $cum = $offset;
    foreach ($plan as $a) { $cum += $a['jumlah']; if ($cum > $covered) return $cum - $covered; }
    return 0;
}

/* Kebijakan DP: order boleh Confirmed bila pembayaran terverifikasi >= 50% total */
function can_confirm(array $o): ?string {
    if ($o['statusOrder'] !== 'Pending') return 'Hanya order Pending yang dapat dikonfirmasi.';
    $p = pay_sum($o['idOrder']);
    $need = (int) ceil((int) $o['totalPrice'] * 0.5);
    return $p < $need ? 'DP terverifikasi ' . rp($p) . ' belum mencapai 50% (' . rp($need) . ').' : null;
}
function can_depart(array $o): ?string {
    if ($o['statusOrder'] !== 'Confirmed') return 'Order harus berstatus Confirmed.';
    if (!val('SELECT COUNT(*) FROM DetailOrder WHERE idOrder = ?', [$o['idOrder']])) return 'Belum ada armada & driver yang dialokasikan.';
    return null;
}

/* ---------- pemasangan / reset database ---------- */
function run_sql_file(PDO $pdo, string $path): void {
    $sql = preg_replace('/^\s*--.*$/m', '', file_get_contents($path));
    foreach (preg_split('/;\s*(\r?\n|$)/', $sql) as $stmt) {
        if (trim($stmt) !== '') $pdo->exec($stmt);
    }
}
function run_install(): void {
    $name = cfg('db_name');
    if (!preg_match('/^[A-Za-z0-9_]+$/', $name)) throw new RuntimeException('Nama database di config.php tidak valid.');
    $pdo = connect(false);
    $pdo->exec("DROP DATABASE IF EXISTS `$name`");
    $pdo->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4");
    $pdo->exec("USE `$name`");
    $files = glob(__DIR__ . '/../database/*.sql');
    sort($files);
    foreach ($files as $f) run_sql_file($pdo, $f);
    foreach ([cfg('upload_dir'), cfg('klaim_dir')] as $dir)
        foreach (glob($dir . '/*.{jpg,jpeg,png,webp,pdf}', GLOB_BRACE) ?: [] as $f) @unlink($f);
}
