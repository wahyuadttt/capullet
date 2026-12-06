DROP DATABASE IF EXISTS capullet;
CREATE DATABASE capullet;

USE capullet;

-- ========================================
-- ADMIN
-- ========================================
CREATE TABLE admin (
    id_admin INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

-- Password di-hash dengan bcrypt. Jangan cantumkan kata sandi asli di dokumen.
INSERT INTO admin (username, password, email) VALUES
('admin', '$2y$10$dXkhXSroNOOi7ckjpKI.3.r6KgSL6s4l7NEVM0p3tctiC3zRX16pK', 'admin@capullet.com');

-- ========================================
-- KATEGORI
-- ========================================
CREATE TABLE kategori (
    id_kategori INT AUTO_INCREMENT PRIMARY KEY,
    nama_kategori VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    deskripsi VARCHAR(500),
    gambar VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

-- Gambar kategori ada di backend/uploads/images/
INSERT INTO kategori (nama_kategori, slug, deskripsi, gambar) VALUES
('Keripik', 'keripik', 'Keripik renyah dan gurih', 'images/kategori-keripik.jpg'),
('Risol', 'risol', 'Risol dengan berbagai isian', 'images/kategori-risol.jpg'),
('Minuman', 'minuman', 'Minuman segar dan nikmat', 'images/kategori-minuman.jpg');

-- ========================================
-- PRODUK
-- bahan_utama = teks input untuk Generator Deskripsi (Gen AI)
-- ========================================
CREATE TABLE produk (
    id_produk INT AUTO_INCREMENT PRIMARY KEY,
    id_kategori INT NOT NULL,
    nama_produk VARCHAR(200) NOT NULL,
    bahan_utama VARCHAR(255),
    deskripsi VARCHAR(2000),
    deskripsi_dibuat_ai BOOLEAN DEFAULT FALSE,
    harga DECIMAL(10, 2) NOT NULL,
    gambar_utama VARCHAR(255),
    slug VARCHAR(200) NOT NULL UNIQUE,
    stok INT DEFAULT 0,
    is_best_seller BOOLEAN DEFAULT FALSE,
    can_fry BOOLEAN NOT NULL DEFAULT FALSE,          -- bisa dipesan digoreng (frozen food)
    fry_price DECIMAL(10, 2) NOT NULL DEFAULT 0,     -- biaya tambahan digoreng
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    FOREIGN KEY (id_kategori) REFERENCES kategori(id_kategori) ON DELETE RESTRICT
);

INSERT INTO produk (id_kategori, nama_produk, bahan_utama, deskripsi, harga, gambar_utama, slug, stok, is_best_seller, can_fry, fry_price) VALUES
(1, 'Keripik Mustofa Usus', 'Usus ayam', 'Olahan usus ayam pilihan yang renyah dan gurih.', 23000, 'images/keripik-mustofa-usus.jpg', 'keripik-mustofa-usus', 100, 1, 0, 0),
(1, 'Keripik Mustofa Kulit', 'Kulit ayam', 'Kulit ayam crispy dengan bumbu mustofa khas.', 25000, 'images/keripik-mustofa-kulit.jpg', 'keripik-mustofa-kulit', 100, 0, 0, 0),
(2, 'American Risol', 'Smokebeef, telur, keju, mayones', 'Isian smokebeef, telur, keju, dan mayones.', 33000, 'images/american-risol.jpg', 'american-risol', 50, 1, 1, 3000),
(2, 'American Mentai', 'Saus mentai', 'Risol premium dengan saus mentai yang creamy.', 35000, 'images/american-mentai.jpg', 'american-mentai', 50, 0, 1, 3000),
(3, 'Lemongrass', 'Serai, lemon', 'Minuman segar serai dan lemon.', 7000, 'images/lemongrass.jpg', 'lemongrass', 200, 0, 0, 0),
(3, 'Es Nutella', 'Nutella', 'Minuman coklat Nutella yang manis dan creamy.', 20000, 'images/es-nutella.jpg', 'es-nutella', 150, 0, 0, 0);

-- ========================================
-- TESTIMONI (ulasan untuk TOKO, bukan per produk; hasil analisis sentimen)
-- ========================================
CREATE TABLE testimoni (
    id_testimoni INT AUTO_INCREMENT PRIMARY KEY,
    nama_pemberi VARCHAR(100) NOT NULL,
    rating INT NULL CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    sumber VARCHAR(10) NOT NULL DEFAULT 'asli' CHECK (sumber IN ('asli', 'dummy')),
    isi_testimoni VARCHAR(1000) NOT NULL,
    sentimen VARCHAR(10) NULL CHECK (sentimen IS NULL OR sentimen IN ('positif', 'negatif')),
    skor_sentimen DECIMAL(5, 4) NULL,
    profil VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    model_sentimen VARCHAR(50) NULL,                                                        -- (tambahan, tidak di ERD)
    dianalisis_at TIMESTAMP NULL,                                                           -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    INDEX idx_sentimen (sentimen)
);

-- ========================================
-- PENGATURAN_TOKO (SATU baris saja: id_pengaturan selalu 1)
-- ========================================
CREATE TABLE pengaturan_toko (
    id_pengaturan INT PRIMARY KEY CHECK (id_pengaturan = 1),
    whatsapp VARCHAR(20) NOT NULL,                  -- format 62xxxxxxxxxx (untuk wa.me)
    instagram VARCHAR(100),
    address VARCHAR(500),
    maps_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'buka',     -- ASUMSI: status toko (buka/tutup); sesuaikan dengan tim web
    hours VARCHAR(1000),                            -- JSON jam operasional (teks)
    phone_display VARCHAR(30),                                                              -- (tambahan, tidak di ERD)
    email VARCHAR(100),                                                                     -- (tambahan, tidak di ERD)
    maps_name VARCHAR(200),                                                                 -- (tambahan, tidak di ERD)
    footer_description VARCHAR(500),                                                        -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO pengaturan_toko
    (id_pengaturan, whatsapp, instagram, address, maps_url, status, hours, phone_display, email, maps_name, footer_description)
VALUES
(1, '6282251004290', 'capull3t.smd',
 'Jl. Subulussalam I no. 9, Sidomulyo, Kec. Samarinda Ilir, Kota Samarinda, Kalimantan Timur 75116',
 'https://www.google.com/maps/search/?api=1&query=Keripik+Usus+dan+Kulit+Samarinda+Capulet',
 'buka',
 '[{"day":"Senin – Sabtu","time":"08.00 – 17.00","open":true},{"day":"Minggu","time":"Tutup","open":false}]',
 '+62 822-5100-4290', 'info@capullet.com', 'Keripik Usus dan Kulit Samarinda Capulet',
 'Capullet Pangan Lumintu memproduksi olahan keripik dan frozen food berkualitas.');

-- ========================================
-- PENJUALAN & DETAIL_PENJUALAN (input manual admin, dirinci per produk)
-- ========================================
CREATE TABLE penjualan (
    id_penjualan INT AUTO_INCREMENT PRIMARY KEY,
    id_admin INT NULL,
    tanggal_transaksi DATE NOT NULL,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    catatan VARCHAR(500),                                                                   -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_tgl_penjualan (tanggal_transaksi)
);

CREATE TABLE detail_penjualan (
    id_detail_penjualan INT AUTO_INCREMENT PRIMARY KEY,
    id_penjualan INT NOT NULL,
    id_produk INT NOT NULL,
    harga_satuan DECIMAL(10, 2) NOT NULL,   -- snapshot harga saat transaksi
    jumlah INT NOT NULL CHECK (jumlah > 0),
    subtotal DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (id_penjualan) REFERENCES penjualan(id_penjualan) ON DELETE CASCADE,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE RESTRICT,
    INDEX idx_dp_produk (id_produk)
);

-- ========================================
-- BELANJA & DETAIL_BELANJA (input manual admin; mengikuti buku kas UMKM)
--   jumlah & satuan -> opsional
--   id_produk       -> opsional: isi bila barang jelas untuk 1 produk, NULL = belanja umum
-- ========================================
CREATE TABLE belanja (
    id_belanja INT AUTO_INCREMENT PRIMARY KEY,
    id_admin INT NULL,
    tanggal_belanja DATE NOT NULL,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    catatan VARCHAR(500),                                                                   -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_tgl_belanja (tanggal_belanja)
);

CREATE TABLE detail_belanja (
    id_detail_belanja INT AUTO_INCREMENT PRIMARY KEY,
    id_belanja INT NOT NULL,
    id_produk INT NULL,
    nama_barang VARCHAR(150) NOT NULL,
    jumlah DECIMAL(10, 2) NULL CHECK (jumlah IS NULL OR jumlah > 0),
    satuan VARCHAR(20) NULL,
    subtotal DECIMAL(12, 2) NOT NULL CHECK (subtotal >= 0),
    FOREIGN KEY (id_belanja) REFERENCES belanja(id_belanja) ON DELETE CASCADE,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE SET NULL,
    INDEX idx_db_produk (id_produk),
    INDEX idx_db_nama (nama_barang)
);

-- ========================================
-- ORDERS & ORDER_ITEMS (pesanan dari website)
-- Pesanan tidak meminta email pelanggan.
-- ========================================
CREATE TABLE orders (
    id_order INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_address VARCHAR(500) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50),
    delivery_method VARCHAR(10) NOT NULL DEFAULT 'pickup' CHECK (delivery_method IN ('pickup', 'kurir')),
    id_penjualan INT NULL,                -- terisi saat pesanan selesai & dicatat ke penjualan
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled')),
    notes VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    CONSTRAINT fk_orders_penjualan FOREIGN KEY (id_penjualan) REFERENCES penjualan(id_penjualan) ON DELETE SET NULL,
    INDEX idx_order_number (order_number),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

CREATE TABLE order_items (
    id_order_item INT AUTO_INCREMENT PRIMARY KEY,
    id_order INT NOT NULL,
    id_produk INT NULL,
    nama_produk VARCHAR(200) NOT NULL,
    harga DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    subtotal DECIMAL(10, 2) NOT NULL,
    is_fried BOOLEAN NOT NULL DEFAULT FALSE,   -- TRUE = digoreng, FALSE = frozen
    FOREIGN KEY (id_order) REFERENCES orders(id_order) ON DELETE CASCADE,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE SET NULL,
    INDEX idx_order (id_order),
    INDEX idx_oi_produk (id_produk)
);

-- ========================================
-- KEGIATAN
-- ========================================
CREATE TABLE kegiatan (
    id_kegiatan INT AUTO_INCREMENT PRIMARY KEY,
    judul VARCHAR(200) NOT NULL,
    tanggal_kegiatan DATE,
    slug VARCHAR(200) NOT NULL UNIQUE,                                                      -- (tambahan, tidak di ERD)
    deskripsi VARCHAR(1000),                                                                -- (tambahan, tidak di ERD)
    gambar VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    lokasi VARCHAR(200),                                                                    -- (tambahan, tidak di ERD)
    kategori ENUM('Event', 'Bazar Rutin') NOT NULL DEFAULT 'Event',                         -- (tambahan, tidak di ERD)
    label VARCHAR(40) NULL,                                                                 -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

INSERT INTO kegiatan (judul, slug, deskripsi, gambar, lokasi, kategori, label) VALUES
('Kita Indonesia Pasar Seni Tradisional', 'kita-indonesia-pasar-seni-tradisional', 'Capullet turut berpartisipasi dalam acara Kita Indonesia Pasar Seni Tradisional yang diselenggarakan oleh RBI Samarinda di Halaman GOR Segiri, memberikan kesempatan bagi pengunjung untuk menikmati berbagai produk unggulan kami.', 'images/kita-indonesia-pasar-seni-tradisional.jpg', 'Halaman GOR Segiri', 'Event', NULL),
('Pojok UMKM', 'pojok-umkm', 'Setiap akhir pekan, Capullet hadir di Lobby Hotel Puri Senyiur dalam acara Pojok UMKM. Ini adalah kesempatan emas untuk menemukan dan membeli produk-produk spesial kami langsung di lokasi dengan suasana yang nyaman.', 'images/pojok-umkm.jpg', 'Lobby Hotel Puri Senyiur', 'Bazar Rutin', 'Akhir Pekan');

-- ========================================
-- FAQ
-- ========================================
CREATE TABLE faq (
    id_faq INT AUTO_INCREMENT PRIMARY KEY,
    pertanyaan VARCHAR(300) NOT NULL,
    jawaban VARCHAR(1000) NOT NULL,
    urutan INT DEFAULT 0,                                                                   -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

INSERT INTO faq (pertanyaan, jawaban, urutan) VALUES
('Di mana saja produk Capullet bisa dibeli?', 'Produk kami tersedia di beberapa tempat, seperti Gerai Panglima Roti, Wisata Buah Antasari, Muara Kafe, Brownies Amanda Kalimantan Selatan, dan Farmer Market Mall SCP. Setiap Sabtu dan Minggu, Anda juga bisa menemukan kami di event Weekend UMKM.', 1),
('Apakah bisa pesan langsung dari rumah?', 'Bisa banget! Tapi untuk pengambilan langsung ke rumah, harus janjian dulu ya supaya kami bisa menyiapkan pesanan Anda dengan baik.', 2),
('Metode pembayaran apa saja yang tersedia?', 'Anda bisa bayar dengan QRIS, transfer bank, atau cash saat pengambilan pesanan.', 3),
('Apakah produk Capullet halal?', 'Semua bahan yang kami gunakan halal dan aman dikonsumsi, serta diproses secara higienis di dapur produksi kami.', 4);

-- ========================================
-- TENTANG_KAMI
-- urutan 1 = kisah utama, berikutnya ditampilkan sebagai kartu (Visi, Misi, ...)
-- ========================================
CREATE TABLE tentang_kami (
    id INT AUTO_INCREMENT PRIMARY KEY,
    judul_section VARCHAR(200),
    konten VARCHAR(5000) NOT NULL,
    gambar VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    urutan INT DEFAULT 0,                                                                   -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

INSERT INTO tentang_kami (judul_section, konten, urutan) VALUES
('Kreasi keripik & frozen food dari Samarinda',
 'Capullet adalah sebuah perusahaan yang membuat kreasi makanan olahan keripik dan frozen food. Dengan tim yang berpengalaman, kami menyiapkan proses produksi higienis, kontrol kualitas ketat, dan pengiriman yang rapi agar setiap pesanan tiba dalam kondisi terbaik.\n\nKami juga berkomitmen untuk terus berinovasi pada rasa dan varian produk, sehingga pelanggan selalu punya alasan untuk kembali menikmati camilan Capullet.',
 1),
('Visi', 'Menjadi berkat melalui pemberdayaan, inovasi, dan kepemimpinan.', 2),
('Misi', 'Memberdayakan perempuan agar mampu berkarya dan mandiri.', 3);

-- ========================================
-- VIEW LAPORAN
-- Penjualan dirinci per produk. Belanja sederhana, jadi:
--   * belanja per produk hanya dari barang yang diberi id_produk
--   * selisih (laba kasar) dihitung KESELURUHAN per tanggal
--   * sentimen = ringkasan seluruh toko (testimoni tidak per produk)
-- ========================================
CREATE OR REPLACE VIEW v_laporan_produk AS
SELECT
    p.id_produk,
    p.nama_produk,
    COALESCE(s.total_terjual, 0)        AS total_terjual,
    COALESCE(s.total_pendapatan, 0)     AS total_pendapatan,
    COALESCE(b.total_belanja_produk, 0) AS total_belanja_produk
FROM produk p
LEFT JOIN (
    SELECT id_produk, SUM(jumlah) AS total_terjual, SUM(subtotal) AS total_pendapatan
    FROM detail_penjualan GROUP BY id_produk
) s ON s.id_produk = p.id_produk
LEFT JOIN (
    SELECT id_produk, SUM(subtotal) AS total_belanja_produk
    FROM detail_belanja WHERE id_produk IS NOT NULL GROUP BY id_produk
) b ON b.id_produk = p.id_produk
WHERE p.is_aktif = TRUE;

CREATE OR REPLACE VIEW v_ringkasan_harian AS
SELECT x.tanggal,
       SUM(x.penjualan) AS total_penjualan,
       SUM(x.belanja)   AS total_belanja,
       SUM(x.penjualan) - SUM(x.belanja) AS selisih
FROM (
    SELECT pj.tanggal_transaksi AS tanggal, SUM(dp.subtotal) AS penjualan, 0 AS belanja
    FROM penjualan pj
    JOIN detail_penjualan dp ON dp.id_penjualan = pj.id_penjualan
    GROUP BY pj.tanggal_transaksi
    UNION ALL
    SELECT b.tanggal_belanja, 0, SUM(db.subtotal)
    FROM belanja b
    JOIN detail_belanja db ON db.id_belanja = b.id_belanja
    GROUP BY b.tanggal_belanja
) x
GROUP BY x.tanggal;

CREATE OR REPLACE VIEW v_ringkasan_sentimen AS
SELECT COUNT(*)                                   AS total_ulasan,
       COALESCE(SUM(sentimen = 'positif'), 0)     AS ulasan_positif,
       COALESCE(SUM(sentimen = 'negatif'), 0)     AS ulasan_negatif,
       COALESCE(SUM(sentimen IS NULL), 0)         AS belum_dianalisis,
       AVG(rating)                                AS rata_rata_rating
FROM testimoni
WHERE is_aktif = TRUE;

-- ========================================
-- DATA DUMMY (untuk uji laporan; tanpa data pelanggan)
-- ========================================
INSERT INTO penjualan (id_penjualan, id_admin, tanggal_transaksi, total, catatan) VALUES
(1, 1, '2026-11-23', 395000, 'Data dummy'),
(2, 1, '2026-11-24', 340000, 'Data dummy'),
(3, 1, '2026-11-25', 525000, 'Data dummy');

INSERT INTO detail_penjualan (id_penjualan, id_produk, harga_satuan, jumlah, subtotal) VALUES
(1, 1, 23000, 10, 230000),
(1, 3, 33000, 5, 165000),
(2, 2, 25000, 8, 200000),
(2, 5, 7000, 20, 140000),
(3, 4, 35000, 6, 210000),
(3, 6, 20000, 10, 200000),
(3, 1, 23000, 5, 115000);

INSERT INTO belanja (id_belanja, id_admin, tanggal_belanja, total, catatan) VALUES
(1, 1, '2026-11-22', 145000, 'Data dummy (format mengikuti buku kas UMKM)'),
(2, 1, '2026-11-23', 156000, 'Data dummy'),
(3, 1, '2026-11-24', 245000, 'Data dummy');

-- id_produk terisi hanya bila barang jelas untuk satu produk; jumlah/satuan boleh kosong
INSERT INTO detail_belanja (id_belanja, id_produk, nama_barang, jumlah, satuan, subtotal) VALUES
(1, 3,    'Smokebeef',        2,    'pack', 63000),
(1, 3,    'Anchor mozarella', NULL, NULL,   35000),
(1, 3,    'Mayonaise',        NULL, NULL,   27000),
(1, NULL, 'Telur',            NULL, NULL,   20000),
(2, NULL, 'Thinwall',         NULL, NULL,   30000),
(2, NULL, 'Saos tomat',       NULL, NULL,   16000),
(2, NULL, 'Minyak goreng',    NULL, NULL,  110000),
(3, NULL, 'Dada ayam',        2,    'kg',   98000),
(3, 2,    'Kulit ayam',       4,    'kg',  147000);

-- Ulasan dummy untuk toko (sumber = 'dummy', dicantumkan di README)
INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, sentimen) VALUES
('Pelanggan A', 5, 'dummy', 'Produknya enak dan pelayanannya ramah, bakal pesan lagi.', 'positif'),
('Pelanggan B', 2, 'dummy', 'Pesanan datang agak lama dan kemasannya kurang rapi.', 'negatif'),
('Pelanggan C', 5, 'dummy', 'Risolnya isiannya melimpah, harga sepadan dengan rasanya.', 'positif'),
('Pelanggan D', 2, 'dummy', 'Rasanya terlalu asin untuk selera saya.', 'negatif');