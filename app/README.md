# Aplikasi PT Kuda Kencana (HTML/CSS/JS + PHP + MySQL)

## Struktur
| Bagian | File |
|---|---|
| Frontend | `index.html`, `css/style.css`, `js/db.js` (pemanggil API + perhitungan tampilan), `js/app.js` (halaman per peran) |
| Backend | `api/index.php` (semua aksi), `api/lib.php` (koneksi, validasi, aturan bisnis), `api/bukti.php` (file bukti bayar), `api/install.php` (pasang database) |
| Database | `database/01_kudakencana_revisi.sql` (DDL + DML dokumen, termasuk email Driver dan tabel `KlaimAsuransi`), `database/02_tambahan_aplikasi.sql` (kolom `passwordHash` Klien/Staff/Driver + tabel `PermintaanArmada`) |
| Foto armada | `armanda/<nama kategori>/1.webp, 2.webp, …`; carousel katalog membaca isi folder ini langsung (nama folder = `namaKategoriArmada`), tidak disimpan di tabel. `Armada.fotoArmada` menunjuk foto utama (`1.*`) |
| Lainnya | `config` di `api/config.php`, unggahan di `storage/bukti/` (pembayaran) dan `storage/klaim/` (bukti klaim), `router.php` + `jalankan.bat` untuk menjalankan server |

## Cara menjalankan
1. **Nyalakan MySQL.**
   - XAMPP: buka XAMPP Control Panel, lalu klik **Start** pada MySQL. Akunnya `root` tanpa password, dan `api/config.php` tidak perlu diubah.
   - Kalau port 3306 sudah dipakai MySQL 8 yang terpasang sendiri, pakai server itu saja. Isi password root-nya di `db_pass` pada `api/config.php`.
2. **Pasang database** (sekali saja). Buka terminal di folder ini lalu jalankan:
   ```
   C:\xampp\php\php.exe api\install.php
   ```
   Cara lain: jalankan server dulu (langkah 3), lalu buka `http://localhost:8000/api/install.php`.
   Bisa juga import kedua file di folder `database/` secara berurutan (01, 02) lewat phpMyAdmin ke database bernama `kudakencana`.
3. **Jalankan aplikasi** dengan klik dua kali `jalankan.bat`, lalu buka `http://localhost:8000`.
   - Kalau memakai Apache XAMPP, salin folder `app` ke `C:\xampp\htdocs\kudakencana` dan buka `http://localhost/kudakencana`.

> Aplikasi harus dibuka lewat `http://`. Kalau index.html dibuka langsung dengan klik dua kali (`file://`), aplikasi tidak bisa memanggil backend.

## Akun contoh (password: `kudakencana`)
| Peran | Email |
|---|---|
| Klien | hendra@majujaya.co.id (dan email klien lain di DML) |
| Manajemen | rina.kusuma@kudakencana.com |
| Operasional | budi.santoso@kudakencana.com |
| Customer Service | siti.aminah@kudakencana.com |
| Finance | andi.pratama@kudakencana.com |
| Marketing | dewi.lestari@kudakencana.com |
| Driver | yusuf.maulana@kudakencana.com (punya tugas In-Progress), slamet.riyadi@kudakencana.com, dan driver lain `nama.depan@kudakencana.com` |

## Portal Driver & klaim asuransi
- Driver login lewat tab **Driver** di halaman login. Menunya ada dua: **Tugas Saya** (order, armada, rute, dan kontak klien) dan **Klaim Asuransi**.
- Klaim hanya bisa diajukan untuk tugas yang sedang berjalan (In-Progress) atau sudah selesai. Tanggal kejadian harus berada di dalam periode tugas, dan foto/dokumen bukti wajib diunggah (JPG/PNG/WEBP/PDF, maksimal 5 MB).
- Alur status: **Diajukan → Diproses → Disetujui / Ditolak**. Klaim diperiksa oleh Operasional, Finance, atau Manajemen lewat menu **Klaim Asuransi**. Penolakan wajib disertai catatan, dan persetujuan wajib mengisi nilai klaim.
- Akun driver baru dibuat Manajemen lewat Master Data → Driver dengan password awal `kudakencana`.

- Klien baru bisa mendaftar sendiri dari halaman login.
- Akun yang dibuat staff (Data Klien atau Master Data → Staff) mendapat password awal `kudakencana`. Penggunanya bisa menggantinya lewat tombol **Ganti password**.

## Keamanan yang diterapkan
- Password disimpan sebagai hash bcrypt (`password_hash`). Hash tidak pernah dikirim ke browser.
- Sesi memakai PHP session dengan cookie HttpOnly dan SameSite=Lax. Setiap POST wajib membawa header `X-KK` sebagai perlindungan CSRF.
- Hak akses dicek di server untuk setiap aksi. Contohnya: hanya Finance/Manajemen yang bisa memverifikasi pembayaran, dan klien hanya bisa melihat order miliknya.
- Semua query memakai prepared statement. Validasi di server mengikuti constraint DDL, lalu CHECK/UNIQUE/FK di MySQL menjadi pengaman terakhir.
- Bukti pembayaran dicek tipe isinya (JPG/PNG/PDF, maksimal 2 MB) dan hanya bisa diakses lewat `api/bukti.php` oleh pihak yang berhak.

## Catatan
- **Reset data demo** di menu Manajemen → Lihat Database memasang ulang seluruh database dari file SQL. Semua data yang ada akan terhapus.
- Server bawaan PHP (`php -S`) cukup untuk demo dan presentasi, tetapi tidak dirancang untuk produksi.
