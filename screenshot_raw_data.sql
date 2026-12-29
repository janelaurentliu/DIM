-- =========================================================
-- PT KUDA KENCANA - query untuk screenshot TABLE & RAW DATA
-- Klik ikon petir (Execute) -> muncul tab Result 1 s/d Result 12 di bawah
-- =========================================================
USE kudakencana;

-- 1. Daftar tabel + jumlah baris (untuk screenshot "TABLE")
SELECT 'KategoriStaff' AS namaTabel, COUNT(*) AS jumlahBaris FROM KategoriStaff
UNION ALL SELECT 'Staff', COUNT(*) FROM Staff
UNION ALL SELECT 'Klien', COUNT(*) FROM Klien
UNION ALL SELECT 'JenisLayanan', COUNT(*) FROM JenisLayanan
UNION ALL SELECT 'Driver', COUNT(*) FROM Driver
UNION ALL SELECT 'KategoriArmada', COUNT(*) FROM KategoriArmada
UNION ALL SELECT 'Armada', COUNT(*) FROM Armada
UNION ALL SELECT 'Orders', COUNT(*) FROM Orders
UNION ALL SELECT 'DetailOrder', COUNT(*) FROM DetailOrder
UNION ALL SELECT 'Payment', COUNT(*) FROM Payment
UNION ALL SELECT 'KlaimAsuransi', COUNT(*) FROM KlaimAsuransi;

-- 2. RAW DATA per tabel
SELECT * FROM KategoriStaff;
SELECT * FROM Staff;
SELECT * FROM Klien;
SELECT * FROM JenisLayanan;
SELECT * FROM Driver;
SELECT * FROM KategoriArmada;
SELECT * FROM Armada;
SELECT * FROM Orders;
SELECT * FROM DetailOrder;
SELECT * FROM Payment;
SELECT * FROM KlaimAsuransi;
