# Dokumentasi RESTful API – Capullet

Backend: `backend/` (Node.js + Express + MySQL). Database: `database/capullet.sql` + `database/migrasi_website.sql`.

## Konvensi

- Base URL: `http://localhost:5000/api` (saat development frontend memakai `/api` lewat proxy Vite).
- JSON dengan nama field `camelCase`; nama tabel/kolom di database tetap seperti di `capullet.sql`.
- Endpoint 🔒 wajib header `Authorization: Bearer <token>` (JWT dari login, masa berlaku `JWT_EXPIRES_IN`).
- Upload gambar (produk, kategori, kegiatan, section Tentang Kami): `multipart/form-data`, field file `image`
  (JPG/PNG/WEBP/GIF, maks. `UPLOAD_MAX_MB`). Kirim `removeImage=1` untuk menghapus gambar.
  File disimpan di `backend/uploads/images/`, di database ditulis `images/<file>`, dan dikirim ke klien sebagai URL `/uploads/images/<file>`.
- Tanggal: ISO 8601 untuk waktu (`createdAt`), `YYYY-MM-DD` untuk tanggal & filter. Laporan harian memakai zona `APP_TZ_OFFSET` (default WITA).

```json
{ "success": true, "message": "OK", "data": { } }
{ "success": false, "message": "Data produk belum valid", "errors": { "price": "Harga harus lebih dari 0" } }
```

| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil / data dibuat |
| 401 | Belum login / token kedaluwarsa (frontend otomatis logout) |
| 404 | Data tidak ditemukan |
| 409 | Konflik, mis. kategori/bahan/produk masih dipakai data lain |
| 422 | Validasi gagal – `errors` berisi pesan per field |

---

## 1. Auth – tabel `admin`

| Method | Endpoint | Body | `data` |
|---|---|---|---|
| POST | `/auth/login` | `{ username, password }` (username boleh email) | `{ token, user: { id, name, username, email, role } }` |
| GET 🔒 | `/auth/me` | – | user |
| PUT 🔒 | `/auth/password` | `{ currentPassword, newPassword }` (min. 8 karakter) | `null` |
| POST | `/auth/logout` | – | `null` |

Hash `$2y$` (bcrypt PHP) di `capullet.sql` diterima. Bila tabel `admin` kosong, server membuat admin dari `ADMIN_*` di `.env`.

## 2. Kategori – tabel `kategori`

| Method | Endpoint | Body | `data` |
|---|---|---|---|
| GET | `/categories` | – | publik: kategori aktif; 🔒 admin: semua. `[{ id, name, slug, description, image, isActive, productCount }]` |
| POST 🔒 | `/categories` | JSON / multipart: `name, description, isActive, image` | kategori (slug dibuat otomatis) |
| PUT 🔒 | `/categories/:id` | sama | kategori |
| DELETE 🔒 | `/categories/:id` | – | 409 bila masih ada produk (FK `RESTRICT`) |

## 3. Produk – tabel `produk` & `komposisi_produk`

**GET `/products`** – query: `search, category, minPrice, maxPrice, minRating, inStock=true, sort, status=active|inactive, includeInactive=true` (🔒).
`sort`: `newest | oldest | popular | rating | price_asc | price_desc | name_asc | name_desc | stock_asc`.
Publik hanya melihat produk aktif dari kategori aktif.

