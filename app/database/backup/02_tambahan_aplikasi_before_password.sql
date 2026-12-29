-- =========================================================
-- TAMBAHAN UNTUK APLIKASI WEB (dijalankan setelah 01_kudakencana_revisi.sql)
-- 1. Kolom passwordHash untuk login Klien, Staff & Driver (hash bcrypt, bukan teks asli)
-- 2. Tabel PermintaanArmada: kebutuhan kategori armada yang diajukan klien
--    sebelum Tim Operasional mengalokasikan unit di DetailOrder
-- =========================================================

ALTER TABLE Klien ADD COLUMN passwordHash VARCHAR(255) NULL;
ALTER TABLE Staff ADD COLUMN passwordHash VARCHAR(255) NULL;
ALTER TABLE Driver ADD COLUMN passwordHash VARCHAR(255) NULL;

CREATE TABLE PermintaanArmada (
    idOrder CHAR(11) NOT NULL,
    idKategoriArmada CHAR(5) NOT NULL,
    jumlah INT NOT NULL,
    CONSTRAINT pk_permintaan_armada PRIMARY KEY (idOrder, idKategoriArmada),
    CONSTRAINT chk_jumlah_permintaan CHECK (jumlah > 0),
    CONSTRAINT fk_permintaan_order FOREIGN KEY (idOrder) REFERENCES Orders(idOrder) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_permintaan_kategori FOREIGN KEY (idKategoriArmada) REFERENCES KategoriArmada(idKategoriArmada) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- Password awal semua akun contoh: kudakencana
UPDATE Klien SET passwordHash = '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe';
UPDATE Staff SET passwordHash = '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe';
UPDATE Driver SET passwordHash = '$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe';

-- =========================================================
-- 3. SkemaPembayaran: skema pembayaran order.
--    Pembayaran pertama: DP atau Full. Setelah DP, klien boleh memilih
--    Cicilan 3x / Cicilan 6x: sisa tagihan (totalPrice - nominalAwal) dibagi
--    menjadi 3 atau 6 kali pembayaran yang sama (tanpa bunga, tanpa jatuh tempo
--    bulanan), dibulatkan ke atas ke ribuan; pembayaran terakhir menyesuaikan
--    dan dicatat sebagai Pelunasan.
--    nominalAwal = jumlah yang sudah dibayar (DP) saat cicilan dipilih.
-- =========================================================
CREATE TABLE SkemaPembayaran (
    idOrder CHAR(11) NOT NULL,
    skema ENUM('Full', 'DP', 'Cicilan 3x', 'Cicilan 6x') NOT NULL,
    nominalAwal DECIMAL(15,0) NOT NULL DEFAULT 0,
    CONSTRAINT chk_nominal_awal CHECK (nominalAwal >= 0),
    CONSTRAINT pk_skema_pembayaran PRIMARY KEY (idOrder),
    CONSTRAINT fk_skema_order FOREIGN KEY (idOrder) REFERENCES Orders(idOrder) ON UPDATE CASCADE ON DELETE CASCADE
);

-- =========================================================
-- 4. PengingatPembayaran: reminder tagihan yang dikirim staff ke klien
-- =========================================================
CREATE TABLE PengingatPembayaran (
    idPengingat INT NOT NULL AUTO_INCREMENT,
    idOrder CHAR(11) NOT NULL,
    idStaff CHAR(6) NOT NULL,
    tanggalKirim DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    jatuhTempo DATE NULL,
    nominal DECIMAL(15,0) NOT NULL,
    pesan VARCHAR(255) NOT NULL,
    statusBaca ENUM('Belum Dibaca', 'Dibaca') NOT NULL DEFAULT 'Belum Dibaca',
    CONSTRAINT pk_pengingat PRIMARY KEY (idPengingat),
    CONSTRAINT chk_nominal_pengingat CHECK (nominal > 0),
    CONSTRAINT fk_pengingat_order FOREIGN KEY (idOrder) REFERENCES Orders(idOrder) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_pengingat_staff FOREIGN KEY (idStaff) REFERENCES Staff(idStaff) ON UPDATE CASCADE ON DELETE RESTRICT
);
