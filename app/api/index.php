<?php
/* =========================================================
   API PT Kuda Kencana  ->  api/index.php?a=<aksi>
   GET : me, state
   POST: login, register, logout, password, save, delete,
         order_create, order_action, detail_add, detail_remove,
         payment_add, payment_status, armada_maintenance,
         klaim_add, klaim_status, pengingat_add, pengingat_read
   ========================================================= */
declare(strict_types=1);
require __DIR__ . '/lib.php';

/* =========================================================
   AUTENTIKASI
   ========================================================= */
function public_user(array $u): array { return ['type' => $u['type'], 'id' => $u['id'], 'role' => $u['role']]; }

function act_me(array $in): never {
    $u = user();
    out(['user' => $u ? public_user($u) : null]);
}

function act_login(array $in): never {
    $type = str($in['type'] ?? '');
    $email = strtolower(str($in['email'] ?? ''));
    $pass = (string) ($in['password'] ?? '');
    if (!isset(ACCOUNT[$type])) fail('Tipe akun tidak valid.');
    if ($email === '' || $pass === '') errs(['Email dan password wajib diisi']);
    [$table, $pk] = ACCOUNT[$type];
    $r = row("SELECT $pk AS id, password FROM $table WHERE email = ?", [$email]);
    if (!$r || !$r['password'] || !password_verify($pass, $r['password'])) {
        usleep(400000); // memperlambat tebakan password
        errs(['Email atau password salah']);
    }
    session_regenerate_id(true);
    $_SESSION['user'] = ['type' => $type, 'id' => $r['id']];
    out(['ok' => true, 'user' => public_user(user())]);
}

function check_password(string $p, string $k): array {
    $e = [];
    if (strlen($p) < 8) $e[] = 'Password minimal 8 karakter';
    if (strlen($p) > 72) $e[] = 'Password maksimal 72 karakter';
    if ($p !== $k) $e[] = 'Konfirmasi password tidak sama';
    return $e;
}

function act_register(array $in): never {
    [$data, $e] = validate_row('klien', $in['row'] ?? [], null);
    $pass = (string) ($in['password'] ?? '');
    $e = [...$e, ...check_password($pass, (string) ($in['konfirmasi'] ?? ''))];
    if ($e) errs($e);
    $id = tx(function () use ($data, $pass) {
        $id = next_id('klien');
        insert_row('Klien', ['idKlien' => $id, ...$data, 'password' => password_hash($pass, PASSWORD_BCRYPT)]);
        return $id;
    });
    session_regenerate_id(true);
    $_SESSION['user'] = ['type' => 'klien', 'id' => $id];
    out(['ok' => true, 'user' => public_user(user()), 'id' => $id]);
}

function act_logout(array $in): never {
    $_SESSION = [];
    session_destroy();
    out(['ok' => true]);
}

function act_password(array $in): never {
    $u = need();
    [$table, $pk] = ACCOUNT[$u['type']];
    $hash = val("SELECT password FROM $table WHERE $pk = ?", [$u['id']]);
    $e = [];
    if (!$hash || !password_verify((string) ($in['lama'] ?? ''), $hash)) $e[] = 'Password lama salah';
    $e = [...$e, ...check_password((string) ($in['baru'] ?? ''), (string) ($in['konfirmasi'] ?? ''))];
    if ($e) errs($e);
    run("UPDATE $table SET password = ? WHERE $pk = ?", [password_hash((string) $in['baru'], PASSWORD_BCRYPT), $u['id']]);
    out(['ok' => true]);
}

/* =========================================================
   STATE: data yang boleh dilihat oleh pengguna yang login
   ========================================================= */
const COLS = [
    'kategoriStaff'  => 'SELECT idKategoriStaff, namaKategori, deskripsiJobdesc FROM KategoriStaff ORDER BY idKategoriStaff',
    'staff'          => 'SELECT idStaff, idKategoriStaff, namaStaff, jabatan, email, noTelp FROM Staff ORDER BY idStaff',
    'klien'          => 'SELECT idKlien, namaKlien, namaPerusahaan, noTelp, email, alamat FROM Klien ORDER BY idKlien',
    'jenisLayanan'   => 'SELECT idJenisLayanan, namaJenisLayanan FROM JenisLayanan ORDER BY idJenisLayanan',
    'driver'         => 'SELECT idDriver, namaDriver, noTelpDriver, email, tanggalMulaiPenugasan, tanggalSelesaiPenugasan, statusPenugasan FROM Driver ORDER BY idDriver',
    'kategoriArmada' => 'SELECT idKategoriArmada, namaKategoriArmada, deskripsi FROM KategoriArmada ORDER BY idKategoriArmada',
    'armada'         => 'SELECT idArmada, idKategoriArmada, namaArmada, noPolisi, nomorRangka, tahunPembuatan, fotoArmada, priceArmada, statusKetersediaan FROM Armada ORDER BY idArmada',
    'orders'         => 'SELECT idOrder, idStaff, idKlien, idJenisLayanan, tanggalOrder, lokasiTujuan, lokasiJemput, tglMulaiSewa, tglSelesaiSewa, totalPrice, statusOrder FROM Orders',
    'detailOrder'    => 'SELECT d.idDetail, d.idOrder, d.idArmada, d.idDriver, d.jumlahUnit, d.hargaSatuan FROM DetailOrder d',
    'payment'        => 'SELECT p.idPayment, p.idOrder, p.tanggalBayar, p.metodeBayar, p.jenisPembayaran, p.jumlahBayar, p.buktiPembayaran, p.statusPembayaran FROM Payment p',
    'requests'       => 'SELECT r.idOrder, r.idKategoriArmada, r.jumlah FROM PermintaanArmada r',
    'klaim'          => 'SELECT k.idKlaim, k.idArmada, k.idDriver, k.idStaff, k.tanggalKejadian, k.lokasiKejadian, k.jenisKejadian, k.kronologi, k.estimasiKerugian, k.buktiKejadian, k.tanggalPengajuan, k.statusKlaim, k.nilaiDisetujui, k.catatanStaff FROM KlaimAsuransi k',
    'skema'          => 'SELECT s.idOrder, s.skema, s.nominalAwal FROM SkemaPembayaran s',
    'pengingat'      => 'SELECT g.idPengingat, g.idOrder, g.idStaff, g.tanggalKirim, g.jatuhTempo, g.nominal, g.pesan, g.statusBaca FROM PengingatPembayaran g',
];
const INT_COLS = ['tahunPembuatan', 'priceArmada', 'totalPrice', 'idDetail', 'jumlahUnit', 'hargaSatuan', 'jumlahBayar', 'jumlah', 'estimasiKerugian', 'nilaiDisetujui', 'idPengingat', 'nominal', 'nominalAwal'];