```json
{ "id": 3, "categoryId": 2, "categoryName": "Risol", "name": "American Risol", "slug": "american-risol",
  "mainIngredients": "Smokebeef, telur, keju, mayones", "description": "…", "descriptionByAi": false,
  "price": 33000, "stock": 50, "image": "/uploads/images/american-risol.jpg", "isActive": true,
  "isBestSeller": true, "canFry": true, "fryPrice": 3000, "rating": 5, "reviewCount": 1, "sold": 5 }
```

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/products/:id` | 🔒 admin juga menerima `composition: [{ materialId, materialName, unit, amount, avgPrice }]` & `costPerPortion` |
| POST 🔒 | `/products` | multipart: `name, categoryId, price, stock, mainIngredients, description, descriptionByAi, isActive, isBestSeller, canFry, fryPrice, image, composition` (JSON string `[{ materialId, amount }]`) |
| PUT 🔒 | `/products/:id` | sama; `composition` tidak dikirim = komposisi lama dipertahankan |
| DELETE 🔒 | `/products/:id` | 409 bila produk sudah tercatat di `detail_penjualan` – nonaktifkan saja |

`sold` = jumlah dari `detail_penjualan`; `rating` = rata-rata testimoni aktif.

## 4. Bahan baku – tabel `bahan_baku`

| Method | Endpoint | Body / query | `data` |
|---|---|---|---|
| GET 🔒 | `/materials` | `search, status=active|inactive` | `[{ id, name, unit, isActive, avgPrice, totalQty, totalSpending, usedByProducts, purchaseCount }]` |
| POST 🔒 | `/materials` | `{ name, unit, isActive }` | bahan |
| PUT 🔒 | `/materials/:id` | sama | bahan |
| DELETE 🔒 | `/materials/:id` | – | 409 bila sudah dipakai belanja/komposisi |

`avgPrice` dari view `v_harga_rata_bahan`.

## 5. Penjualan – tabel `penjualan` & `detail_penjualan` (Kelola Penjualan)

| Method | Endpoint | Body / query | `data` |
|---|---|---|---|
| GET 🔒 | `/sales` | `start, end, search, source=manual|order` | `[{ id, date, total, note, adminName, orderId, orderCode, items: [{ productId, productName, price, qty, subtotal }] }]` |
| POST 🔒 | `/sales` | `{ date, note, items: [{ productId, qty, price? }] }` | penjualan (201). `price` default = harga produk |
| PUT 🔒 | `/sales/:id` | sama | penjualan |
| DELETE 🔒 | `/sales/:id` | – | `null` |

Stok produk berkurang saat dicatat, dikembalikan saat diubah/dihapus. Stok kurang → 422.

## 6. Pesanan website – tabel `orders` & `order_items`

| Method | Endpoint | Body / query | Keterangan |
|---|---|---|---|
| POST | `/orders` | `{ customerName, phone, email?, deliveryMethod: pickup|kurir, address, paymentMethod: qris|transfer|cash, note, items: [{ productId, qty, fried }] }` | Checkout; harga dihitung server, stok dicek (belum dipotong). Kode `ORD-YYYY-NNN` |
| GET 🔒 | `/orders` | `search, status, start, end` | daftar pesanan |
| PUT 🔒 | `/orders/:id` | data pesanan + `status`, `shippingCost` | ubah pesanan |
| PATCH 🔒 | `/orders/:id/status` | `{ status }` | `pending | dikonfirmasi | diproses | dikirim | selesai | dibatalkan` |
| DELETE 🔒 | `/orders/:id` | – | catatan penjualannya tetap disimpan |

Status API ↔ database: `dikonfirmasi=confirmed, diproses=processing, dikirim=shipped, selesai=completed, dibatalkan=cancelled`.
Status **selesai** otomatis membuat penjualan (`orders.id_penjualan`) dan memotong stok; bila diubah dari selesai, penjualannya dihapus dan stok kembali.

## 7. Belanja bahan baku – tabel `belanja` & `detail_belanja`

| Method | Endpoint | Body / query | `data` |
|---|---|---|---|
| GET 🔒 | `/purchases` | `search, start, end, materialId` | `[{ id, date, total, note, adminName, items: [{ materialId, materialName, unit, qty, unitPrice, subtotal }] }]` |
| POST 🔒 | `/purchases` | `{ date, note, items: [{ materialId, qty, unitPrice }] }` | belanja (201) |
| PUT 🔒 | `/purchases/:id` | sama | belanja |
| DELETE 🔒 | `/purchases/:id` | – | `null` |

## 8. Ulasan & sentimen – tabel `testimoni`

| Method | Endpoint | Body / query | Keterangan |
|---|---|---|---|
| GET | `/products/:id/reviews` | – | ulasan aktif per produk |
| POST | `/products/:id/reviews` atau `/reviews` | `{ name, profile?, rating, comment, productId? }` | sentimen dianalisis otomatis (`sumber = 'asli'`) |
| GET | `/reviews/latest?limit=8` | – | ulasan positif terbaru (beranda) |
| GET 🔒 | `/reviews` | `search, sentiment=positif|negatif|belum, productId, rating, source=asli|dummy, status=active|hidden` | `{ reviews, summary: { total, positif, negatif, belum, avgRating } }` |
| PATCH 🔒 | `/reviews/:id` | `{ isActive }` | tampilkan / sembunyikan |
| POST 🔒 | `/reviews/analyze` | `{ all? }` | isi sentimen/skor yang masih kosong (label manual dipertahankan) |
| DELETE 🔒 | `/reviews/:id` | – | |

Objek ulasan: `{ id, productId, productName, name, profile, rating, comment, source, sentiment, sentimentScore, sentimentModel, analyzedAt, isActive, createdAt }`.
Sentimen biner (`positif` / `negatif`, `null` = belum dianalisis) dari kamus kata bahasa Indonesia (`model_sentimen = 'leksikon-id-v1'`).

## 9. Kegiatan – tabel `kegiatan`

| Method | Endpoint | Body / query | Keterangan |
|---|---|---|---|
| GET | `/activities` | `category=Event|Bazar Rutin`, 🔒 `status` | publik: hanya aktif |
| GET | `/activities/:id` | id atau slug | |
| POST 🔒 | `/activities` | multipart: `title, category, badge, location, date?, description, isActive, image` | slug otomatis |
| PUT 🔒 | `/activities/:id` | sama + `removeImage` | |
| DELETE 🔒 | `/activities/:id` | – | |

## 10. Konten situs – tabel `pengaturan_toko`, `faq`, `tentang_kami`

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/content` | `{ whatsapp, phone_display, instagram, email, address, maps_name, maps_url, footer_description, hours, faq: [{ id, question, answer, order }], about: [{ id, title, content, image, order }] }` (FAQ & section aktif saja). `hours` = JSON string `[{ day, time, open }]` |
| PUT 🔒 | `/content` | ubah pengaturan toko (sebagian/semua key di atas, tanpa `faq`/`about`) |
| GET / POST 🔒 | `/content/faq` | `{ question, answer, order, isActive }` |
| PUT / DELETE 🔒 | `/content/faq/:id` | |
| GET / POST 🔒 | `/content/about` | multipart `{ title, content, order, isActive, image }` |
| PUT / DELETE 🔒 | `/content/about/:id` | |

