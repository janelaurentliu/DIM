-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: kudakencana
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `armada`
--

DROP TABLE IF EXISTS `armada`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `armada` (
  `idArmada` char(6) NOT NULL,
  `idKategoriArmada` char(5) NOT NULL,
  `namaArmada` varchar(100) NOT NULL,
  `noPolisi` varchar(11) NOT NULL,
  `nomorRangka` char(17) NOT NULL,
  `tahunPembuatan` year NOT NULL,
  `fotoArmada` varchar(255) DEFAULT NULL,
  `priceArmada` decimal(12,0) NOT NULL,
  `statusKetersediaan` enum('Ready','Booked','In Use','Maintenance') NOT NULL DEFAULT 'Ready',
  PRIMARY KEY (`idArmada`),
  UNIQUE KEY `noPolisi` (`noPolisi`),
  UNIQUE KEY `nomorRangka` (`nomorRangka`),
  KEY `fk_armada_kategori` (`idKategoriArmada`),
  CONSTRAINT `fk_armada_kategori` FOREIGN KEY (`idKategoriArmada`) REFERENCES `kategoriarmada` (`idKategoriArmada`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_id_armada` CHECK (regexp_like(`idArmada`,_utf8mb4'^ARM[0-9]{3}$')),
  CONSTRAINT `chk_no_polisi` CHECK (regexp_like(`noPolisi`,_utf8mb4'^[A-Z]{1,2} [0-9]{1,4} [A-Z]{1,3}$')),
  CONSTRAINT `chk_nomor_rangka` CHECK (regexp_like(`nomorRangka`,_utf8mb4'^[A-HJ-NPR-Z0-9]{17}$')),
  CONSTRAINT `chk_price_armada` CHECK ((`priceArmada` > 0)),
  CONSTRAINT `chk_tahun_pembuatan` CHECK ((`tahunPembuatan` >= 2000))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `armada`
--

LOCK TABLES `armada` WRITE;
/*!40000 ALTER TABLE `armada` DISABLE KEYS */;
INSERT INTO `armada` VALUES ('ARM001','KAT01','Hino FB Medium Bus 31 Seat','B 7123 KJK','MHFGB1234AB000001',2022,'armanda/Medium Bus/1.webp',1850000,'Ready'),('ARM002','KAT02','Hino RK8 Big Bus 59 Seat','B 7456 KCB','MHFGB1234AB000002',2021,'armanda/Big Bus/1.webp',2750000,'Booked'),('ARM003','KAT03','Daihatsu Gran Max Blind Van','B 1234 KDA','MHKGB1234AB000003',2023,'armanda/Blind Van/1.webp',450000,'Booked'),('ARM004','KAT04','Mitsubishi Canter FE 71 CDE','B 8888 KKC','MHMFE1234AB000004',2022,'armanda/Truck CDE/1.webp',850000,'Ready'),('ARM005','KAT05','Isuzu Elf NMR 71 CDD','B 2345 KDE','MHCNM1234AB000005',2023,'armanda/Truck CDD/1.webp',1150000,'Booked'),('ARM006','KAT06','Mitsubishi Fuso Fighter FN','B 7789 KJL','MHMFF1234AB000006',2021,'armanda/Truck Fuso/1.webp',2200000,'Ready'),('ARM007','KAT07','Hino Ranger Wingbox FM','B 4321 KFG','MHFFM1234AB000007',2022,'armanda/Truck Wingbox/1.webp',2600000,'Ready'),('ARM008','KAT08','Toyota Hiace Premio 14 Seat','B 7901 KCD','MHFHC1234AB000008',2024,'armanda/Toyota HIACE/1.webp',1350000,'Booked'),('ARM009','KAT09','Isuzu Elf Long 19 Seat','B 7567 KLM','MHCEL1234AB000009',2022,'armanda/Isuzu ELF/1.jpg',1100000,'Maintenance');
/*!40000 ALTER TABLE `armada` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `detailorder`
--

DROP TABLE IF EXISTS `detailorder`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `detailorder` (
  `idDetail` int NOT NULL AUTO_INCREMENT,
  `idOrder` char(11) NOT NULL,
  `idArmada` char(6) NOT NULL,
  `idDriver` char(6) NOT NULL,
  `jumlahUnit` int NOT NULL DEFAULT '1',
  `hargaSatuan` decimal(12,0) NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idDetail`),
  UNIQUE KEY `uq_detail_order` (`idOrder`,`idArmada`,`idDriver`),
  KEY `fk_detail_armada` (`idArmada`),
  KEY `fk_detail_driver` (`idDriver`),
  CONSTRAINT `fk_detail_armada` FOREIGN KEY (`idArmada`) REFERENCES `armada` (`idArmada`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_detail_driver` FOREIGN KEY (`idDriver`) REFERENCES `driver` (`idDriver`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_detail_order` FOREIGN KEY (`idOrder`) REFERENCES `orders` (`idOrder`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_harga_satuan` CHECK ((`hargaSatuan` > 0)),
  CONSTRAINT `chk_jumlah_unit` CHECK ((`jumlahUnit` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `detailorder`
--

LOCK TABLES `detailorder` WRITE;
/*!40000 ALTER TABLE `detailorder` DISABLE KEYS */;
INSERT INTO `detailorder` VALUES (1,'ORD26090001','ARM001','DRV001',1,1850000,NULL),(2,'ORD26110001','ARM002','DRV002',1,2750000,'Study tour, penjemputan pukul 05.00 di area sekolah'),(3,'ORD26110002','ARM006','DRV006',1,2200000,'Muatan palet, bongkar di gudang klien Karawang'),(4,'ORD26110003','ARM005','DRV005',1,1150000,NULL),(5,'ORD26120002','ARM002','DRV004',1,2750000,NULL),(6,'ORD26120002','ARM003','DRV007',1,450000,NULL),(7,'ORD26120002','ARM008','DRV008',1,1350000,NULL);
/*!40000 ALTER TABLE `detailorder` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `driver`
--

DROP TABLE IF EXISTS `driver`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `driver` (
  `idDriver` char(6) NOT NULL,
  `namaDriver` varchar(100) NOT NULL,
  `noTelpDriver` varchar(15) NOT NULL,
  `email` varchar(100) NOT NULL,
  `tanggalMulaiPenugasan` date DEFAULT NULL,
  `tanggalSelesaiPenugasan` date DEFAULT NULL,
  `statusPenugasan` enum('Available','Assigned','On-The-Road','Completed') NOT NULL DEFAULT 'Available',
  `passwordHash` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idDriver`),
  UNIQUE KEY `uq_email_driver` (`email`),
  CONSTRAINT `chk_email_driver` CHECK (regexp_like(`email`,_utf8mb4'^[^@]+@[^@]+\\.[^@]+$')),
  CONSTRAINT `chk_id_driver` CHECK (regexp_like(`idDriver`,_utf8mb4'^DRV[0-9]{3}$')),
  CONSTRAINT `chk_tanggal_penugasan` CHECK (((`tanggalSelesaiPenugasan` is null) or (`tanggalMulaiPenugasan` is null) or (`tanggalSelesaiPenugasan` >= `tanggalMulaiPenugasan`))),
  CONSTRAINT `chk_telp_driver` CHECK (regexp_like(`noTelpDriver`,_utf8mb4'^08[0-9]{8,13}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `driver`
--

LOCK TABLES `driver` WRITE;
/*!40000 ALTER TABLE `driver` DISABLE KEYS */;
INSERT INTO `driver` VALUES ('DRV001','Slamet Riyadi','081522220001','slamet.riyadi@kudakencana.com','2026-09-10','2026-09-12','Completed','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV002','Joko Purnomo','081522220002','joko.purnomo@kudakencana.com','2026-12-20','2026-12-22','Assigned','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV003','Eko Prasetyo','081522220003','eko.prasetyo@kudakencana.com','2026-09-25','2026-09-27','Completed','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV004','Taufik Hidayat','081522220004','taufik.hidayat@kudakencana.com','2026-12-31','2027-01-09','Assigned','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV005','Dedi Kurniawan','081522220005','dedi.kurniawan@kudakencana.com','2026-12-05','2026-12-07','Assigned','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV006','Yusuf Maulana','081522220006','yusuf.maulana@kudakencana.com','2026-11-27','2026-11-30','Completed','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV007','Wahyu Setiawan','081522220007','wahyu.setiawan@kudakencana.com','2026-12-31','2027-01-09','Assigned','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('DRV008','Rizky Ramadhan','081522220008','rizky.ramadhan@kudakencana.com','2026-12-31','2027-01-09','Assigned','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe');
/*!40000 ALTER TABLE `driver` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jenislayanan`
--

DROP TABLE IF EXISTS `jenislayanan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jenislayanan` (
  `idJenisLayanan` char(4) NOT NULL,
  `namaJenisLayanan` varchar(50) NOT NULL,
  PRIMARY KEY (`idJenisLayanan`),
  UNIQUE KEY `namaJenisLayanan` (`namaJenisLayanan`),
  CONSTRAINT `chk_id_jenis_layanan` CHECK (regexp_like(`idJenisLayanan`,_utf8mb4'^JNS[0-9]$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jenislayanan`
--

LOCK TABLES `jenislayanan` WRITE;
/*!40000 ALTER TABLE `jenislayanan` DISABLE KEYS */;
INSERT INTO `jenislayanan` VALUES ('JNS1','Angkutan Barang'),('JNS2','Jemputan Karyawan');
/*!40000 ALTER TABLE `jenislayanan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kategoriarmada`
--

DROP TABLE IF EXISTS `kategoriarmada`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kategoriarmada` (
  `idKategoriArmada` char(5) NOT NULL,
  `namaKategoriArmada` varchar(50) NOT NULL,
  `deskripsi` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idKategoriArmada`),
  UNIQUE KEY `namaKategoriArmada` (`namaKategoriArmada`),
  CONSTRAINT `chk_id_kategori_armada` CHECK (regexp_like(`idKategoriArmada`,_utf8mb4'^KAT[0-9]{2}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kategoriarmada`
--

LOCK TABLES `kategoriarmada` WRITE;
/*!40000 ALTER TABLE `kategoriarmada` DISABLE KEYS */;
INSERT INTO `kategoriarmada` VALUES ('KAT01','Medium Bus','Kapasitas 25-35 penumpang, cocok untuk rombongan kecil dan perjalanan wisata.'),('KAT02','Big Bus','Kapasitas 45-59 penumpang, cocok untuk rombongan besar, study tour, dan gathering.'),('KAT03','Blind Van','Armada barang tertutup kapasitas kecil (maks 700 kg), cocok untuk pengiriman paket atau logistik dalam kota.'),('KAT04','Truck CDE','Truk engkel 4 roda kapasitas 2-2.5 ton, cocok untuk pindahan rumah, kargo ringan, dan distribusi dalam kota.'),('KAT05','Truck CDD','Truk double 6 roda kapasitas 4-5 ton, cocok untuk distribusi barang grosir, material, dan kargo antarkota.'),('KAT06','Truck Fuso','Truk besar kapasitas 7-8 ton dengan bak luas, cocok untuk logistik berat, proyek konstruksi, dan muatan besar.'),('KAT07','Truck Wingbox','Truk besar dengan pintu samping buka-tutup otomatis, cocok untuk bongkar muat cepat barang pabrikan atau palet.'),('KAT08','Toyota HIACE','Minibus nyaman kapasitas 10-15 penumpang, cocok untuk perjalanan keluarga, wisata rombongan kecil, atau VIP.'),('KAT09','Isuzu ELF','Microbus kapasitas 15-19 penumpang, cocok untuk travel antarkota, antar-jemput karyawan, dan wisata rombongan.');
/*!40000 ALTER TABLE `kategoriarmada` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kategoristaff`
--

DROP TABLE IF EXISTS `kategoristaff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kategoristaff` (
  `idKategoriStaff` char(4) NOT NULL,
  `namaKategori` varchar(50) NOT NULL,
  `deskripsiJobdesc` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idKategoriStaff`),
  UNIQUE KEY `namaKategori` (`namaKategori`),
  CONSTRAINT `chk_id_kategori_staff` CHECK (regexp_like(`idKategoriStaff`,_utf8mb4'^KS[0-9]{2}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kategoristaff`
--

LOCK TABLES `kategoristaff` WRITE;
/*!40000 ALTER TABLE `kategoristaff` DISABLE KEYS */;
INSERT INTO `kategoristaff` VALUES ('KS01','Operasional','Mengatur jadwal armada, penugasan driver, dan koordinasi operasional harian.'),('KS02','Customer Service','Melayani pertanyaan klien, menerima pesanan, dan menangani keluhan pelanggan.'),('KS03','Finance','Mengelola pembayaran, verifikasi bukti transfer, invoice, dan laporan keuangan.'),('KS04','Marketing','Menjalankan promosi, menjalin relasi dengan klien korporat, dan mencari klien baru.'),('KS05','Manajemen','Mengawasi seluruh kegiatan perusahaan dan mengambil keputusan strategis.');
/*!40000 ALTER TABLE `kategoristaff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `klaimasuransi`
--

DROP TABLE IF EXISTS `klaimasuransi`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `klaimasuransi` (
  `idKlaim` char(11) NOT NULL,
  `idDriver` char(6) NOT NULL,
  `idArmada` char(6) NOT NULL,
  `idStaff` char(6) NOT NULL,
  `tanggalKejadian` date NOT NULL,
  `lokasiKejadian` varchar(255) NOT NULL,
  `jenisKejadian` enum('Kecelakaan','Kerusakan Armada','Kehilangan Barang','Bencana Alam','Lainnya') NOT NULL,
  `kronologi` varchar(1000) NOT NULL,
  `estimasiKerugian` decimal(15,0) DEFAULT NULL,
  `buktiKejadian` varchar(255) NOT NULL,
  `tanggalPengajuan` date NOT NULL,
  `statusKlaim` enum('Diajukan','Diproses','Disetujui','Ditolak') NOT NULL DEFAULT 'Diajukan',
  `nilaiDisetujui` decimal(15,0) DEFAULT NULL,
  `catatanStaff` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idKlaim`),
  KEY `fk_klaim_driver` (`idDriver`),
  KEY `fk_klaim_armada` (`idArmada`),
  KEY `fk_klaim_staff` (`idStaff`),
  CONSTRAINT `fk_klaim_armada` FOREIGN KEY (`idArmada`) REFERENCES `armada` (`idArmada`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_klaim_driver` FOREIGN KEY (`idDriver`) REFERENCES `driver` (`idDriver`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_klaim_staff` FOREIGN KEY (`idStaff`) REFERENCES `staff` (`idStaff`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_estimasi_kerugian` CHECK (((`estimasiKerugian` is null) or (`estimasiKerugian` > 0))),
  CONSTRAINT `chk_id_klaim` CHECK (regexp_like(`idKlaim`,_utf8mb4'^KLM[0-9]{8}$')),
  CONSTRAINT `chk_nilai_disetujui` CHECK ((((`statusKlaim` = _utf8mb4'Disetujui') and (`nilaiDisetujui` > 0)) or ((`statusKlaim` <> _utf8mb4'Disetujui') and (`nilaiDisetujui` is null)))),
  CONSTRAINT `chk_tanggal_klaim` CHECK ((`tanggalKejadian` <= `tanggalPengajuan`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `klaimasuransi`
--

LOCK TABLES `klaimasuransi` WRITE;
/*!40000 ALTER TABLE `klaimasuransi` DISABLE KEYS */;
INSERT INTO `klaimasuransi` VALUES ('KLM26090001','DRV001','ARM001','STF004','2026-09-11','Tol Cipularang KM 97, arah Jakarta','Kerusakan Armada','Ban belakang kanan pecah di turunan tol. Bus menepi dengan aman di bahu jalan dan ban diganti dengan ban cadangan. Tidak ada penumpang terluka.',2500000,'klaim/klm26090001.jpg','2026-09-12','Disetujui',2000000,'Disetujui sesuai kwitansi bengkel, dipotong risiko sendiri Rp500.000'),('KLM26090002','DRV001','ARM001','STF006','2026-09-12','Rest area KM 88 Tol Cipularang','Lainnya','Kaca samping bus tergores saat parkir di rest area. Pelaku tidak diketahui dan tidak ada barang yang hilang.',750000,'klaim/klm26090002.jpg','2026-09-14','Ditolak',NULL,'Kerusakan ringan di bawah batas minimal klaim polis, diperbaiki dengan biaya operasional'),('KLM26110001','DRV006','ARM006','STF002','2026-11-28','Tol Jakarta-Cikampek KM 34, arah Karawang','Kecelakaan','Truk diserempet kendaraan lain saat pindah lajur. Spion kiri patah dan bak samping penyok. Muatan aman, tidak ada korban.',3500000,'klaim/klm26110001.jpg','2026-11-28','Diajukan',NULL,NULL),('KLM26110002','DRV006','ARM006','STF002','2026-11-29','Gudang klien, Kawasan Industri KIIC Karawang','Kerusakan Armada','Pintu bak samping penyok tertabrak forklift saat bongkar muat palet di gudang klien. Truk masih bisa jalan dan muatan aman.',1800000,'klaim/klm26110002.jpg','2026-11-29','Diproses',NULL,'Menunggu hasil survei bengkel rekanan'),('KLM26110003','DRV006','ARM006','STF002','2026-11-30','Jl. Raya Karawang Barat, dekat gerbang tol Karawang Barat','Bencana Alam','Hujan deras menyebabkan banjir setinggi sekitar 40 cm. Mesin truk mati di genangan dan harus diderek ke bengkel terdekat.',NULL,'klaim/klm26110003.jpg','2026-11-30','Diajukan',NULL,NULL),('KLM26120001','DRV006','ARM006','STF002','2026-11-30','bks','Kecelakaan','yaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',150000000,'storage/klaim/klm26120001.jpg','2026-12-14','Diproses',NULL,NULL);
/*!40000 ALTER TABLE `klaimasuransi` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `klien`
--

DROP TABLE IF EXISTS `klien`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `klien` (
  `idKlien` char(7) NOT NULL,
  `namaKlien` varchar(100) NOT NULL,
  `namaPerusahaan` varchar(100) NOT NULL,
  `noTelp` varchar(15) NOT NULL,
  `email` varchar(100) NOT NULL,
  `alamat` varchar(150) NOT NULL,
  `passwordHash` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idKlien`),
  UNIQUE KEY `email` (`email`),
  CONSTRAINT `chk_email_klien` CHECK (regexp_like(`email`,_utf8mb4'^[^@]+@[^@]+\\.[^@]+$')),
  CONSTRAINT `chk_id_klien` CHECK (regexp_like(`idKlien`,_utf8mb4'^KLN[0-9]{4}$')),
  CONSTRAINT `chk_telp_klien` CHECK (regexp_like(`noTelp`,_utf8mb4'^0[0-9]{8,14}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `klien`
--

LOCK TABLES `klien` WRITE;
/*!40000 ALTER TABLE `klien` DISABLE KEYS */;
INSERT INTO `klien` VALUES ('KLN0001','Hendra Gunawan','PT Maju Jaya Sentosa','081311110001','hendra@majujaya.co.id','Jl. Sudirman No. 45, Jakarta Pusat','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0002','Maya Anggraini','CV Berkah Wisata','081311110002','maya@berkahwisata.com','Jl. Gatot Subroto No. 12, Jakarta Selatan','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0003','Rudi Hartono','PT Nusantara Teknologi','0215550003','rudi.h@nusantaratech.id','Jl. Thamrin No. 88, Jakarta Pusat','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0004','Lina Marlina','SMA Negeri 8 Jakarta','081311110004','lina.marlina@sman8jkt.sch.id','Jl. Taman Bukit Duri No. 1, Jakarta Selatan','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0005','Fajar Nugroho','PT Sinar Abadi Logistik','081311110005','fajar@sinarabadi.co.id','Jl. Raya Bekasi KM 22, Bekasi','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0006','Ayu Permata','Ayu Wedding Organizer','081311110006','ayu@ayuwo.com','Jl. Margonda Raya No. 100, Depok','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0007','Bambang Susilo','Universitas Pelita Bangsa','081311110007','bambang@pelitabangsa.ac.id','Jl. Inspeksi Kalimalang, Bekasi','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0008','Citra Dewanti','PT Bumi Raya Properti','081311110008','citra@bumiraya.co.id','Jl. BSD Raya Barat No. 7, Tangerang Selatan','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('KLN0009','jerome','polin','0812247338009','jerome@majujaya.co.id','kemang','$2y$10$LtoUKAM1.qpdU8PqHYwf8.17yutz2Ar2jiDGT7eVTpSheoHOorPAW');
/*!40000 ALTER TABLE `klien` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `idOrder` char(11) NOT NULL,
  `idStaff` char(6) NOT NULL,
  `idKlien` char(7) NOT NULL,
  `idJenisLayanan` char(4) NOT NULL,
  `tanggalOrder` date NOT NULL,
  `lokasiTujuan` varchar(255) NOT NULL,
  `lokasiJemput` varchar(255) NOT NULL,
  `tglMulaiSewa` date NOT NULL,
  `tglSelesaiSewa` date NOT NULL,
  `totalPrice` decimal(15,0) NOT NULL,
  `statusOrder` enum('Pending','Confirmed','In-Progress','Completed','Canceled') NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (`idOrder`),
  KEY `fk_order_staff` (`idStaff`),
  KEY `fk_order_klien` (`idKlien`),
  KEY `fk_order_jenislayanan` (`idJenisLayanan`),
  CONSTRAINT `fk_order_jenislayanan` FOREIGN KEY (`idJenisLayanan`) REFERENCES `jenislayanan` (`idJenisLayanan`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_order_klien` FOREIGN KEY (`idKlien`) REFERENCES `klien` (`idKlien`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_order_staff` FOREIGN KEY (`idStaff`) REFERENCES `staff` (`idStaff`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_id_order` CHECK (regexp_like(`idOrder`,_utf8mb4'^ORD[0-9]{8}$')),
  CONSTRAINT `chk_tanggal_order` CHECK ((`tanggalOrder` <= `tglMulaiSewa`)),
  CONSTRAINT `chk_tanggal_sewa` CHECK ((`tglSelesaiSewa` >= `tglMulaiSewa`)),
  CONSTRAINT `chk_total_price` CHECK ((`totalPrice` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES ('ORD26090001','STF002','KLN0002','JNS2','2026-09-05','Bandung','Jakarta Selatan','2026-09-10','2026-09-12',5550000,'Completed'),('ORD26110001','STF003','KLN0004','JNS2','2026-11-20','Yogyakarta','Jakarta Selatan','2026-12-20','2026-12-22',8250000,'Confirmed'),('ORD26110002','STF002','KLN0005','JNS1','2026-11-25','Karawang','Bekasi','2026-11-27','2026-11-30',8800000,'Completed'),('ORD26110003','STF003','KLN0001','JNS1','2026-11-28','Tangerang','Jakarta Pusat','2026-12-05','2026-12-07',3450000,'Pending'),('ORD26120001','STF003','KLN0009','JNS2','2026-12-14','kemang','kebon jeruk','2026-12-16','2026-12-19',7400000,'Confirmed'),('ORD26120002','STF003','KLN0009','JNS2','2026-12-14','kemang','bandung','2026-12-31','2027-01-09',45500000,'Pending'),('ORD26120003','STF003','KLN0009','JNS2','2026-12-14','kemang','kebon jeruk','2027-01-07','2027-01-28',40700000,'Pending'),('ORD26120004','STF003','KLN0009','JNS2','2026-12-14','kemang','kebon jeruk','2026-12-23','2026-12-24',5500000,'Pending'),('ORD26120005','STF003','KLN0009','JNS2','2026-12-17','kemang','kebon jeruk','2027-01-14','2027-01-29',44000000,'Pending');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment`
--

DROP TABLE IF EXISTS `payment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment` (
  `idPayment` char(11) NOT NULL,
  `idOrder` char(11) NOT NULL,
  `tanggalBayar` date NOT NULL,
  `metodeBayar` enum('Bank Transfer','Virtual Account','QRIS','Cash','Credit Card') NOT NULL,
  `jenisPembayaran` enum('DP','Cicilan','Pelunasan','Full') NOT NULL,
  `jumlahBayar` decimal(15,0) NOT NULL,
  `buktiPembayaran` varchar(255) DEFAULT NULL,
  `statusPembayaran` enum('Menunggu Verifikasi','Berhasil','Ditolak','Refund') NOT NULL DEFAULT 'Menunggu Verifikasi',
  PRIMARY KEY (`idPayment`),
  KEY `fk_payment_order` (`idOrder`),
  CONSTRAINT `fk_payment_order` FOREIGN KEY (`idOrder`) REFERENCES `orders` (`idOrder`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_bukti_bayar` CHECK (((`metodeBayar` = _utf8mb4'Cash') or (`buktiPembayaran` is not null))),
  CONSTRAINT `chk_id_payment` CHECK (regexp_like(`idPayment`,_utf8mb4'^PAY[0-9]{8}$')),
  CONSTRAINT `chk_jumlah_bayar` CHECK ((`jumlahBayar` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment`
--

LOCK TABLES `payment` WRITE;
/*!40000 ALTER TABLE `payment` DISABLE KEYS */;
INSERT INTO `payment` VALUES ('PAY26090001','ORD26090001','2026-09-06','Bank Transfer','Full',5550000,'bukti/pay26090001.jpg','Berhasil'),('PAY26110001','ORD26110001','2026-11-21','Virtual Account','DP',4125000,'bukti/pay26110001.jpg','Berhasil'),('PAY26110002','ORD26110002','2026-11-25','Bank Transfer','DP',4400000,'bukti/pay26110002.jpg','Berhasil'),('PAY26110003','ORD26110003','2026-11-29','QRIS','DP',1000000,'bukti/pay26110003.jpg','Berhasil'),('PAY26120001','ORD26120001','2026-12-14','Cash','DP',3700000,NULL,'Berhasil'),('PAY26120002','ORD26120001','2026-12-14','Cash','Cicilan',3700000,NULL,'Berhasil'),('PAY26120003','ORD26120002','2026-12-14','QRIS','DP',500000,'storage/bukti/pay26120003.jpg','Berhasil'),('PAY26120004','ORD26120004','2026-12-14','QRIS','DP',2750000,'storage/bukti/pay26120004.jpg','Menunggu Verifikasi'),('PAY26120005','ORD26120004','2026-12-14','Bank Transfer','Cicilan',917000,'storage/bukti/pay26120005.jpg','Menunggu Verifikasi'),('PAY26120006','ORD26120004','2026-12-14','Cash','Cicilan',917000,NULL,'Menunggu Verifikasi'),('PAY26120007','ORD26120004','2026-12-14','Cash','Pelunasan',916000,NULL,'Menunggu Verifikasi'),('PAY26120008','ORD26120005','2026-12-17','QRIS','Full',44000000,'storage/bukti/pay26120008.png','Berhasil');
/*!40000 ALTER TABLE `payment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pengingatpembayaran`
--

DROP TABLE IF EXISTS `pengingatpembayaran`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pengingatpembayaran` (
  `idPengingat` int NOT NULL AUTO_INCREMENT,
  `idOrder` char(11) NOT NULL,
  `idStaff` char(6) NOT NULL,
  `tanggalKirim` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `jatuhTempo` date DEFAULT NULL,
  `nominal` decimal(15,0) NOT NULL,
  `pesan` varchar(255) NOT NULL,
  `statusBaca` enum('Belum Dibaca','Dibaca') NOT NULL DEFAULT 'Belum Dibaca',
  PRIMARY KEY (`idPengingat`),
  KEY `fk_pengingat_order` (`idOrder`),
  KEY `fk_pengingat_staff` (`idStaff`),
  CONSTRAINT `fk_pengingat_order` FOREIGN KEY (`idOrder`) REFERENCES `orders` (`idOrder`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pengingat_staff` FOREIGN KEY (`idStaff`) REFERENCES `staff` (`idStaff`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_nominal_pengingat` CHECK ((`nominal` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pengingatpembayaran`
--

LOCK TABLES `pengingatpembayaran` WRITE;
/*!40000 ALTER TABLE `pengingatpembayaran` DISABLE KEYS */;
/*!40000 ALTER TABLE `pengingatpembayaran` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permintaanarmada`
--

DROP TABLE IF EXISTS `permintaanarmada`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permintaanarmada` (
  `idOrder` char(11) NOT NULL,
  `idKategoriArmada` char(5) NOT NULL,
  `jumlah` int NOT NULL,
  PRIMARY KEY (`idOrder`,`idKategoriArmada`),
  KEY `fk_permintaan_kategori` (`idKategoriArmada`),
  CONSTRAINT `fk_permintaan_kategori` FOREIGN KEY (`idKategoriArmada`) REFERENCES `kategoriarmada` (`idKategoriArmada`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_permintaan_order` FOREIGN KEY (`idOrder`) REFERENCES `orders` (`idOrder`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_jumlah_permintaan` CHECK ((`jumlah` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permintaanarmada`
--

LOCK TABLES `permintaanarmada` WRITE;
/*!40000 ALTER TABLE `permintaanarmada` DISABLE KEYS */;
INSERT INTO `permintaanarmada` VALUES ('ORD26120001','KAT01',1),('ORD26120002','KAT02',1),('ORD26120002','KAT03',1),('ORD26120002','KAT08',1),('ORD26120003','KAT01',1),('ORD26120004','KAT02',1),('ORD26120005','KAT02',1);
/*!40000 ALTER TABLE `permintaanarmada` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `skemapembayaran`
--

DROP TABLE IF EXISTS `skemapembayaran`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `skemapembayaran` (
  `idOrder` char(11) NOT NULL,
  `skema` enum('Full','DP','Cicilan 3x','Cicilan 6x') NOT NULL,
  `nominalAwal` decimal(15,0) NOT NULL DEFAULT '0',
  PRIMARY KEY (`idOrder`),
  CONSTRAINT `fk_skema_order` FOREIGN KEY (`idOrder`) REFERENCES `orders` (`idOrder`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_nominal_awal` CHECK ((`nominalAwal` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `skemapembayaran`
--

LOCK TABLES `skemapembayaran` WRITE;
/*!40000 ALTER TABLE `skemapembayaran` DISABLE KEYS */;
INSERT INTO `skemapembayaran` VALUES ('ORD26120004','Cicilan 3x',2750000),('ORD26120005','Full',0);
/*!40000 ALTER TABLE `skemapembayaran` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff`
--

DROP TABLE IF EXISTS `staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff` (
  `idStaff` char(6) NOT NULL,
  `idKategoriStaff` char(4) NOT NULL,
  `namaStaff` varchar(100) NOT NULL,
  `jabatan` enum('Staff','Manager') NOT NULL DEFAULT 'Staff',
  `email` varchar(100) NOT NULL,
  `noTelp` varchar(15) NOT NULL,
  `passwordHash` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idStaff`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_staff_kategori` (`idKategoriStaff`),
  CONSTRAINT `fk_staff_kategori` FOREIGN KEY (`idKategoriStaff`) REFERENCES `kategoristaff` (`idKategoriStaff`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_email_staff` CHECK ((`email` like _utf8mb4'%@kudakencana.com')),
  CONSTRAINT `chk_id_staff` CHECK (regexp_like(`idStaff`,_utf8mb4'^STF[0-9]{3}$')),
  CONSTRAINT `chk_telp_staff` CHECK (regexp_like(`noTelp`,_utf8mb4'^08[0-9]{8,13}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff`
--

LOCK TABLES `staff` WRITE;
/*!40000 ALTER TABLE `staff` DISABLE KEYS */;
INSERT INTO `staff` VALUES ('STF001','KS05','Rina Kusuma','Manager','rina.kusuma@kudakencana.com','081234567801','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('STF002','KS01','Budi Santoso','Staff','budi.santoso@kudakencana.com','081234567802','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('STF003','KS02','Siti Aminah','Staff','siti.aminah@kudakencana.com','081234567803','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('STF004','KS03','Andi Pratama','Staff','andi.pratama@kudakencana.com','081234567804','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('STF005','KS04','Dewi Lestari','Staff','dewi.lestari@kudakencana.com','081234567805','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe'),('STF006','KS01','Agus Wijaya','Manager','agus.wijaya@kudakencana.com','081234567806','$2y$10$UAm33HCjtdYh6lSpYVfZYOtq1Ncy7y4m/ql94vZowiDHKM0hfOwMe');
/*!40000 ALTER TABLE `staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'kudakencana'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-25 23:03:56