function typed(array $rs): array {
    foreach ($rs as &$r) foreach (INT_COLS as $c) if (isset($r[$c])) $r[$c] = (int) $r[$c];
    return $rs;
}

/* Galeri katalog: dibaca langsung dari folder armanda/<namaKategoriArmada>/ (bukan tabel database) */
function foto_kategori(array $kategori): array {
    $out = [];
    foreach ($kategori as $k) {
        $nama = (string) $k['namaKategoriArmada'];
        if ($nama === '' || strpbrk($nama, '/\\') !== false || str_contains($nama, '..')) continue;
        $files = glob(__DIR__ . '/../armanda/' . $nama . '/*.{jpg,jpeg,png,webp}', GLOB_BRACE) ?: [];
        natsort($files);
        foreach ($files as $f) $out[] = ['idKategoriArmada' => $k['idKategoriArmada'], 'pathFoto' => 'armanda/' . $nama . '/' . basename($f)];
    }
    return $out;
}

function act_state(array $in): never {
    $u = need();
    $s = [];
    if ($u['role'] === 'driver') {
        // Driver hanya melihat tugasnya sendiri + klaim yang ia ajukan
        $id = $u['id'];
        $mine = 'SELECT idOrder FROM DetailOrder WHERE idDriver = ?';
        foreach (['kategoriStaff', 'staff', 'payment', 'requests', 'skema', 'pengingat'] as $k) $s[$k] = [];
        $s['driver'] = rows('SELECT idDriver, namaDriver, noTelpDriver, email, tanggalMulaiPenugasan, tanggalSelesaiPenugasan, statusPenugasan FROM Driver WHERE idDriver = ?', [$id]);
        $s['detailOrder'] = typed(rows(COLS['detailOrder'] . ' WHERE d.idDriver = ?', [$id]));
        $s['orders'] = typed(rows("SELECT idOrder, idKlien, idJenisLayanan, tanggalOrder, lokasiTujuan, lokasiJemput, tglMulaiSewa, tglSelesaiSewa, statusOrder FROM Orders WHERE idOrder IN ($mine)", [$id]));
        $s['klien'] = rows("SELECT idKlien, namaKlien, namaPerusahaan, noTelp FROM Klien WHERE idKlien IN (SELECT idKlien FROM Orders WHERE idOrder IN ($mine))", [$id]);
        $s['armada'] = typed(rows('SELECT idArmada, idKategoriArmada, namaArmada, noPolisi, tahunPembuatan, fotoArmada, statusKetersediaan FROM Armada WHERE idArmada IN (SELECT idArmada FROM DetailOrder WHERE idDriver = ?)', [$id]));
        $s['kategoriArmada'] = rows(COLS['kategoriArmada']);
        $s['jenisLayanan'] = rows(COLS['jenisLayanan']);
        $s['klaim'] = typed(rows(COLS['klaim'] . ' WHERE k.idDriver = ?', [$id]));
    } elseif ($u['role'] !== 'klien') {
        foreach (COLS as $k => $sql) $s[$k] = typed(rows($sql));
    } else {
        // Klien hanya melihat datanya sendiri + katalog
        $id = $u['id'];
        $s['kategoriStaff'] = [];
        $s['klien'] = rows('SELECT idKlien, namaKlien, namaPerusahaan, noTelp, email, alamat FROM Klien WHERE idKlien = ?', [$id]);
        $s['jenisLayanan'] = rows(COLS['jenisLayanan']);
        $s['kategoriArmada'] = rows(COLS['kategoriArmada']);
        $s['fotoKategori'] = foto_kategori($s['kategoriArmada']);
        $s['klaim'] = [];
        $s['armada'] = typed(rows(COLS['armada']));
        $s['orders'] = typed(rows('SELECT idOrder, idStaff, idKlien, idJenisLayanan, tanggalOrder, lokasiTujuan, lokasiJemput, tglMulaiSewa, tglSelesaiSewa, totalPrice, statusOrder FROM Orders WHERE idKlien = ?', [$id]));
        $s['detailOrder'] = typed(rows(COLS['detailOrder'] . ' JOIN Orders o ON o.idOrder = d.idOrder WHERE o.idKlien = ?', [$id]));
        $s['payment'] = typed(rows(COLS['payment'] . ' JOIN Orders o ON o.idOrder = p.idOrder WHERE o.idKlien = ?', [$id]));
        $s['requests'] = typed(rows(COLS['requests'] . ' JOIN Orders o ON o.idOrder = r.idOrder WHERE o.idKlien = ?', [$id]));
        $s['skema'] = typed(rows(COLS['skema'] . ' JOIN Orders o ON o.idOrder = s.idOrder WHERE o.idKlien = ?', [$id]));
        $s['pengingat'] = typed(rows(COLS['pengingat'] . ' JOIN Orders o ON o.idOrder = g.idOrder WHERE o.idKlien = ?', [$id]));
        $s['staff'] = rows('SELECT DISTINCT s.idStaff, s.idKategoriStaff, s.namaStaff, s.jabatan FROM Staff s WHERE s.idStaff IN (SELECT o.idStaff FROM Orders o WHERE o.idKlien = ?)
                            OR s.idStaff IN (SELECT g.idStaff FROM PengingatPembayaran g JOIN Orders o ON o.idOrder = g.idOrder WHERE o.idKlien = ?)', [$id, $id]);
        $s['driver'] = rows('SELECT DISTINCT r.idDriver, r.namaDriver, r.noTelpDriver FROM Driver r JOIN DetailOrder d ON d.idDriver = r.idDriver JOIN Orders o ON o.idOrder = d.idOrder WHERE o.idKlien = ?', [$id]);
        // Jadwal armada (tanpa identitas order lain) untuk menghitung unit tersedia
        $s['jadwal'] = rows("SELECT d.idArmada, o.tglMulaiSewa AS mulai, o.tglSelesaiSewa AS selesai FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder WHERE o.statusOrder <> 'Canceled'");
        // Permintaan order lain yang belum dialokasikan unitnya (tanpa identitas order)
        $s['reservasi'] = typed(rows("SELECT r.idKategoriArmada, o.tglMulaiSewa AS mulai, o.tglSelesaiSewa AS selesai,
                GREATEST(CAST(r.jumlah AS SIGNED) - (SELECT COUNT(*) FROM DetailOrder d JOIN Armada a ON a.idArmada = d.idArmada
                                                     WHERE d.idOrder = r.idOrder AND a.idKategoriArmada = r.idKategoriArmada), 0) AS jumlah
            FROM PermintaanArmada r JOIN Orders o ON o.idOrder = r.idOrder WHERE o.statusOrder IN ('Pending', 'Confirmed')"));
    }
    out(['user' => public_user($u), 'state' => $s, 'today' => today()]);
}

/* =========================================================
   MASTER DATA (CRUD generik)
   ========================================================= */
function act_save(array $in): never {
    $u = need();
    $t = str($in['t'] ?? '');
    $id = str($in['id'] ?? '') ?: null;
    if (!isset(master_schema()[$t])) fail('Tabel tidak dikenal.');
    if ($t === 'klien' && $u['role'] === 'klien') {
        if ($id !== $u['id']) fail('Anda hanya dapat mengubah profil sendiri.', 403);
    } elseif ($t === 'klien') {
        need('cs', 'marketing', 'manajemen');
    } else {
        need('manajemen');
    }
    $c = IDCFG[$t];
    if ($id && !val("SELECT COUNT(*) FROM {$c['table']} WHERE {$c['pk']} = ?", [$id])) fail('Data tidak ditemukan.', 404);
    [$data, $e] = validate_row($t, is_array($in['row'] ?? null) ? $in['row'] : [], $id);
    if ($e) errs($e);
    $newPass = false;
    $id = tx(function () use ($t, $c, $id, $data, &$newPass) {
        if ($id) { update_row($c['table'], $c['pk'], $id, $data); return $id; }
        $nid = next_id($t);
        $row = [$c['pk'] => $nid, ...$data];
        if (in_array($t, ['klien', 'staff', 'driver'], true)) { $row['password'] = password_hash(cfg('default_password'), PASSWORD_BCRYPT); $newPass = true; }
        insert_row($c['table'], $row);
        return $nid;
    });
    if ($t === 'armada' && $data['statusKetersediaan'] !== 'Maintenance') sync_armada($id);
    out(['ok' => true, 'id' => $id, 'defaultPassword' => $newPass ? cfg('default_password') : null]);
}

function act_delete(array $in): never {
    $u = need('manajemen');
    $t = str($in['t'] ?? '');
    $id = str($in['id'] ?? '');
    if (!isset(master_schema()[$t])) fail('Tabel tidak dikenal.');
    if ($t === 'staff' && $id === $u['id']) errs(['Tidak bisa menghapus akun yang sedang dipakai login.']);
    foreach (REFS[$t] ?? [] as [$child, $col]) {
        $n = (int) val("SELECT COUNT(*) FROM $child WHERE $col = ?", [$id]);
        if ($n) errs(["Tidak bisa dihapus: masih dipakai oleh $n data di tabel $child (ON DELETE RESTRICT)."]);
    }
    $c = IDCFG[$t];
    if (!run("DELETE FROM {$c['table']} WHERE {$c['pk']} = ?", [$id])) fail('Data tidak ditemukan.', 404);
    out(['ok' => true]);
}

/* =========================================================
   ORDER
   ========================================================= */
function act_order_create(array $in): never {
    $u = need('klien');
    $f = array_map('str', array_intersect_key($in, array_flip(['idJenisLayanan', 'lokasiJemput', 'lokasiTujuan', 'tglMulaiSewa', 'tglSelesaiSewa'])));
    $f += ['idJenisLayanan' => '', 'lokasiJemput' => '', 'lokasiTujuan' => '', 'tglMulaiSewa' => '', 'tglSelesaiSewa' => ''];
    $e = []; $t = today();
    if (!val('SELECT COUNT(*) FROM JenisLayanan WHERE idJenisLayanan = ?', [$f['idJenisLayanan']])) $e[] = 'Jenis layanan wajib dipilih';
    if ($f['lokasiJemput'] === '') $e[] = 'Lokasi jemput wajib diisi';
    if ($f['lokasiTujuan'] === '') $e[] = 'Lokasi tujuan wajib diisi';
    if (mb_strlen($f['lokasiJemput']) > 255 || mb_strlen($f['lokasiTujuan']) > 255) $e[] = 'Lokasi maksimal 255 karakter';
    if (!is_date($f['tglMulaiSewa']) || !is_date($f['tglSelesaiSewa'])) $e[] = 'Tanggal sewa wajib diisi dengan benar';
    else {
        if ($f['tglMulaiSewa'] < $t) $e[] = 'Tanggal mulai sewa tidak boleh sebelum hari ini (tanggalOrder <= tglMulaiSewa)';
        if ($f['tglSelesaiSewa'] < $f['tglMulaiSewa']) $e[] = 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai';
    }
    $items = [];
    foreach ((is_array($in['items'] ?? null) ? $in['items'] : []) as $it) {
        $k = str($it['idKategoriArmada'] ?? ''); $j = $it['jumlah'] ?? null;
        if (!is_int($j) && !(is_string($j) && ctype_digit($j))) { $e[] = 'Jumlah unit harus bilangan bulat > 0'; continue; }
        $j = (int) $j;
        if ($j < 1 || $j > 99) { $e[] = 'Jumlah unit per kategori harus 1-99'; continue; }
        if (!min_price($k)) { $e[] = "Kategori $k tidak ditemukan atau belum memiliki unit"; continue; }
        $items[$k] = ($items[$k] ?? 0) + $j;
    }
    if (!$items && !$e) $e[] = 'Pilih minimal satu kategori armada';
    if ($e) errs(array_unique($e));
    $list = array_map(fn($k, $j) => ['idKategoriArmada' => $k, 'jumlah' => $j], array_keys($items), $items);
    $id = tx(function () use ($u, $f, $list, $t) {
        // Armada yang tidak tersedia pada tanggal sewa tidak bisa dipesan
        $na = [];
        foreach ($list as $it) {
            $n = free_units($it['idKategoriArmada'], $f['tglMulaiSewa'], $f['tglSelesaiSewa']);
            if ($it['jumlah'] > $n) $na[] = val('SELECT namaKategoriArmada FROM KategoriArmada WHERE idKategoriArmada = ?', [$it['idKategoriArmada']])
                . ($n ? ": hanya tersedia $n unit pada tanggal tersebut" : ': tidak tersedia pada tanggal tersebut');
        }
        if ($na) errs($na);
        $cs = val("SELECT idStaff FROM Staff WHERE idKategoriStaff = 'KS02' ORDER BY idStaff LIMIT 1") ?: val('SELECT idStaff FROM Staff ORDER BY idStaff LIMIT 1');
        $id = next_id('orders');
        insert_row('Orders', ['idOrder' => $id, 'idStaff' => $cs, 'idKlien' => $u['id'], 'idJenisLayanan' => $f['idJenisLayanan'], 'tanggalOrder' => $t,
            'lokasiTujuan' => $f['lokasiTujuan'], 'lokasiJemput' => $f['lokasiJemput'], 'tglMulaiSewa' => $f['tglMulaiSewa'], 'tglSelesaiSewa' => $f['tglSelesaiSewa'],
            'totalPrice' => estimate($list, $f['tglMulaiSewa'], $f['tglSelesaiSewa']), 'statusOrder' => 'Pending']);
        foreach ($list as $it) insert_row('PermintaanArmada', ['idOrder' => $id, ...$it]);
        return $id;
    });
    out(['ok' => true, 'idOrder' => $id]);
}

function act_order_action(array $in): never {
    $u = need();
    $o = order_row(str($in['idOrder'] ?? ''));
    if (!$o || ($u['role'] === 'klien' && $o['idKlien'] !== $u['id'])) fail('Order tidak ditemukan.', 404);
    $r = $u['role'];
    $st = $o['statusOrder'];
    $id = $o['idOrder'];
    $set = function (string $new) use ($id) { tx(function () use ($id, $new) { run('UPDATE Orders SET statusOrder = ? WHERE idOrder = ?', [$new, $id]); sync_order($id); }); };
    switch (str($in['action'] ?? '')) {
        case 'cancel':
            if ($r === 'klien') { if ($st !== 'Pending') errs(['Order hanya dapat dibatalkan klien saat masih Pending.']); }
            elseif (in_array($r, ['cs', 'manajemen'], true)) { if (!in_array($st, ['Pending', 'Confirmed'], true)) errs(['Hanya order Pending/Confirmed yang dapat dibatalkan.']); }
            else fail('Anda tidak memiliki akses untuk aksi ini.', 403);
            $set('Canceled');
            break;
        case 'confirm':
            need('cs', 'manajemen');
            if ($m = can_confirm($o)) errs([$m]);
            $set('Confirmed');
            break;
        case 'take':
            need('cs');
            if (in_array($st, ['Completed', 'Canceled'], true)) errs(['Order sudah selesai/dibatalkan.']);
            run('UPDATE Orders SET idStaff = ? WHERE idOrder = ?', [$u['id'], $id]);
            break;
        case 'depart':
            need('operasional', 'manajemen');
            if ($m = can_depart($o)) errs([$m]);
            $set('In-Progress');
            break;
        case 'done':
            need('operasional', 'manajemen');
            if ($st !== 'In-Progress') errs(['Order harus berstatus In-Progress.']);
            $set('Completed');
            break;
        default:
            fail('Aksi order tidak dikenal.');
    }
    out(['ok' => true]);
}

function act_detail_add(array $in): never {
    need('operasional', 'manajemen');
    $o = order_row(str($in['idOrder'] ?? ''));
    if (!$o) fail('Order tidak ditemukan.', 404);
    $id = $o['idOrder'];
    $a = row('SELECT * FROM Armada WHERE idArmada = ?', [str($in['idArmada'] ?? '')]);
    $dr = row('SELECT * FROM Driver WHERE idDriver = ?', [str($in['idDriver'] ?? '')]);
    $e = [];
    if (!in_array($o['statusOrder'], ['Pending', 'Confirmed'], true)) $e[] = 'Alokasi hanya untuk order Pending/Confirmed';
    if (!$a) $e[] = 'Armada wajib dipilih';
    if (!$dr) $e[] = 'Driver wajib dipilih';
    if ($a && $dr) {
        if (val('SELECT COUNT(*) FROM DetailOrder WHERE idOrder = ? AND idArmada = ?', [$id, $a['idArmada']])) $e[] = 'Unit ini sudah dialokasikan pada order ini';
        if (val('SELECT COUNT(*) FROM DetailOrder WHERE idOrder = ? AND idDriver = ?', [$id, $dr['idDriver']])) $e[] = 'Driver ini sudah bertugas pada order ini';
        if ($a['statusKetersediaan'] === 'Maintenance') $e[] = 'Armada sedang Maintenance';
        if (busy('idArmada', $a['idArmada'], $o['tglMulaiSewa'], $o['tglSelesaiSewa'], $id)) $e[] = 'Jadwal armada bentrok dengan order lain';
        if (busy('idDriver', $dr['idDriver'], $o['tglMulaiSewa'], $o['tglSelesaiSewa'], $id)) $e[] = 'Jadwal driver bentrok dengan order lain';
    }
    if ($e) errs($e);
    tx(function () use ($id, $a, $dr) {
        insert_row('DetailOrder', ['idOrder' => $id, 'idArmada' => $a['idArmada'], 'idDriver' => $dr['idDriver'], 'jumlahUnit' => 1,
            'hargaSatuan' => $a['priceArmada']]);
        recalc_total($id); sync_armada($a['idArmada']); sync_driver($dr['idDriver']);
    });
    out(['ok' => true]);
}

function act_detail_remove(array $in): never {
    need('operasional', 'manajemen');
    $d = row('SELECT d.*, o.statusOrder FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder WHERE d.idDetail = ?', [(int) ($in['idDetail'] ?? 0)]);
    if (!$d) fail('Alokasi tidak ditemukan.', 404);
    if (!in_array($d['statusOrder'], ['Pending', 'Confirmed'], true)) errs(['Alokasi hanya bisa diubah saat order Pending/Confirmed.']);
    tx(function () use ($d) {
        run('DELETE FROM DetailOrder WHERE idDetail = ?', [$d['idDetail']]);
        recalc_total($d['idOrder']); sync_armada($d['idArmada']); sync_driver($d['idDriver']);
    });
    out(['ok' => true]);
}

function act_armada_maintenance(array $in): never {
    need('operasional', 'manajemen');
    $a = row('SELECT * FROM Armada WHERE idArmada = ?', [str($in['idArmada'] ?? '')]);
    if (!$a) fail('Armada tidak ditemukan.', 404);
    if (!empty($in['on'])) {
        $n = (int) val("SELECT COUNT(*) FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder WHERE d.idArmada = ? AND o.statusOrder IN ('Pending','Confirmed','In-Progress')", [$a['idArmada']]);
        if ($n) errs(['Tidak bisa masuk servis: unit masih memiliki jadwal order aktif. Ganti unit di order terlebih dahulu.']);
        run("UPDATE Armada SET statusKetersediaan = 'Maintenance' WHERE idArmada = ?", [$a['idArmada']]);
    } else {
        tx(function () use ($a) { run("UPDATE Armada SET statusKetersediaan = 'Ready' WHERE idArmada = ?", [$a['idArmada']]); sync_armada($a['idArmada']); });
    }
    out(['ok' => true, 'status' => val('SELECT statusKetersediaan FROM Armada WHERE idArmada = ?', [$a['idArmada']])]);
}

/* =========================================================
   PEMBAYARAN
   ========================================================= */
function act_payment_add(array $in): never {
    $u = need('klien');
    $o = order_row(str($in['idOrder'] ?? ''));
    if (!$o || $o['idKlien'] !== $u['id']) fail('Order tidak ditemukan.', 404);
    $id = $o['idOrder']; $total = (int) $o['totalPrice'];
    $metode = str($in['metodeBayar'] ?? ''); $pilihan = str($in['pilihan'] ?? ''); $jmlRaw = str($in['jumlahBayar'] ?? '');
    $e = [];
    if ($o['statusOrder'] === 'Canceled') $e[] = 'Order sudah dibatalkan';
    if (!in_array($metode, ENUM['metodeBayar'], true)) $e[] = 'Metode bayar tidak valid';
    $covered = pay_sum($id) + pay_sum($id, 'Menunggu Verifikasi');
    $sisaBisa = $total - $covered;
    $prior = (int) val("SELECT COUNT(*) FROM Payment WHERE idOrder = ? AND statusPembayaran IN ('Berhasil','Menunggu Verifikasi')", [$id]) > 0;
    $jml = ctype_digit($jmlRaw) ? (int) $jmlRaw : 0;
    $sk = skema_of($id);
    $newSkema = null; $nominalAwal = 0; $jenis = '';
    $lunas = fn() => $jml === $sisaBisa ? 'Pelunasan' : 'Cicilan';
    if ($jml <= 0) $e[] = 'Jumlah bayar harus bilangan bulat > 0';
    elseif ($jml > $sisaBisa) $e[] = 'Jumlah melebihi sisa tagihan yang belum dibayar/diverifikasi (' . rp(max(0, $sisaBisa)) . ')';
    elseif (!$prior) {
        // 1) pembayaran pertama: hanya DP atau Full
        if ($pilihan === 'Full') { $jenis = 'Full'; if ($jml !== $total) $e[] = 'Pembayaran Full harus sebesar total tagihan (' . rp($total) . ')'; }
        elseif ($pilihan === 'DP') { $jenis = 'DP'; if ($jml >= $total) $e[] = 'DP harus lebih kecil dari total tagihan. Pilih Full untuk membayar lunas.'; }
        else $e[] = 'Pembayaran pertama harus DP atau Full';
        $newSkema = $jenis ?: null;
    } elseif ($plan = plan_of($o, $sk)) {
        // 3) sudah memilih cicilan: nominal mengikuti pembagian; pembayaran terakhir = Pelunasan
        $na = next_angsuran($plan, $covered, $sk['nominalAwal']);
        if ($jml !== $na) $e[] = "Pembayaran berikutnya ({$sk['skema']}) sebesar " . rp($na);
        $jenis = $lunas();
    } else {
        // 2) setelah DP: Cicilan 3x / 6x, Pelunasan, atau nominal lain (dicatat sebagai Cicilan)
        if ($n = tenor($pilihan)) {
            $first = angsuran($sisaBisa, $n)[0]['jumlah'];
            if ($jml !== $first) $e[] = "Pembayaran ke-1 $pilihan sebesar " . rp($first);
            $newSkema = $pilihan; $nominalAwal = $covered; $jenis = $lunas();
        } elseif ($pilihan === 'Pelunasan') {
            $jenis = 'Pelunasan';
            if ($jml !== $sisaBisa) $e[] = 'Pelunasan harus sebesar sisa tagihan (' . rp(max(0, $sisaBisa)) . ')';
        } elseif ($pilihan === 'Lain') $jenis = $lunas();
        else $e[] = 'Pilih Cicilan 3x, Cicilan 6x, Pelunasan, atau Nominal lain';
    }

    $file = $_FILES['bukti'] ?? null;
    $hasFile = $file && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
    $ext = null;
    if ($hasFile) {
        $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'application/pdf' => 'pdf'];
        if ($file['error'] !== UPLOAD_ERR_OK) $e[] = 'Unggah bukti gagal (kode ' . $file['error'] . ')';
        elseif ($file['size'] > cfg('upload_max_bytes')) $e[] = 'Ukuran bukti maksimal ' . (cfg('upload_max_bytes') / 1048576) . ' MB';
        else {
            $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
            if (!isset($allowed[$mime])) $e[] = 'Bukti harus berupa JPG, PNG, atau PDF';
            else $ext = $allowed[$mime];
        }
    } elseif ($metode !== 'Cash') $e[] = 'Bukti pembayaran wajib diunggah (kecuali Cash)';
    if ($e) errs($e);

    $dir = cfg('upload_dir');
    if ($ext && !is_dir($dir)) mkdir($dir, 0775, true);
    $saved = null;
    try {
        $pid = tx(function () use ($id, $metode, $jenis, $jml, $ext, $file, $dir, $newSkema, $nominalAwal, &$saved) {
            if ($newSkema) run('INSERT INTO SkemaPembayaran (idOrder, skema, nominalAwal) VALUES (?, ?, ?)
                                ON DUPLICATE KEY UPDATE skema = VALUES(skema), nominalAwal = VALUES(nominalAwal)', [$id, $newSkema, $nominalAwal]);
            $pid = next_id('payment');
            $path = null;
            if ($ext) {
                $name = strtolower($pid) . '.' . $ext;
                if (!move_uploaded_file($file['tmp_name'], "$dir/$name")) throw new RuntimeException('Gagal menyimpan file bukti');
                $saved = "$dir/$name";
                $path = "storage/bukti/$name";
            }
            insert_row('Payment', ['idPayment' => $pid, 'idOrder' => $id, 'tanggalBayar' => today(), 'metodeBayar' => $metode, 'jenisPembayaran' => $jenis,
                'jumlahBayar' => $jml, 'buktiPembayaran' => $path, 'statusPembayaran' => 'Menunggu Verifikasi']);
            return $pid;
        });
    } catch (Throwable $ex) {
        if ($saved) @unlink($saved);
        throw $ex;
    }
    out(['ok' => true, 'idPayment' => $pid]);
}

function act_payment_status(array $in): never {
    need('finance', 'manajemen');
    $p = row('SELECT p.*, o.statusOrder FROM Payment p JOIN Orders o ON o.idOrder = p.idOrder WHERE p.idPayment = ?', [str($in['idPayment'] ?? '')]);
    if (!$p) fail('Pembayaran tidak ditemukan.', 404);
    $new = str($in['status'] ?? '');
    $ok = ($p['statusPembayaran'] === 'Menunggu Verifikasi' && in_array($new, ['Berhasil', 'Ditolak'], true))
       || ($p['statusPembayaran'] === 'Berhasil' && $new === 'Refund' && $p['statusOrder'] === 'Canceled');
    if (!$ok) errs(["Status {$p['statusPembayaran']} tidak dapat diubah menjadi $new."]);
    run('UPDATE Payment SET statusPembayaran = ? WHERE idPayment = ?', [$new, $p['idPayment']]);
    out(['ok' => true]);
}

/* =========================================================
   REMINDER PEMBAYARAN (Finance/CS/Manajemen -> Klien)
   ========================================================= */
function act_pengingat_add(array $in): never {
    $u = need('finance', 'cs', 'manajemen');
    $o = order_row(str($in['idOrder'] ?? ''));
    if (!$o) fail('Order tidak ditemukan.', 404);
    $sisa = (int) $o['totalPrice'] - pay_sum($o['idOrder']);
    $pesan = str($in['pesan'] ?? ''); $nomRaw = str($in['nominal'] ?? ''); $jt = str($in['jatuhTempo'] ?? '');
    $e = [];
    if ($o['statusOrder'] === 'Canceled') $e[] = 'Order sudah dibatalkan';
    if ($sisa <= 0) $e[] = 'Order ini sudah lunas';
    if (!ctype_digit($nomRaw) || (int) $nomRaw <= 0) $e[] = 'Nominal tagihan harus bilangan bulat > 0';
    elseif ((int) $nomRaw > $sisa) $e[] = 'Nominal melebihi sisa tagihan (' . rp(max(0, $sisa)) . ')';
    if ($jt !== '' && !is_date($jt)) $e[] = 'Tanggal jatuh tempo tidak valid';
    if (mb_strlen($pesan) < 10) $e[] = 'Pesan minimal 10 karakter';
    elseif (mb_strlen($pesan) > 255) $e[] = 'Pesan maksimal 255 karakter';
    if ($e) errs($e);
    insert_row('PengingatPembayaran', ['idOrder' => $o['idOrder'], 'idStaff' => $u['id'], 'tanggalKirim' => date('Y-m-d H:i:s'),
        'jatuhTempo' => $jt === '' ? null : $jt, 'nominal' => (int) $nomRaw, 'pesan' => $pesan, 'statusBaca' => 'Belum Dibaca']);
    out(['ok' => true]);
}

function act_pengingat_read(array $in): never {
    $u = need('klien');
    run("UPDATE PengingatPembayaran g JOIN Orders o ON o.idOrder = g.idOrder SET g.statusBaca = 'Dibaca'
         WHERE o.idKlien = ? AND (g.idPengingat = ? OR ? = 1)", [$u['id'], (int) ($in['idPengingat'] ?? 0), empty($in['all']) ? 0 : 1]);
    out(['ok' => true]);
}

/* =========================================================
   KLAIM ASURANSI (Driver mengajukan; Operasional/Finance/Manajemen memproses)
   ========================================================= */
function act_klaim_add(array $in): never {
    $u = need('driver');
    $d = row('SELECT d.idDetail, d.idArmada, d.idDriver, o.statusOrder, o.tglMulaiSewa, o.tglSelesaiSewa FROM DetailOrder d JOIN Orders o ON o.idOrder = d.idOrder WHERE d.idDetail = ?', [(int) ($in['idDetail'] ?? 0)]);
    $tgl = str($in['tanggalKejadian'] ?? ''); $lokasi = str($in['lokasiKejadian'] ?? ''); $jenis = str($in['jenisKejadian'] ?? '');
    $kronologi = str($in['kronologi'] ?? ''); $estRaw = str($in['estimasiKerugian'] ?? '');
    $e = []; $t = today();
    if (!$d || $d['idDriver'] !== $u['id']) $e[] = 'Armada wajib dipilih dari daftar tugas Anda';
    elseif (!in_array($d['statusOrder'], ['In-Progress', 'Completed'], true)) $e[] = 'Klaim hanya untuk tugas yang sedang berjalan (In-Progress) atau sudah selesai';
    if (!is_date($tgl)) $e[] = 'Tanggal kejadian wajib diisi dengan benar';
    else {
        if ($tgl > $t) $e[] = 'Tanggal kejadian tidak boleh setelah hari ini';
        if ($d && ($tgl < $d['tglMulaiSewa'] || $tgl > $d['tglSelesaiSewa'])) $e[] = 'Tanggal kejadian harus di dalam periode tugas (' . $d['tglMulaiSewa'] . ' s.d. ' . $d['tglSelesaiSewa'] . ')';
    }
    if ($lokasi === '') $e[] = 'Lokasi kejadian wajib diisi';
    elseif (mb_strlen($lokasi) > 255) $e[] = 'Lokasi kejadian maksimal 255 karakter';
    if (!in_array($jenis, ENUM['jenisKejadian'], true)) $e[] = 'Jenis kejadian tidak valid';
    if (mb_strlen($kronologi) < 20) $e[] = 'Kronologi wajib diisi minimal 20 karakter';
    elseif (mb_strlen($kronologi) > 1000) $e[] = 'Kronologi maksimal 1000 karakter';
    $est = null;
    if ($estRaw !== '') {
        if (!ctype_digit($estRaw) || (int) $estRaw <= 0 || strlen($estRaw) > 15) $e[] = 'Estimasi kerugian harus bilangan bulat > 0';
        else $est = (int) $estRaw;
    }
    $file = $_FILES['bukti'] ?? null;
    [$ext, $fe] = check_upload($file, ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'application/pdf' => 'pdf'], cfg('klaim_max_bytes'), 'bukti kejadian');
    if ($fe) $e[] = $fe;
    elseif (!$ext) $e[] = 'Foto/dokumen bukti kejadian wajib diunggah';
    if ($e) errs($e);

    $dir = cfg('klaim_dir');
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    $saved = null;
    try {
        $kid = tx(function () use ($d, $tgl, $lokasi, $jenis, $kronologi, $est, $ext, $file, $dir, $t, &$saved) {
            $kid = next_id('klaim');
            $name = strtolower($kid) . '.' . $ext;
            if (!move_uploaded_file($file['tmp_name'], "$dir/$name")) throw new RuntimeException('Gagal menyimpan file bukti');
            $saved = "$dir/$name";
            // asuransi melekat pada armada (mobil); driver dicatat sebagai pengaju.
            // idStaff NOT NULL: klaim baru langsung ditugaskan ke staff Operasional sebagai penanggung jawab;
            // saat diproses, idStaff diganti dengan staff yang memeriksa.
            $pj = row("SELECT idStaff FROM Staff ORDER BY (idKategoriStaff = 'KS01') DESC, (jabatan = 'Staff') DESC, idStaff LIMIT 1");
            if (!$pj) throw new RuntimeException('Belum ada staff untuk menangani klaim');
            insert_row('KlaimAsuransi', ['idKlaim' => $kid, 'idArmada' => $d['idArmada'], 'idDriver' => $d['idDriver'], 'idStaff' => $pj['idStaff'], 'tanggalKejadian' => $tgl,
                'lokasiKejadian' => $lokasi, 'jenisKejadian' => $jenis, 'kronologi' => $kronologi, 'estimasiKerugian' => $est,
                'buktiKejadian' => "storage/klaim/$name", 'tanggalPengajuan' => $t, 'statusKlaim' => 'Diajukan']);
            return $kid;
        });
    } catch (Throwable $ex) {
        if ($saved) @unlink($saved);
        throw $ex;
    }
    out(['ok' => true, 'idKlaim' => $kid]);
}

function act_klaim_status(array $in): never {
    $u = need('operasional', 'finance', 'manajemen');
    $k = row('SELECT * FROM KlaimAsuransi WHERE idKlaim = ?', [str($in['idKlaim'] ?? '')]);
    if (!$k) fail('Klaim tidak ditemukan.', 404);
    $new = str($in['status'] ?? ''); $catatan = str($in['catatan'] ?? ''); $nilaiRaw = str($in['nilai'] ?? '');
    $next = ['Diajukan' => ['Diproses', 'Ditolak'], 'Diproses' => ['Disetujui', 'Ditolak']][$k['statusKlaim']] ?? [];
    $e = [];
    if (!in_array($new, $next, true)) errs(["Status klaim {$k['statusKlaim']} tidak dapat diubah menjadi $new."]);
    if (mb_strlen($catatan) > 255) $e[] = 'Catatan maksimal 255 karakter';
    if ($new === 'Ditolak' && $catatan === '') $e[] = 'Alasan penolakan wajib diisi di catatan';
    $nilai = null;
    if ($new === 'Disetujui') {
        if (!ctype_digit($nilaiRaw) || (int) $nilaiRaw <= 0 || strlen($nilaiRaw) > 15) $e[] = 'Nilai klaim yang disetujui harus bilangan bulat > 0';
        else $nilai = (int) $nilaiRaw;
    }
    if ($e) errs($e);
    run('UPDATE KlaimAsuransi SET statusKlaim = ?, idStaff = ?, nilaiDisetujui = ?, catatanStaff = ? WHERE idKlaim = ?',
        [$new, $u['id'], $nilai, $catatan === '' ? $k['catatanStaff'] : $catatan, $k['idKlaim']]);
    out(['ok' => true]);
}

/* =========================================================
   DISPATCH
   ========================================================= */
start_session();
$a = (string) ($_GET['a'] ?? '');
$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';

// Perlindungan CSRF sederhana: browser lintas situs tidak bisa mengirim header kustom tanpa izin CORS.
if ($isPost && ($_SERVER['HTTP_X_KK'] ?? '') !== '1') fail('Permintaan ditolak.', 403);
if (!$isPost && !in_array($a, ['me', 'state'], true)) fail('Metode tidak diizinkan.', 405);

try {
    $fn = 'act_' . $a;
    if (!preg_match('/^[a-z_]+$/', $a) || !function_exists($fn)) fail('Aksi tidak dikenal.', 404);
    $fn(input());
} catch (DbConnError $e) {
    fail($e->getMessage(), 503);
} catch (PDOException $e) {
    errs([db_error_msg($e)]);
} catch (Throwable $e) {
    error_log('[kudakencana] ' . $e);
    fail('Terjadi kesalahan pada server: ' . $e->getMessage(), 500);
}

