-- =========================================================
-- PT KUDA KENCANA - DDL & DML (REVISI)
-- Group 3 - panjang ID & constraint disesuaikan kebutuhan bisnis
-- =========================================================

CREATE TABLE KategoriStaff (
    idKategoriStaff CHAR(4) NOT NULL,
    namaKategori VARCHAR(50) NOT NULL UNIQUE,
    deskripsiJobdesc VARCHAR(255),
    CONSTRAINT pk_kategori_staff PRIMARY KEY (idKategoriStaff),
    CONSTRAINT chk_id_kategori_staff CHECK (idKategoriStaff REGEXP '^KS[0-9]{2}$')
);

CREATE TABLE Staff (
    idStaff CHAR(6) NOT NULL,
    idKategoriStaff CHAR(4) NOT NULL,
    namaStaff VARCHAR(100) NOT NULL,
    jabatan ENUM('Staff', 'Manager') NOT NULL DEFAULT 'Staff',
    email VARCHAR(100) NOT NULL UNIQUE,
    noTelp VARCHAR(15) NOT NULL,
    password VARCHAR(255) NOT NULL,
    CONSTRAINT pk_staff PRIMARY KEY (idStaff),
    CONSTRAINT chk_id_staff CHECK (idStaff REGEXP '^STF[0-9]{3}$'),
    CONSTRAINT chk_email_staff CHECK (email LIKE '%@kudakencana.com'),
    CONSTRAINT chk_telp_staff CHECK (noTelp REGEXP '^08[0-9]{8,13}$'),
    CONSTRAINT fk_staff_kategori FOREIGN KEY (idKategoriStaff) REFERENCES KategoriStaff(idKategoriStaff) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE Klien (
    idKlien CHAR(7) NOT NULL,
    namaKlien VARCHAR(100) NOT NULL,
    namaPerusahaan VARCHAR(100) NOT NULL,
    noTelp VARCHAR(15) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    alamat VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    CONSTRAINT pk_klien PRIMARY KEY (idKlien),
    CONSTRAINT chk_id_klien CHECK (idKlien REGEXP '^KLN[0-9]{4}$'),
    CONSTRAINT chk_telp_klien CHECK (noTelp REGEXP '^0[0-9]{8,14}$'),
    CONSTRAINT chk_email_klien CHECK (email REGEXP '^[^@]+@[^@]+\\.[^@]+$')
);

CREATE TABLE JenisLayanan (
    idJenisLayanan CHAR(4) NOT NULL,
    namaJenisLayanan VARCHAR(50) NOT NULL UNIQUE,
    CONSTRAINT pk_jenis_layanan PRIMARY KEY (idJenisLayanan),
    CONSTRAINT chk_id_jenis_layanan CHECK (idJenisLayanan REGEXP '^JNS[0-9]$')
);

CREATE TABLE Driver (
    idDriver CHAR(6) NOT NULL,
    namaDriver VARCHAR(100) NOT NULL,
    noTelpDriver VARCHAR(15) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL,
    tanggalMulaiPenugasan DATE,
    tanggalSelesaiPenugasan DATE,
    statusPenugasan ENUM('Available', 'Assigned', 'On-The-Road', 'Completed') NOT NULL DEFAULT 'Available',
    CONSTRAINT pk_driver PRIMARY KEY (idDriver),
    CONSTRAINT chk_id_driver CHECK (idDriver REGEXP '^DRV[0-9]{3}$'),
    CONSTRAINT uq_email_driver UNIQUE (email),
    CONSTRAINT chk_telp_driver CHECK (noTelpDriver REGEXP '^08[0-9]{8,13}$'),
    CONSTRAINT chk_email_driver CHECK (email REGEXP '^[^@]+@[^@]+\\.[^@]+$'),
    CONSTRAINT chk_tanggal_penugasan CHECK (
        tanggalSelesaiPenugasan IS NULL
        OR tanggalMulaiPenugasan IS NULL
        OR tanggalSelesaiPenugasan >= tanggalMulaiPenugasan)
);

CREATE TABLE KategoriArmada (
    idKategoriArmada CHAR(5) NOT NULL,
    namaKategoriArmada VARCHAR(50) NOT NULL UNIQUE,
    deskripsi VARCHAR(255),
    CONSTRAINT pk_kategori_armada PRIMARY KEY (idKategoriArmada),
    CONSTRAINT chk_id_kategori_armada CHECK (idKategoriArmada REGEXP '^KAT[0-9]{2}$')
);

CREATE TABLE Armada (
    idArmada CHAR(6) NOT NULL,
    idKategoriArmada CHAR(5) NOT NULL,
    namaArmada VARCHAR(100) NOT NULL,
    noPolisi VARCHAR(11) NOT NULL UNIQUE,
    nomorRangka CHAR(17) NOT NULL UNIQUE,
    tahunPembuatan YEAR NOT NULL,
    fotoArmada VARCHAR(255),
    priceArmada DECIMAL(12,0) NOT NULL,
    statusKetersediaan ENUM('Ready', 'Booked', 'In Use', 'Maintenance') NOT NULL DEFAULT 'Ready',
    CONSTRAINT pk_armada PRIMARY KEY (idArmada),
    CONSTRAINT chk_id_armada CHECK (idArmada REGEXP '^ARM[0-9]{3}$'),
    CONSTRAINT chk_no_polisi CHECK (noPolisi REGEXP '^[A-Z]{1,2} [0-9]{1,4} [A-Z]{1,3}$'),
    CONSTRAINT chk_nomor_rangka CHECK (nomorRangka REGEXP '^[A-HJ-NPR-Z0-9]{17}$'),
    CONSTRAINT chk_tahun_pembuatan CHECK (tahunPembuatan >= 2000),
    CONSTRAINT chk_price_armada CHECK (priceArmada > 0),
    CONSTRAINT fk_armada_kategori FOREIGN KEY (idKategoriArmada) REFERENCES KategoriArmada(idKategoriArmada) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE Orders (
    idOrder CHAR(11) NOT NULL,
    idStaff CHAR(6) NOT NULL,
    idKlien CHAR(7) NOT NULL,
    idJenisLayanan CHAR(4) NOT NULL,
    tanggalOrder DATE NOT NULL,
    lokasiTujuan VARCHAR(255) NOT NULL,
    lokasiJemput VARCHAR(255) NOT NULL,
    tglMulaiSewa DATE NOT NULL,
    tglSelesaiSewa DATE NOT NULL,
    totalPrice DECIMAL(15,0) NOT NULL,
    statusOrder ENUM('Pending', 'Confirmed', 'In-Progress', 'Completed', 'Canceled') NOT NULL DEFAULT 'Pending',
    CONSTRAINT pk_order PRIMARY KEY (idOrder),
    CONSTRAINT chk_id_order CHECK (idOrder REGEXP '^ORD[0-9]{2}(0[1-9]|1[0-2])[0-9]{4}$'),
    CONSTRAINT chk_total_price CHECK (totalPrice > 0),
    CONSTRAINT chk_tanggal_order CHECK (tanggalOrder <= tglMulaiSewa),
    CONSTRAINT chk_tanggal_sewa CHECK (tglSelesaiSewa >= tglMulaiSewa),
    CONSTRAINT fk_order_staff FOREIGN KEY (idStaff) REFERENCES Staff(idStaff) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_order_klien FOREIGN KEY (idKlien) REFERENCES Klien(idKlien) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_order_jenislayanan FOREIGN KEY (idJenisLayanan) REFERENCES JenisLayanan(idJenisLayanan) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE DetailOrder (
    idDetail INT NOT NULL AUTO_INCREMENT,
    idOrder CHAR(11) NOT NULL,
    idArmada CHAR(6) NOT NULL,
    idDriver CHAR(6) NOT NULL,
    jumlahUnit INT NOT NULL DEFAULT 1,
    hargaSatuan DECIMAL(12,0) NOT NULL,
    notes VARCHAR(255),
    CONSTRAINT pk_detail_order PRIMARY KEY (idDetail),
    CONSTRAINT uq_detail_order UNIQUE (idOrder, idArmada, idDriver),
    CONSTRAINT chk_jumlah_unit CHECK (jumlahUnit > 0),
    CONSTRAINT chk_harga_satuan CHECK (hargaSatuan > 0),
    CONSTRAINT fk_detail_order FOREIGN KEY (idOrder) REFERENCES Orders(idOrder) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detail_armada FOREIGN KEY (idArmada) REFERENCES Armada(idArmada) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_detail_driver FOREIGN KEY (idDriver) REFERENCES Driver(idDriver) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE Payment (
    idPayment CHAR(11) NOT NULL,
    idOrder CHAR(11) NOT NULL,
    tanggalBayar DATE NOT NULL,
    metodeBayar ENUM('Bank Transfer', 'Virtual Account', 'QRIS', 'Cash', 'Credit Card') NOT NULL,
    jenisPembayaran ENUM('DP', 'Cicilan', 'Pelunasan', 'Full') NOT NULL,
    jumlahBayar DECIMAL(15,0) NOT NULL,
    buktiPembayaran VARCHAR(255),
    statusPembayaran ENUM('Menunggu Verifikasi', 'Berhasil', 'Ditolak', 'Refund') NOT NULL DEFAULT 'Menunggu Verifikasi',
    CONSTRAINT pk_payment PRIMARY KEY (idPayment),
    CONSTRAINT chk_id_payment CHECK (idPayment REGEXP '^PAY[0-9]{2}(0[1-9]|1[0-2])[0-9]{4}$'),
    CONSTRAINT chk_jumlah_bayar CHECK (jumlahBayar > 0),
    CONSTRAINT chk_bukti_bayar CHECK (metodeBayar = 'Cash' OR buktiPembayaran IS NOT NULL),
    CONSTRAINT fk_payment_order FOREIGN KEY (idOrder) REFERENCES Orders(idOrder) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE KlaimAsuransi (
    idKlaim CHAR(11) NOT NULL,
    idArmada CHAR(6) NOT NULL,
    idDriver CHAR(6) NOT NULL,
    idStaff CHAR(6) NOT NULL,
    tanggalKejadian DATE NOT NULL,
    lokasiKejadian VARCHAR(255) NOT NULL,
    jenisKejadian ENUM('Kecelakaan', 'Kerusakan Armada', 'Kehilangan Barang', 'Bencana Alam', 'Lainnya') NOT NULL,
    kronologi VARCHAR(1000) NOT NULL,
    estimasiKerugian DECIMAL(15,0) NULL,
    buktiKejadian VARCHAR(255) NOT NULL,
    tanggalPengajuan DATE NOT NULL,
    statusKlaim ENUM('Diajukan', 'Diproses', 'Disetujui', 'Ditolak') NOT NULL DEFAULT 'Diajukan',
    nilaiDisetujui DECIMAL(15,0) NULL,
    catatanStaff VARCHAR(255) NULL,
    CONSTRAINT pk_klaim PRIMARY KEY (idKlaim),
    CONSTRAINT chk_id_klaim CHECK (idKlaim REGEXP '^KLM[0-9]{2}(0[1-9]|1[0-2])[0-9]{4}$'),
    CONSTRAINT chk_tanggal_klaim CHECK (tanggalKejadian <= tanggalPengajuan),
    CONSTRAINT chk_estimasi_kerugian CHECK (estimasiKerugian IS NULL OR estimasiKerugian > 0),
    CONSTRAINT chk_nilai_disetujui CHECK (
        (statusKlaim = 'Disetujui' AND nilaiDisetujui > 0)
        OR (statusKlaim <> 'Disetujui' AND nilaiDisetujui IS NULL)),
    CONSTRAINT fk_klaim_armada FOREIGN KEY (idArmada) REFERENCES Armada(idArmada) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_klaim_driver FOREIGN KEY (idDriver) REFERENCES Driver(idDriver) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_klaim_staff FOREIGN KEY (idStaff) REFERENCES Staff(idStaff) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- =========================================================
-- DML
-- =========================================================

-- KategoriStaff
INSERT INTO KategoriStaff (idKategoriStaff, namaKategori, deskripsiJobdesc) VALUES
('KS01', 'Operasional', 'Mengatur jadwal armada, penugasan driver, dan koordinasi operasional harian.'),
('KS02', 'Customer Service', 'Melayani pertanyaan klien, menerima pesanan, dan menangani keluhan pelanggan.'),
('KS03', 'Finance', 'Mengelola pembayaran, verifikasi bukti transfer, invoice, dan laporan keuangan.'),
('KS04', 'Marketing', 'Menjalankan promosi, menjalin relasi dengan klien korporat, dan mencari klien baru.'),
('KS05', 'Manajemen', 'Mengawasi seluruh kegiatan perusahaan dan mengambil keputusan strategis.');

-- Staff
INSERT INTO Staff (idStaff, idKategoriStaff, namaStaff, jabatan, email, noTelp, password) VALUES
('STF001', 'KS05', 'Rina Kusuma', 'Manager', 'rina.kusuma@kudakencana.com', '081234567801', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('STF002', 'KS01', 'Budi Santoso', 'Staff', 'budi.santoso@kudakencana.com', '081234567802', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('STF003', 'KS02', 'Siti Aminah', 'Staff', 'siti.aminah@kudakencana.com', '081234567803', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('STF004', 'KS03', 'Andi Pratama', 'Staff', 'andi.pratama@kudakencana.com', '081234567804', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('STF005', 'KS04', 'Dewi Lestari', 'Staff', 'dewi.lestari@kudakencana.com', '081234567805', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('STF006', 'KS01', 'Agus Wijaya', 'Manager', 'agus.wijaya@kudakencana.com', '081234567806', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe');

-- Klien
INSERT INTO Klien (idKlien, namaKlien, namaPerusahaan, noTelp, email, alamat, password) VALUES
('KLN0001', 'Hendra Gunawan', 'PT Maju Jaya Sentosa', '081311110001', 'hendra@majujaya.co.id', 'Jl. Sudirman No. 45, Jakarta Pusat', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0002', 'Maya Anggraini', 'CV Berkah Wisata', '081311110002', 'maya@berkahwisata.com', 'Jl. Gatot Subroto No. 12, Jakarta Selatan', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0003', 'Rudi Hartono', 'PT Nusantara Teknologi', '0215550003', 'rudi.h@nusantaratech.id', 'Jl. Thamrin No. 88, Jakarta Pusat', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0004', 'Lina Marlina', 'SMA Negeri 8 Jakarta', '081311110004', 'lina.marlina@sman8jkt.sch.id', 'Jl. Taman Bukit Duri No. 1, Jakarta Selatan', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0005', 'Fajar Nugroho', 'PT Sinar Abadi Logistik', '081311110005', 'fajar@sinarabadi.co.id', 'Jl. Raya Bekasi KM 22, Bekasi', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0006', 'Ayu Permata', 'Ayu Wedding Organizer', '081311110006', 'ayu@ayuwo.com', 'Jl. Margonda Raya No. 100, Depok', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0007', 'Bambang Susilo', 'Universitas Pelita Bangsa', '081311110007', 'bambang@pelitabangsa.ac.id', 'Jl. Inspeksi Kalimalang, Bekasi', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('KLN0008', 'Citra Dewanti', 'PT Bumi Raya Properti', '081311110008', 'citra@bumiraya.co.id', 'Jl. BSD Raya Barat No. 7, Tangerang Selatan', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe');

-- JenisLayanan
INSERT INTO JenisLayanan (idJenisLayanan, namaJenisLayanan) VALUES
('JNS1', 'Angkutan Barang'),
('JNS2', 'Jemputan Karyawan');

-- Driver
INSERT INTO Driver (idDriver, namaDriver, noTelpDriver, email, tanggalMulaiPenugasan, tanggalSelesaiPenugasan, statusPenugasan, password) VALUES
('DRV001', 'Slamet Riyadi', '081522220001', 'slamet.riyadi@kudakencana.com', '2026-09-10', '2026-09-12', 'Completed', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV002', 'Joko Purnomo', '081522220002', 'joko.purnomo@kudakencana.com', '2026-12-20', '2026-12-22', 'Assigned', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV003', 'Eko Prasetyo', '081522220003', 'eko.prasetyo@kudakencana.com', '2026-09-25', '2026-09-27', 'Completed', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV004', 'Taufik Hidayat', '081522220004', 'taufik.hidayat@kudakencana.com', '2026-10-08', '2026-10-09', 'Completed', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV005', 'Dedi Kurniawan', '081522220005', 'dedi.kurniawan@kudakencana.com', '2026-12-05', '2026-12-07', 'Assigned', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV006', 'Yusuf Maulana', '081522220006', 'yusuf.maulana@kudakencana.com', '2026-11-27', '2026-11-30', 'On-The-Road', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV007', 'Wahyu Setiawan', '081522220007', 'wahyu.setiawan@kudakencana.com', NULL, NULL, 'Available', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),
('DRV008', 'Rizky Ramadhan', '081522220008', 'rizky.ramadhan@kudakencana.com', NULL, NULL, 'Available', '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe');

-- KategoriArmada
INSERT INTO KategoriArmada (idKategoriArmada, namaKategoriArmada, deskripsi) VALUES
('KAT01', 'Medium Bus', 'Kapasitas 25-35 penumpang, cocok untuk rombongan kecil dan perjalanan wisata.'),
('KAT02', 'Big Bus', 'Kapasitas 45-59 penumpang, cocok untuk rombongan besar, study tour, dan gathering.'),
('KAT03', 'Blind Van', 'Armada barang tertutup kapasitas kecil (maks 700 kg), cocok untuk pengiriman paket atau logistik dalam kota.'),
('KAT04', 'Truck CDE', 'Truk engkel 4 roda kapasitas 2-2.5 ton, cocok untuk pindahan rumah, kargo ringan, dan distribusi dalam kota.'),
('KAT05', 'Truck CDD', 'Truk double 6 roda kapasitas 4-5 ton, cocok untuk distribusi barang grosir, material, dan kargo antarkota.'),
('KAT06', 'Truck Fuso', 'Truk besar kapasitas 7-8 ton dengan bak luas, cocok untuk logistik berat, proyek konstruksi, dan muatan besar.'),
('KAT07', 'Truck Wingbox', 'Truk besar dengan pintu samping buka-tutup otomatis, cocok untuk bongkar muat cepat barang pabrikan atau palet.'),
('KAT08', 'Toyota HIACE', 'Minibus nyaman kapasitas 10-15 penumpang, cocok untuk perjalanan keluarga, wisata rombongan kecil, atau VIP.'),
('KAT09', 'Isuzu ELF', 'Microbus kapasitas 15-19 penumpang, cocok untuk travel antarkota, antar-jemput karyawan, dan wisata rombongan.');

-- Armada
INSERT INTO Armada (idArmada, idKategoriArmada, namaArmada, noPolisi, nomorRangka, tahunPembuatan, fotoArmada, priceArmada, statusKetersediaan) VALUES
('ARM001', 'KAT01', 'Hino FB Medium Bus 31 Seat', 'B 7123 KJK', 'MHFGB1234AB000001', 2022, 'armanda/Medium Bus/1.webp', 1850000, 'Ready'),
('ARM002', 'KAT02', 'Hino RK8 Big Bus 59 Seat', 'B 7456 KCB', 'MHFGB1234AB000002', 2021, 'armanda/Big Bus/1.webp', 2750000, 'Booked'),
('ARM003', 'KAT03', 'Daihatsu Gran Max Blind Van', 'B 1234 KDA', 'MHKGB1234AB000003', 2023, 'armanda/Blind Van/1.webp', 450000, 'Ready'),
('ARM004', 'KAT04', 'Mitsubishi Canter FE 71 CDE', 'B 8888 KKC', 'MHMFE1234AB000004', 2022, 'armanda/Truck CDE/1.webp', 850000, 'Ready'),
('ARM005', 'KAT05', 'Isuzu Elf NMR 71 CDD', 'B 2345 KDE', 'MHCNM1234AB000005', 2023, 'armanda/Truck CDD/1.webp', 1150000, 'Booked'),
('ARM006', 'KAT06', 'Mitsubishi Fuso Fighter FN', 'B 7789 KJL', 'MHMFF1234AB000006', 2021, 'armanda/Truck Fuso/1.webp', 2200000, 'In Use'),
('ARM007', 'KAT07', 'Hino Ranger Wingbox FM', 'B 4321 KFG', 'MHFFM1234AB000007', 2022, 'armanda/Truck Wingbox/1.webp', 2600000, 'Ready'),
('ARM008', 'KAT08', 'Toyota Hiace Premio 14 Seat', 'B 7901 KCD', 'MHFHC1234AB000008', 2024, 'armanda/Toyota HIACE/1.webp', 1350000, 'Ready'),
('ARM009', 'KAT09', 'Isuzu Elf Long 19 Seat', 'B 7567 KLM', 'MHCEL1234AB000009', 2022, 'armanda/Isuzu ELF/1.jpg', 1100000, 'Maintenance');

-- Orders
INSERT INTO Orders (idOrder, idStaff, idKlien, idJenisLayanan, tanggalOrder, lokasiTujuan, lokasiJemput, tglMulaiSewa, tglSelesaiSewa, totalPrice, statusOrder) VALUES
('ORD26090001', 'STF002', 'KLN0002', 'JNS2', '2026-09-05', 'Bandung', 'Jakarta Selatan', '2026-09-10', '2026-09-12', 5550000, 'Completed'),
('ORD26110001', 'STF003', 'KLN0004', 'JNS2', '2026-11-20', 'Yogyakarta', 'Jakarta Selatan', '2026-12-20', '2026-12-22', 8250000, 'Confirmed'),
('ORD26110002', 'STF002', 'KLN0005', 'JNS1', '2026-11-25', 'Karawang', 'Bekasi', '2026-11-27', '2026-11-30', 8800000, 'In-Progress'),
('ORD26110003', 'STF003', 'KLN0001', 'JNS1', '2026-11-28', 'Tangerang', 'Jakarta Pusat', '2026-12-05', '2026-12-07', 3450000, 'Pending');

-- DetailOrder (idDetail terisi otomatis / AUTO_INCREMENT)
INSERT INTO DetailOrder (idOrder, idArmada, idDriver, jumlahUnit, hargaSatuan, notes) VALUES
('ORD26090001', 'ARM001', 'DRV001', 1, 1850000, NULL),
('ORD26110001', 'ARM002', 'DRV002', 1, 2750000, 'Study tour, penjemputan pukul 05.00 di area sekolah'),
('ORD26110002', 'ARM006', 'DRV006', 1, 2200000, 'Muatan palet, bongkar di gudang klien Karawang'),
('ORD26110003', 'ARM005', 'DRV005', 1, 1150000, NULL);

-- Payment
INSERT INTO Payment (idPayment, idOrder, tanggalBayar, metodeBayar, jenisPembayaran, jumlahBayar, buktiPembayaran, statusPembayaran) VALUES
('PAY26090001', 'ORD26090001', '2026-09-06', 'Bank Transfer', 'Full', 5550000, 'bukti/pay26090001.jpg', 'Berhasil'),
('PAY26110001', 'ORD26110001', '2026-11-21', 'Virtual Account', 'DP', 4125000, 'bukti/pay26110001.jpg', 'Berhasil'),
('PAY26110002', 'ORD26110002', '2026-11-25', 'Bank Transfer', 'DP', 4400000, 'bukti/pay26110002.jpg', 'Berhasil'),
('PAY26110003', 'ORD26110003', '2026-11-29', 'QRIS', 'DP', 1000000, 'bukti/pay26110003.jpg', 'Menunggu Verifikasi');

-- KlaimAsuransi (asuransi per armada; driver pengaju sesuai tugas di DetailOrder)
INSERT INTO KlaimAsuransi (idKlaim, idArmada, idDriver, idStaff, tanggalKejadian, lokasiKejadian, jenisKejadian, kronologi, estimasiKerugian, buktiKejadian, tanggalPengajuan, statusKlaim, nilaiDisetujui, catatanStaff) VALUES
('KLM26090001', 'ARM001', 'DRV001', 'STF004', '2026-09-11', 'Tol Cipularang KM 97, arah Jakarta', 'Kerusakan Armada', 'Ban belakang kanan pecah di turunan tol. Bus menepi dengan aman di bahu jalan dan ban diganti dengan ban cadangan. Tidak ada penumpang terluka.', 2500000, 'klaim/klm26090001.jpg', '2026-09-12', 'Disetujui', 2000000, 'Disetujui sesuai kwitansi bengkel, dipotong risiko sendiri Rp500.000'),
('KLM26090002', 'ARM001', 'DRV001', 'STF006', '2026-09-12', 'Rest area KM 88 Tol Cipularang', 'Lainnya', 'Kaca samping bus tergores saat parkir di rest area. Pelaku tidak diketahui dan tidak ada barang yang hilang.', 750000, 'klaim/klm26090002.jpg', '2026-09-14', 'Ditolak', NULL, 'Kerusakan ringan di bawah batas minimal klaim polis, diperbaiki dengan biaya operasional'),
('KLM26110001', 'ARM006', 'DRV006', 'STF002', '2026-11-28', 'Tol Jakarta-Cikampek KM 34, arah Karawang', 'Kecelakaan', 'Truk diserempet kendaraan lain saat pindah lajur. Spion kiri patah dan bak samping penyok. Muatan aman, tidak ada korban.', 3500000, 'klaim/klm26110001.jpg', '2026-11-28', 'Diajukan', NULL, NULL),
('KLM26110002', 'ARM006', 'DRV006', 'STF002', '2026-11-29', 'Gudang klien, Kawasan Industri KIIC Karawang', 'Kerusakan Armada', 'Pintu bak samping penyok tertabrak forklift saat bongkar muat palet di gudang klien. Truk masih bisa jalan dan muatan aman.', 1800000, 'klaim/klm26110002.jpg', '2026-11-29', 'Diproses', NULL, 'Menunggu hasil survei bengkel rekanan'),
('KLM26110003', 'ARM006', 'DRV006', 'STF002', '2026-11-30', 'Jl. Raya Karawang Barat, dekat gerbang tol Karawang Barat', 'Bencana Alam', 'Hujan deras menyebabkan banjir setinggi sekitar 40 cm. Mesin truk mati di genangan dan harus diderek ke bengkel terdekat.', NULL, 'klaim/klm26110003.jpg', '2026-11-30', 'Diajukan', NULL, NULL);
