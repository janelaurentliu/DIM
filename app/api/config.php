<?php
/*
 * Konfigurasi koneksi MySQL / MariaDB.
 * Sesuaikan dengan server database Anda:
 *  - XAMPP (MariaDB) bawaan : user "root", password kosong, port 3306
 *  - MySQL 8 terpasang sendiri: isi password root Anda di db_pass
 * Nilai juga bisa ditimpa lewat environment variable KK_DB_HOST, KK_DB_PORT, dst.
 */
return [
    'db_host' => getenv('KK_DB_HOST') ?: '127.0.0.1',
    'db_port' => (int) (getenv('KK_DB_PORT') ?: 3306),
    'db_name' => getenv('KK_DB_NAME') ?: 'kudakencana',
    'db_user' => getenv('KK_DB_USER') ?: 'root',
    'db_pass' => getenv('KK_DB_PASS') !== false ? getenv('KK_DB_PASS') : 'Kwonhoshi',

    // Password awal untuk akun yang dibuat staff lewat Master Data / Data Klien
    'default_password' => 'kudakencana',

    // Unggahan bukti pembayaran
    'upload_dir' => __DIR__ . '/../storage/bukti',
    'upload_max_bytes' => 2 * 1024 * 1024,

    // Unggahan bukti kejadian klaim asuransi driver (foto dari HP biasanya > 2 MB)
    'klaim_dir' => __DIR__ . '/../storage/klaim',
    'klaim_max_bytes' => 5 * 1024 * 1024,
];
