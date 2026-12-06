-- =====================================================================
-- MIGRASI WEBSITE CAPULLET
-- Menambahkan tabel, kolom, dan view yang dipakai backend Node.js
-- tanpa mengubah isi capullet.sql.
--
-- CARA PAKAI
--   1. Import capullet.sql terlebih dahulu.
--   2. Jalankan file ini SATU KALI (HeidiSQL: File > Run SQL file...).
--   Catatan: capullet.sql diawali DROP DATABASE, jadi setiap kali
--   capullet.sql di-import ulang, file ini juga harus dijalankan ulang.
-- =====================================================================

USE capullet;

-- ---------------------------------------------------------------------
-- 1. BAHAN BAKU (master bahan untuk Belanja Bahan & komposisi produk)
-- ---------------------------------------------------------------------
CREATE TABLE bahan_baku (
    id_bahan INT AUTO_INCREMENT PRIMARY KEY,
    nama_bahan VARCHAR(150) NOT NULL,
    satuan VARCHAR(20) NOT NULL,
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_nama_bahan (nama_bahan)
);

-- ---------------------------------------------------------------------
-- 2. KOMPOSISI PRODUK (takaran bahan per 1 porsi produk)
-- ---------------------------------------------------------------------
CREATE TABLE komposisi_produk (
    id_komposisi INT AUTO_INCREMENT PRIMARY KEY,
    id_produk INT NOT NULL,
    id_bahan INT NOT NULL,
    takaran_per_porsi DECIMAL(10, 3) NOT NULL CHECK (takaran_per_porsi > 0),
    UNIQUE KEY uq_produk_bahan (id_produk, id_bahan),
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE CASCADE,
    FOREIGN KEY (id_bahan) REFERENCES bahan_baku(id_bahan) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- 3. DETAIL BELANJA: dicatat per bahan baku + harga satuan
-- ---------------------------------------------------------------------
ALTER TABLE detail_belanja
    ADD COLUMN id_bahan INT NULL AFTER id_belanja,
    ADD COLUMN harga_satuan DECIMAL(12, 2) NULL AFTER jumlah,
    MODIFY nama_barang VARCHAR(150) NULL,
    ADD INDEX idx_db_bahan (id_bahan),
    ADD CONSTRAINT fk_db_bahan FOREIGN KEY (id_bahan) REFERENCES bahan_baku(id_bahan) ON DELETE RESTRICT;

-- Data belanja lama (nama_barang) dipindahkan menjadi bahan baku
INSERT INTO bahan_baku (nama_bahan, satuan)
SELECT nama_barang, COALESCE(MAX(satuan), 'pcs')
FROM detail_belanja
WHERE id_bahan IS NULL AND nama_barang IS NOT NULL
GROUP BY nama_barang;

UPDATE detail_belanja d
JOIN bahan_baku b ON b.nama_bahan = d.nama_barang
SET d.id_bahan = b.id_bahan,
    d.harga_satuan = ROUND(d.subtotal / COALESCE(d.jumlah, 1), 2)
WHERE d.id_bahan IS NULL;

UPDATE detail_belanja SET jumlah = 1 WHERE jumlah IS NULL AND id_bahan IS NOT NULL;

-- ---------------------------------------------------------------------
-- 4. TESTIMONI: ulasan bisa terhubung ke produk (NULL = ulasan umum toko)
-- ---------------------------------------------------------------------
ALTER TABLE testimoni
    ADD COLUMN id_produk INT NULL AFTER id_testimoni,
    ADD INDEX idx_testimoni_produk (id_produk),
    ADD CONSTRAINT fk_testimoni_produk FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE CASCADE;

-- ---------------------------------------------------------------------
-- 5. ORDERS: email pelanggan (opsional)
-- ---------------------------------------------------------------------
ALTER TABLE orders
    ADD COLUMN customer_email VARCHAR(100) NULL AFTER customer_phone;

-- ---------------------------------------------------------------------
-- 6. KONTAK (pesan dari formulir halaman Kontak)
-- ---------------------------------------------------------------------
CREATE TABLE kontak (
    id_kontak INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    no_telepon VARCHAR(20) NULL,
    pesan TEXT NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'baru'
        CHECK (status IN ('baru', 'dibaca', 'diproses', 'selesai')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_kontak_status (status)
);

-- ---------------------------------------------------------------------
-- 7. PENGATURAN TOKO: backend membaca format kunci/nilai.
--    Tabel lama (satu baris, banyak kolom) disimpan sebagai
--    pengaturan_toko_lama, isinya dipindahkan ke format baru.
-- ---------------------------------------------------------------------
RENAME TABLE pengaturan_toko TO pengaturan_toko_lama;

CREATE TABLE pengaturan_toko (
    kunci VARCHAR(50) PRIMARY KEY,
    nilai TEXT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO pengaturan_toko (kunci, nilai)
          SELECT 'whatsapp',           whatsapp           FROM pengaturan_toko_lama
UNION ALL SELECT 'phone_display',      phone_display      FROM pengaturan_toko_lama
UNION ALL SELECT 'instagram',          instagram          FROM pengaturan_toko_lama
UNION ALL SELECT 'email',              email              FROM pengaturan_toko_lama
UNION ALL SELECT 'address',            address            FROM pengaturan_toko_lama
UNION ALL SELECT 'maps_name',          maps_name          FROM pengaturan_toko_lama
UNION ALL SELECT 'maps_url',           maps_url           FROM pengaturan_toko_lama
UNION ALL SELECT 'footer_description', footer_description FROM pengaturan_toko_lama
UNION ALL SELECT 'hours',              hours              FROM pengaturan_toko_lama;

-- ---------------------------------------------------------------------
-- 8. VIEW untuk harga rata-rata bahan, biaya per porsi, dan laporan
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_harga_rata_bahan AS
SELECT id_bahan,
       SUM(subtotal) / NULLIF(SUM(jumlah), 0) AS harga_rata_rata
FROM detail_belanja
WHERE id_bahan IS NOT NULL
GROUP BY id_bahan;

CREATE OR REPLACE VIEW v_belanja_per_bahan AS
SELECT id_bahan,
       COALESCE(SUM(jumlah), 0)   AS total_dibeli,
       COALESCE(SUM(subtotal), 0) AS total_belanja
FROM detail_belanja
WHERE id_bahan IS NOT NULL
GROUP BY id_bahan;

-- Bahan yang belum pernah dibeli (belum punya harga) tidak ikut dihitung
CREATE OR REPLACE VIEW v_biaya_per_porsi AS
SELECT kp.id_produk,
       COALESCE(SUM(kp.takaran_per_porsi * h.harga_rata_rata), 0) AS biaya_bahan_per_porsi
FROM komposisi_produk kp
LEFT JOIN v_harga_rata_bahan h ON h.id_bahan = kp.id_bahan
GROUP BY kp.id_produk;

CREATE OR REPLACE VIEW v_laporan_produk AS
SELECT
    p.id_produk,
    p.nama_produk,
    COALESCE(s.total_terjual, 0)                                                AS total_terjual,
    COALESCE(s.total_pendapatan, 0)                                             AS total_pendapatan,
    COALESCE(b.total_belanja_produk, 0)                                         AS total_belanja_produk,
    COALESCE(s.total_terjual, 0) * COALESCE(c.biaya_bahan_per_porsi, 0)         AS estimasi_biaya_bahan,
    COALESCE(s.total_pendapatan, 0)
      - COALESCE(s.total_terjual, 0) * COALESCE(c.biaya_bahan_per_porsi, 0)     AS estimasi_laba_kotor,
    COALESCE(u.ulasan_positif, 0)                                               AS ulasan_positif,
    COALESCE(u.ulasan_negatif, 0)                                               AS ulasan_negatif
FROM produk p
LEFT JOIN (
    SELECT id_produk, SUM(jumlah) AS total_terjual, SUM(subtotal) AS total_pendapatan
    FROM detail_penjualan GROUP BY id_produk
) s ON s.id_produk = p.id_produk
LEFT JOIN (
    SELECT id_produk, SUM(subtotal) AS total_belanja_produk
    FROM detail_belanja WHERE id_produk IS NOT NULL GROUP BY id_produk
) b ON b.id_produk = p.id_produk
LEFT JOIN v_biaya_per_porsi c ON c.id_produk = p.id_produk
LEFT JOIN (
    SELECT id_produk,
           SUM(sentimen = 'positif') AS ulasan_positif,
           SUM(sentimen = 'negatif') AS ulasan_negatif
    FROM testimoni
    WHERE is_aktif = TRUE AND id_produk IS NOT NULL
    GROUP BY id_produk
) u ON u.id_produk = p.id_produk
WHERE p.is_aktif = TRUE;
