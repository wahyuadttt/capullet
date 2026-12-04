-- ========================================================
-- MIGRASI FITUR WEBSITE CAPULLET
-- Jalankan SEKALI, setelah capullet.sql:
--   mysql -u root -p capullet < database/migrasi_website.sql
--
-- File capullet.sql tidak diubah. File ini hanya MENAMBAH kolom/tabel
-- yang dibutuhkan fitur website (desain Figma):
--   + produk.can_fry, produk.fry_price     -> opsi "digoreng" untuk frozen food
--   + order_items.is_fried                 -> item pesanan digoreng / frozen
--   + orders.delivery_method               -> ambil sendiri / diantar kurir
--   + orders.id_penjualan                  -> pesanan selesai otomatis tercatat di penjualan
--   + kegiatan.kategori, kegiatan.label    -> filter Event / Bazar Rutin
--   + tabel pengaturan_toko                -> nomor WA, alamat, jam buka, dll.
--   + data awal: tentang_kami, gambar kategori, pengaturan_toko
-- ========================================================
USE capullet;

-- ---------- PRODUK: opsi digoreng ----------
ALTER TABLE produk ADD COLUMN can_fry BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE produk ADD COLUMN fry_price DECIMAL(10, 2) NOT NULL DEFAULT 0;

UPDATE produk SET can_fry = TRUE, fry_price = 3000 WHERE slug IN ('american-risol', 'american-mentai');

-- ---------- ORDERS (pesanan dari website) ----------
ALTER TABLE order_items ADD COLUMN is_fried BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN delivery_method ENUM('pickup', 'kurir') NOT NULL DEFAULT 'pickup';
ALTER TABLE orders ADD COLUMN id_penjualan INT NULL;
ALTER TABLE orders ADD CONSTRAINT fk_orders_penjualan FOREIGN KEY (id_penjualan) REFERENCES penjualan(id_penjualan) ON DELETE SET NULL;

-- ---------- KEGIATAN: kategori untuk filter ----------
ALTER TABLE kegiatan ADD COLUMN kategori ENUM('Event', 'Bazar Rutin') NOT NULL DEFAULT 'Event';
ALTER TABLE kegiatan ADD COLUMN label VARCHAR(40) NULL;

UPDATE kegiatan SET kategori = 'Bazar Rutin', label = 'Akhir Pekan' WHERE slug = 'pojok-umkm';

-- ---------- PENGATURAN TOKO (key/value) ----------
CREATE TABLE IF NOT EXISTS pengaturan_toko (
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

-- ---------- DATA AWAL KONTEN ----------
-- Gambar bawaan kategori (file ada di backend/uploads/images/)
UPDATE kategori SET gambar = CONCAT('images/kategori-', slug, '.jpg')
WHERE gambar IS NULL AND slug IN ('keripik', 'risol', 'minuman');

-- Tentang Kami: urutan 1 = kisah utama, berikutnya ditampilkan sebagai kartu (Visi, Misi, ...)
-- Hanya diisi bila tabel tentang_kami masih kosong.
SET @tentang_kosong = (SELECT COUNT(*) = 0 FROM tentang_kami);

INSERT INTO tentang_kami (judul_section, konten, urutan)
SELECT 'Kreasi keripik & frozen food dari Samarinda',
       'Capullet adalah sebuah perusahaan yang membuat kreasi makanan olahan keripik dan frozen food. Dengan tim yang berpengalaman, kami menyiapkan proses produksi higienis, kontrol kualitas ketat, dan pengiriman yang rapi agar setiap pesanan tiba dalam kondisi terbaik.\n\nKami juga berkomitmen untuk terus berinovasi pada rasa dan varian produk, sehingga pelanggan selalu punya alasan untuk kembali menikmati camilan Capullet.',
       1
FROM DUAL WHERE @tentang_kosong;

INSERT INTO tentang_kami (judul_section, konten, urutan)
SELECT 'Visi', 'Menjadi berkat melalui pemberdayaan, inovasi, dan kepemimpinan.', 2
FROM DUAL WHERE @tentang_kosong;

INSERT INTO tentang_kami (judul_section, konten, urutan)
SELECT 'Misi', 'Memberdayakan perempuan agar mampu berkarya dan mandiri.', 3
FROM DUAL WHERE @tentang_kosong;
