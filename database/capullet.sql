DROP DATABASE IF EXISTS capullet;
CREATE DATABASE capullet;

USE capullet;

-- ========================================
-- Tabel ADMIN
-- ========================================
CREATE TABLE admin (
    id_admin INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Password di-hash dengan bcrypt. Jangan cantumkan kata sandi asli di dokumen.
INSERT INTO admin (username, password, email) VALUES
('admin', '$2y$10$dXkhXSroNOOi7ckjpKI.3.r6KgSL6s4l7NEVM0p3tctiC3zRX16pK', 'admin@capullet.com');

-- ========================================
-- Tabel KATEGORI
-- ========================================
CREATE TABLE kategori (
    id_kategori INT AUTO_INCREMENT PRIMARY KEY,
    nama_kategori VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    deskripsi TEXT,
    gambar VARCHAR(255),
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Gambar kategori ada di backend/uploads/images/
INSERT INTO kategori (nama_kategori, slug, deskripsi, gambar) VALUES
('Keripik', 'keripik', 'Keripik renyah dan gurih', 'images/kategori-keripik.jpg'),
('Risol', 'risol', 'Risol dengan berbagai isian', 'images/kategori-risol.jpg'),
('Minuman', 'minuman', 'Minuman segar dan nikmat', 'images/kategori-minuman.jpg');

-- ========================================
-- Tabel PRODUK
-- bahan_utama = teks input untuk Generator Deskripsi (Gen AI),
-- BUKAN daftar bahan untuk perhitungan biaya (itu ada di komposisi_produk).
-- ========================================
CREATE TABLE produk (
    id_produk INT AUTO_INCREMENT PRIMARY KEY,
    id_kategori INT NOT NULL,
    nama_produk VARCHAR(200) NOT NULL,
    bahan_utama VARCHAR(255),
    deskripsi TEXT,
    deskripsi_dibuat_ai BOOLEAN DEFAULT FALSE,
    harga DECIMAL(10, 2) NOT NULL,
    gambar_utama VARCHAR(255),
    slug VARCHAR(200) NOT NULL UNIQUE,
    stok INT DEFAULT 0,
    is_best_seller BOOLEAN DEFAULT FALSE,
    can_fry BOOLEAN NOT NULL DEFAULT FALSE,          -- bisa dipesan digoreng (frozen food)
    fry_price DECIMAL(10, 2) NOT NULL DEFAULT 0,     -- biaya tambahan digoreng
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
-- Tabel BAHAN_BAKU (master bahan; satu bahan = satu baris)
-- ========================================
CREATE TABLE bahan_baku (
    id_bahan INT AUTO_INCREMENT PRIMARY KEY,
    nama_bahan VARCHAR(150) NOT NULL UNIQUE,
    satuan VARCHAR(20) NOT NULL,            -- kg, liter, butir, ikat, pak, jar, dst.
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Data dummy (bukan data asli UMKM)
INSERT INTO bahan_baku (id_bahan, nama_bahan, satuan) VALUES
(1, 'Usus ayam', 'kg'),
(2, 'Kulit ayam', 'kg'),
(3, 'Smokebeef', 'kg'),
(4, 'Saus mentai', 'pak'),
(5, 'Serai', 'ikat'),
(6, 'Nutella', 'jar'),
(7, 'Minyak goreng', 'liter'),
(8, 'Telur', 'butir');

-- ========================================
-- Tabel KOMPOSISI_PRODUK (banyak-ke-banyak produk <-> bahan)
-- takaran_per_porsi = jumlah bahan (dalam satuan bahan_baku) untuk
-- 1 unit produk yang terjual.
-- ========================================
CREATE TABLE komposisi_produk (
    id_produk INT NOT NULL,
    id_bahan INT NOT NULL,
    takaran_per_porsi DECIMAL(10, 4) NOT NULL CHECK (takaran_per_porsi > 0),
    PRIMARY KEY (id_produk, id_bahan),
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE CASCADE,
    FOREIGN KEY (id_bahan) REFERENCES bahan_baku(id_bahan) ON DELETE RESTRICT,
    INDEX idx_komposisi_bahan (id_bahan)
);

-- Data dummy takaran (perlu diganti data asli dari pemilik UMKM)
INSERT INTO komposisi_produk (id_produk, id_bahan, takaran_per_porsi) VALUES
(1, 1, 0.1000), (1, 7, 0.0500),
(2, 2, 0.1000), (2, 7, 0.0500),
(3, 3, 0.0300), (3, 8, 1.0000), (3, 7, 0.0300),
(4, 4, 0.0500), (4, 8, 1.0000), (4, 7, 0.0300),
(5, 5, 0.0500),
(6, 6, 0.0500);

-- ========================================
-- Tabel TESTIMONI (ulasan pelanggan + hasil analisis sentimen)
-- ========================================
CREATE TABLE testimoni (
    id_testimoni INT AUTO_INCREMENT PRIMARY KEY,
    id_produk INT,
    nama_pemberi VARCHAR(100) NOT NULL,
    profil VARCHAR(255),
    rating INT NULL CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    isi_testimoni TEXT NOT NULL,
    sumber ENUM('asli', 'dummy') NOT NULL DEFAULT 'asli',
    sentimen ENUM('positif', 'negatif') NULL,
    skor_sentimen DECIMAL(5, 4) NULL,
    model_sentimen VARCHAR(50) NULL,
    dianalisis_at TIMESTAMP NULL,
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE CASCADE,
    INDEX idx_sentimen (sentimen),
    INDEX idx_testimoni_produk (id_produk)
);

-- ========================================
-- Tabel PENJUALAN & DETAIL_PENJUALAN (input manual admin, per produk)
-- ========================================
CREATE TABLE penjualan (
    id_penjualan INT AUTO_INCREMENT PRIMARY KEY,
    tanggal_transaksi DATE NOT NULL,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    catatan TEXT,
    id_admin INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
-- Tabel BELANJA & DETAIL_BELANJA (input manual admin, per BAHAN)
-- ========================================
CREATE TABLE belanja (
    id_belanja INT AUTO_INCREMENT PRIMARY KEY,
    tanggal_belanja DATE NOT NULL,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    catatan TEXT,
    id_admin INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_tgl_belanja (tanggal_belanja)
);

CREATE TABLE detail_belanja (
    id_detail_belanja INT AUTO_INCREMENT PRIMARY KEY,
    id_belanja INT NOT NULL,
    id_bahan INT NOT NULL,
    jumlah DECIMAL(10, 2) NOT NULL CHECK (jumlah > 0),   -- dalam satuan bahan_baku
    harga_satuan DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (id_belanja) REFERENCES belanja(id_belanja) ON DELETE CASCADE,
    FOREIGN KEY (id_bahan) REFERENCES bahan_baku(id_bahan) ON DELETE RESTRICT,
    INDEX idx_db_bahan (id_bahan)
);

-- ========================================
-- VIEW LAPORAN
-- Catatan: belanja per PRODUK adalah ESTIMASI:
--   jumlah terjual x SUM(takaran bahan x harga rata-rata bahan)
-- Bahan yang belum pernah dibeli (belum punya harga) belum ikut dihitung.
-- ========================================

-- Harga rata-rata per satuan untuk tiap bahan (dari seluruh pembelian)
CREATE OR REPLACE VIEW v_harga_rata_bahan AS
SELECT id_bahan, SUM(subtotal) / SUM(jumlah) AS harga_rata_rata
FROM detail_belanja
GROUP BY id_bahan;

-- Estimasi biaya bahan untuk membuat 1 unit tiap produk
CREATE OR REPLACE VIEW v_biaya_per_porsi AS
SELECT kp.id_produk,
       SUM(kp.takaran_per_porsi * h.harga_rata_rata) AS biaya_bahan_per_porsi
FROM komposisi_produk kp
JOIN v_harga_rata_bahan h ON h.id_bahan = kp.id_bahan
GROUP BY kp.id_produk;

-- Belanja AKTUAL per bahan (angka yang benar-benar dicatat)
CREATE OR REPLACE VIEW v_belanja_per_bahan AS
SELECT bb.id_bahan, bb.nama_bahan, bb.satuan,
       COALESCE(SUM(db.jumlah), 0)   AS total_dibeli,
       COALESCE(SUM(db.subtotal), 0) AS total_belanja
FROM bahan_baku bb
LEFT JOIN detail_belanja db ON db.id_bahan = bb.id_bahan
GROUP BY bb.id_bahan, bb.nama_bahan, bb.satuan;

-- Laporan per produk: penjualan, estimasi biaya bahan, laba, sentimen
CREATE OR REPLACE VIEW v_laporan_produk AS
SELECT
    p.id_produk,
    p.nama_produk,
    COALESCE(s.total_terjual, 0)    AS total_terjual,
    COALESCE(s.total_pendapatan, 0) AS total_pendapatan,
    COALESCE(s.total_terjual, 0) * COALESCE(bp.biaya_bahan_per_porsi, 0) AS estimasi_biaya_bahan,
    COALESCE(s.total_pendapatan, 0)
        - COALESCE(s.total_terjual, 0) * COALESCE(bp.biaya_bahan_per_porsi, 0) AS estimasi_laba_kotor,
    COALESCE(t.ulasan_positif, 0)   AS ulasan_positif,
    COALESCE(t.ulasan_negatif, 0)   AS ulasan_negatif
FROM produk p
LEFT JOIN (
    SELECT id_produk, SUM(jumlah) AS total_terjual, SUM(subtotal) AS total_pendapatan
    FROM detail_penjualan GROUP BY id_produk
) s ON s.id_produk = p.id_produk
LEFT JOIN v_biaya_per_porsi bp ON bp.id_produk = p.id_produk
LEFT JOIN (
    SELECT id_produk,
           SUM(sentimen = 'positif') AS ulasan_positif,
           SUM(sentimen = 'negatif') AS ulasan_negatif
    FROM testimoni WHERE is_aktif = TRUE GROUP BY id_produk
) t ON t.id_produk = p.id_produk
WHERE p.is_aktif = TRUE;

-- ========================================
-- DATA DUMMY (untuk uji laporan; tanpa data pelanggan)
-- ========================================
INSERT INTO penjualan (id_penjualan, tanggal_transaksi, total, catatan, id_admin) VALUES
(1, '2026-11-23', 395000, 'Data dummy', 1),
(2, '2026-11-24', 340000, 'Data dummy', 1),
(3, '2026-11-25', 525000, 'Data dummy', 1);

INSERT INTO detail_penjualan (id_penjualan, id_produk, harga_satuan, jumlah, subtotal) VALUES
(1, 1, 23000, 10, 230000),
(1, 3, 33000, 5, 165000),
(2, 2, 25000, 8, 200000),
(2, 5, 7000, 20, 140000),
(3, 4, 35000, 6, 210000),
(3, 6, 20000, 10, 200000),
(3, 1, 23000, 5, 115000);

INSERT INTO belanja (id_belanja, tanggal_belanja, total, catatan, id_admin) VALUES
(1, '2026-11-22', 512000, 'Data dummy', 1),
(2, '2026-11-23', 305000, 'Data dummy', 1),
(3, '2026-11-24', 210000, 'Data dummy', 1);

INSERT INTO detail_belanja (id_belanja, id_bahan, jumlah, harga_satuan, subtotal) VALUES
(1, 1, 5, 40000, 200000),     -- usus ayam 5 kg
(1, 3, 2, 120000, 240000),    -- smokebeef 2 kg
(1, 7, 4, 18000, 72000),      -- minyak goreng 4 liter
(2, 2, 4, 35000, 140000),     -- kulit ayam 4 kg
(2, 5, 3, 5000, 15000),       -- serai 3 ikat
(2, 8, 60, 2500, 150000),     -- telur 60 butir
(3, 4, 2, 60000, 120000),     -- saus mentai 2 pak
(3, 6, 1, 90000, 90000);      -- nutella 1 jar

-- Ulasan dummy berlabel (sumber = 'dummy', dicantumkan di README)
INSERT INTO testimoni (id_produk, nama_pemberi, rating, isi_testimoni, sumber, sentimen) VALUES
(1, 'Pelanggan A', 5, 'Keripiknya renyah banget dan gurih, bakal beli lagi.', 'dummy', 'positif'),
(1, 'Pelanggan B', 2, 'Agak alot dan terlalu asin, kurang sesuai harapan.', 'dummy', 'negatif'),
(3, 'Pelanggan C', 5, 'Isiannya melimpah, kejunya terasa. Enak sekali!', 'dummy', 'positif'),
(6, 'Pelanggan D', 2, 'Terlalu manis dan es-nya cepat cair.', 'dummy', 'negatif');

-- ========================================================
-- BAGIAN OPSIONAL (tidak ada di alur utama Project Plan).
-- ========================================================

CREATE TABLE orders (
    id_order INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_email VARCHAR(100),
    customer_address TEXT NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50),
    delivery_method ENUM('pickup', 'kurir') NOT NULL DEFAULT 'pickup',
    id_penjualan INT NULL,                -- terisi saat pesanan selesai & dicatat ke penjualan
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
    quantity INT NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    is_fried BOOLEAN NOT NULL DEFAULT FALSE,   -- TRUE = digoreng, FALSE = frozen
    FOREIGN KEY (id_order) REFERENCES orders(id_order) ON DELETE CASCADE,
    INDEX idx_order (id_order)
);

CREATE TABLE kegiatan (
    id_kegiatan INT AUTO_INCREMENT PRIMARY KEY,
    judul VARCHAR(200) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    deskripsi TEXT,
    gambar VARCHAR(255),
    tanggal_kegiatan DATE,
    lokasi VARCHAR(200),
    kategori ENUM('Event', 'Bazar Rutin') NOT NULL DEFAULT 'Event',
    label VARCHAR(40) NULL,
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO kegiatan (judul, slug, deskripsi, gambar, lokasi, kategori, label) VALUES
('Kita Indonesia Pasar Seni Tradisional', 'kita-indonesia-pasar-seni-tradisional', 'Capullet turut berpartisipasi dalam acara Kita Indonesia Pasar Seni Tradisional yang diselenggarakan oleh RBI Samarinda di Halaman GOR Segiri, memberikan kesempatan bagi pengunjung untuk menikmati berbagai produk unggulan kami.', 'images/kita-indonesia-pasar-seni-tradisional.jpg', 'Halaman GOR Segiri', 'Event', NULL),
('Pojok UMKM', 'pojok-umkm', 'Setiap akhir pekan, Capullet hadir di Lobby Hotel Puri Senyiur dalam acara Pojok UMKM. Ini adalah kesempatan emas untuk menemukan dan membeli produk-produk spesial kami langsung di lokasi dengan suasana yang nyaman.', 'images/pojok-umkm.jpg', 'Lobby Hotel Puri Senyiur', 'Bazar Rutin', 'Akhir Pekan');

CREATE TABLE faq (
    id_faq INT AUTO_INCREMENT PRIMARY KEY,
    pertanyaan TEXT NOT NULL,
    jawaban TEXT NOT NULL,
    urutan INT DEFAULT 0,
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO faq (pertanyaan, jawaban, urutan) VALUES
('Di mana saja produk Capullet bisa dibeli?', 'Produk kami tersedia di beberapa tempat, seperti Gerai Panglima Roti, Wisata Buah Antasari, Muara Kafe, Brownies Amanda Kalimantan Selatan, dan Farmer Market Mall SCP. Setiap Sabtu dan Minggu, Anda juga bisa menemukan kami di event Weekend UMKM.', 1),
('Apakah bisa pesan langsung dari rumah?', 'Bisa banget! Tapi untuk pengambilan langsung ke rumah, harus janjian dulu ya supaya kami bisa menyiapkan pesanan Anda dengan baik.', 2),
('Metode pembayaran apa saja yang tersedia?', 'Anda bisa bayar dengan QRIS, transfer bank, atau cash saat pengambilan pesanan.', 3),
('Apakah produk Capullet halal?', 'Semua bahan yang kami gunakan halal dan aman dikonsumsi, serta diproses secara higienis di dapur produksi kami.', 4);

CREATE TABLE kontak (
    id_kontak INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    no_telepon VARCHAR(20),
    pesan TEXT NOT NULL,
    status ENUM('baru', 'dibaca', 'diproses', 'selesai') DEFAULT 'baru',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status)
);

CREATE TABLE tentang_kami (
    id INT AUTO_INCREMENT PRIMARY KEY,
    judul_section VARCHAR(200),
    konten TEXT NOT NULL,
    gambar VARCHAR(255),
    urutan INT DEFAULT 0,
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tentang Kami: urutan 1 = kisah utama, berikutnya ditampilkan sebagai kartu (Visi, Misi, ...)
INSERT INTO tentang_kami (judul_section, konten, urutan) VALUES
('Kreasi keripik & frozen food dari Samarinda',
 'Capullet adalah sebuah perusahaan yang membuat kreasi makanan olahan keripik dan frozen food. Dengan tim yang berpengalaman, kami menyiapkan proses produksi higienis, kontrol kualitas ketat, dan pengiriman yang rapi agar setiap pesanan tiba dalam kondisi terbaik.\n\nKami juga berkomitmen untuk terus berinovasi pada rasa dan varian produk, sehingga pelanggan selalu punya alasan untuk kembali menikmati camilan Capullet.',
 1),
('Visi', 'Menjadi berkat melalui pemberdayaan, inovasi, dan kepemimpinan.', 2),
('Misi', 'Memberdayakan perempuan agar mampu berkarya dan mandiri.', 3);

-- ========================================
-- Tabel PENGATURAN_TOKO (key/value: nomor WA, alamat, jam buka, dll.)
-- ========================================
CREATE TABLE pengaturan_toko (
    kunci VARCHAR(60) PRIMARY KEY,
    nilai TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO pengaturan_toko (kunci, nilai) VALUES
('whatsapp', '6282251004290'),
('phone_display', '+62 822-5100-4290'),
('instagram', 'capull3t.smd'),
('email', 'info@capullet.com'),
('address', 'Jl. Subulussalam I no. 9, Sidomulyo, Kec. Samarinda Ilir, Kota Samarinda, Kalimantan Timur 75116'),
('maps_name', 'Keripik Usus dan Kulit Samarinda Capulet'),
('maps_url', 'https://www.google.com/maps/search/?api=1&query=Keripik+Usus+dan+Kulit+Samarinda+Capulet'),
('footer_description', 'Capullet Pangan Lumintu memproduksi olahan keripik dan frozen food berkualitas.'),
('hours', '[{"day":"Senin – Sabtu","time":"08.00 – 17.00","open":true},{"day":"Minggu","time":"Tutup","open":false}]');