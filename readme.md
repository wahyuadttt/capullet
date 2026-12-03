# Capullet

![Status](https://img.shields.io/badge/Status-In%20Development-yellow)

**Capullet** adalah website toko online untuk UMKM **Capullet Pangan Lumintu** di Samarinda. Pelanggan dapat melihat katalog keripik, risol, dan minuman, lalu memesannya melalui keranjang belanja yang otomatis terkirim ke WhatsApp. Di sisi lain, admin dapat mengelola produk, pesanan, kegiatan, serta konten informasi usaha secara terpusat melalui panel admin.

> **Catatan:** Proyek ini masih dalam tahap pengembangan aktif (*Work in Progress*). Beberapa fitur masih dalam proses penyempurnaan dan struktur kode dapat berubah sewaktu-waktu.

## Fitur Utama

### Pelanggan
* **Katalog Produk:** Menampilkan daftar produk makanan ringan (keripik, risol) dan minuman lengkap dengan detail harga serta deskripsi.
* **Keranjang & Pemesanan WhatsApp:** Memudahkan pelanggan memilih beberapa produk sekaligus dan mengirimkan rekap pesanan langsung ke WhatsApp penjual.
* **Informasi Usaha & Kegiatan:** Menyajikan profil UMKM dan pembaruan kegiatan usaha.

### Admin
* **Manajemen Produk & Konten:** Menambah, mengubah, dan menghapus data produk maupun konten halaman secara terpusat.
* **Pencatatan Pesanan:** Mengelola dan memantau data pesanan masuk dengan lebih rapi.
* **Manajemen Kegiatan:** Memperbarui informasi aktivitas atau agenda UMKM.

## Teknologi yang Digunakan

* **Frontend:** React, Tailwind CSS, HTML
* **Backend:** Node.js
* **Database:** MySQL

## Prasyarat & Instalasi

Pastikan perangkat lunak berikut sudah terpasang di komputer Anda sebelum menjalankan proyek:
* **Node.js** (disarankan versi LTS terbaru)
* **MySQL** (atau paket server lokal seperti XAMPP / Laragon)
* **Git**

### Langkah Instalasi

1. **Clone repositori ini:**
   ```bash
   git clone https://github.com/wahyuadttt/capullet.git
   cd capullet
   ```

2. **Siapkan Database MySQL:**
   * Nyalakan layanan server MySQL di komputer Anda.
   * Buat database baru (misalnya `capullet_db`) melalui phpMyAdmin, MySQL Workbench, atau terminal.
   * Jika terdapat file skema/migrasi `.sql` di dalam proyek, impor file tersebut ke dalam database yang baru dibuat.

3. **Instal Dependensi:**
   Jalankan perintah berikut untuk mengunduh seluruh paket yang dibutuhkan proyek (sesuaikan jika folder *frontend* dan *backend* dipisah):
   ```bash
   npm install
   ```

4. **Konfigurasi Environment Variable:**
   Salin file `.env.example` menjadi `.env` (atau buat file `.env` baru jika belum ada), lalu sesuaikan konfigurasi koneksi database MySQL dan port server:
   ```bash
   cp .env.example .env
   ```

5. **Jalankan Aplikasi:**
   Jalankan server pengembangan untuk memulai aplikasi secara lokal:
   ```bash
   npm run dev
   ```
   *(Catatan: Jika folder frontend dan backend terpisah, buka dua terminal berbeda dan jalankan perintah server pada masing-masing direktori).*

## Kontribusi

Saran, laporan *bug*, maupun kontribusi pengembangan sangat terbuka. Silakan buat *Issue* baru di repositori ini untuk mendiskusikan perubahan yang diinginkan.

---

Dikembangkan oleh **[@wahyuadttt](https://github.com/wahyuadttt)**