`whatsapp` dipakai sebagai nomor tujuan checkout. Section `about` urutan pertama = kisah utama, sisanya kartu (Visi, Misi, …).

## 11. Pesan kontak – tabel `kontak`

| Method | Endpoint | Body / query | Keterangan |
|---|---|---|---|
| POST | `/contacts` | `{ name, email, phone?, message }` | formulir halaman Kontak |
| GET 🔒 | `/contacts` | `status, search` | `{ messages, summary: { baru, dibaca, diproses, selesai } }` |
| PATCH 🔒 | `/contacts/:id` | `{ status }` | |
| DELETE 🔒 | `/contacts/:id` | – | |

## 12. Laporan & dashboard

**GET 🔒 `/reports/sales?start=&end=`** (default 30 hari terakhir)

```json
{ "period": { "start": "…", "end": "…" },
  "summary": { "revenue": 0, "orders": 0, "itemsSold": 0, "avgOrder": 0, "estimatedCost": 0, "estimatedProfit": 0,
               "fromWebsite": 0, "statusCount": { "pending": 0, "dikonfirmasi": 0, "diproses": 0, "dikirim": 0, "selesai": 0, "dibatalkan": 0 } },
  "daily": [{ "date": "2026-12-01", "total": 0, "orders": 0 }],
  "topProducts": [{ "productId": 1, "name": "…", "qty": 0, "revenue": 0, "estimatedCost": 0, "estimatedProfit": 0 }],
  "sales": [ /* objek penjualan */ ] }
```

`estimatedCost` = jumlah terjual × `v_biaya_per_porsi` (komposisi × harga rata-rata bahan). `statusCount` = pesanan website yang masuk pada periode tersebut.

**GET 🔒 `/reports/purchases?start=&end=`** → `period, summary { spending, transactions, materials, avgPerTransaction }, daily, byMaterial [{ materialId, name, unit, qty, total, count, avgPrice }], purchases`.

**GET 🔒 `/reports/products`** → isi view `v_laporan_produk` (sepanjang waktu): `[{ productId, name, qty, revenue, estimatedCost, estimatedProfit, positiveReviews, negativeReviews }]`.

**GET 🔒 `/dashboard`** → `todayRevenue, monthRevenue, monthSpending, monthProfit, pendingOrders, processingOrders, totalOrders, totalSales, totalRevenue, totalProducts, activeProducts, totalCategories, totalPurchases, totalMaterials, totalReviews, totalActivities, newMessages, lowStock[], recentOrders[], sentiment { positif, negatif, belum }, last7 [{ date, total }]`.
