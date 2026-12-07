/** Use case: Manajemen Produk & Lihat Produk (+ Filter, Search, Sort) – tabel produk */
const { query, withTransaction } = require('../config/db');
const {
  ok, fail, assertValid, trim, toNumber, toBool, toIso, imageUrl, resolveImage, removeUpload, uniqueSlug,
} = require('../config/helpers');

// jumlah terjual dari detail_penjualan (ulasan/testimoni berlaku untuk toko, bukan per produk)
const PRODUCT_SELECT = `
  SELECT p.*, k.nama_kategori, k.is_aktif AS kategori_aktif,
    (SELECT COALESCE(SUM(dp.jumlah), 0) FROM detail_penjualan dp WHERE dp.id_produk = p.id_produk) AS sold
  FROM produk p LEFT JOIN kategori k ON k.id_kategori = p.id_kategori`;

const mapProduct = (r) => ({
  id: r.id_produk,
  categoryId: r.id_kategori,
  categoryName: r.nama_kategori || 'Tanpa Kategori',
  name: r.nama_produk,
  slug: r.slug,
  mainIngredients: r.bahan_utama || '',
  description: r.deskripsi || '',
  descriptionByAi: Boolean(Number(r.deskripsi_dibuat_ai)),
  price: Number(r.harga),
  stock: Number(r.stok),
  image: imageUrl(r.gambar_utama),
  isActive: Boolean(Number(r.is_aktif)),
  isBestSeller: Boolean(Number(r.is_best_seller)),
  canFry: Boolean(Number(r.can_fry)),
  fryPrice: Number(r.fry_price || 0),
  sold: Number(r.sold || 0),
  createdAt: toIso(r.created_at),
});

const SORTS = {
  newest: 'created_at DESC, id_produk DESC',
  oldest: 'created_at ASC, id_produk ASC',
  price_asc: 'harga ASC',
  price_desc: 'harga DESC',
  name_asc: 'nama_produk ASC',
  name_desc: 'nama_produk DESC',
  popular: 'is_best_seller DESC, sold DESC, id_produk ASC',
  stock_asc: 'stok ASC',
};

exports.findProduct = async (id) => {
  const rows = await query(`${PRODUCT_SELECT} WHERE p.id_produk = ?`, [id]);
  return rows[0] ? { ...mapProduct(rows[0]), _row: rows[0] } : null;
};
const strip = ({ _row, ...p }) => p;

// GET /api/products?search=&category=&minPrice=&maxPrice=&inStock=&status=&sort=&includeInactive=
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (!(req.admin && q.includeInactive === 'true')) where.push('is_aktif = 1 AND COALESCE(kategori_aktif, 1) = 1');
  if (q.status === 'active') where.push('is_aktif = 1');
  if (q.status === 'inactive') where.push('is_aktif = 0');
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push("LOWER(CONCAT(nama_produk, ' ', COALESCE(deskripsi, ''), ' ', COALESCE(bahan_utama, ''), ' ', COALESCE(nama_kategori, ''))) LIKE ?");
    params.push(`%${search}%`);
  }
  if (q.category) {
    where.push('id_kategori = ?');
    params.push(Number(q.category));
  }
  if (toNumber(q.minPrice) > 0) {
    where.push('harga >= ?');
    params.push(Number(q.minPrice));
  }
  if (toNumber(q.maxPrice) > 0) {
    where.push('harga <= ?');
    params.push(Number(q.maxPrice));
  }
  if (q.inStock === 'true') where.push('stok > 0');
  const sql = `SELECT * FROM (${PRODUCT_SELECT}) AS t ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${SORTS[q.sort] || SORTS.newest}`;
  const rows = await query(sql, params);
  ok(res, rows.map(mapProduct));
};

// GET /api/products/:id  (admin dapat membuka produk nonaktif)
exports.detail = async (req, res) => {
  const product = await exports.findProduct(req.params.id);
  const visible = product && product.isActive && Number(product._row.kategori_aktif ?? 1) === 1;
  if (!product || (!visible && !req.admin)) fail(404, 'Produk tidak ditemukan');
  ok(res, strip(product));
};

const readProductBody = async (b) => {
  const errors = {};
  const data = {
    name: trim(b.name),
    categoryId: Number(b.categoryId),
    price: toNumber(b.price),
    stock: toNumber(b.stock),
    mainIngredients: trim(b.mainIngredients),
    description: trim(b.description),
    descriptionByAi: toBool(b.descriptionByAi),
    isActive: toBool(b.isActive, true),
    isBestSeller: toBool(b.isBestSeller),
    canFry: toBool(b.canFry),
    fryPrice: toNumber(b.fryPrice),
  };
  if (!data.name) errors.name = 'Nama produk wajib diisi';
  else if (data.name.length > 200) errors.name = 'Maksimal 200 karakter';
  if (data.mainIngredients.length > 255) errors.mainIngredients = 'Maksimal 255 karakter';
  const cat = data.categoryId ? await query('SELECT id_kategori FROM kategori WHERE id_kategori = ?', [data.categoryId]) : [];
  if (!cat.length) errors.categoryId = 'Pilih kategori';
  if (!(data.price > 0)) errors.price = 'Harga harus lebih dari 0';
  if (!(data.stock >= 0) || !Number.isInteger(data.stock)) errors.stock = 'Stok tidak boleh negatif';
  if (data.canFry && !(data.fryPrice >= 0)) errors.fryPrice = 'Harga tambahan goreng tidak valid';

  if (data.description.length > 2000) errors.description = 'Maksimal 2000 karakter';
  assertValid(errors, 'Data produk belum valid');
  data.fryPrice = data.canFry ? Math.max(0, data.fryPrice || 0) : 0;
  return data;
};

const productValues = (d, image, slug) => [
  d.categoryId,
  d.name,
  d.mainIngredients || null,
  d.description,
  d.descriptionByAi ? 1 : 0,
  d.price,
  image,
  slug,
  d.stock,
  d.isBestSeller ? 1 : 0,
  d.isActive ? 1 : 0,
  d.canFry ? 1 : 0,
  d.fryPrice,
];

// POST /api/products  (multipart/form-data, field gambar: image)
exports.create = async (req, res) => {
  const data = await readProductBody(req.body || {});
  const slug = await uniqueSlug(query, 'produk', 'id_produk', data.name);
  const result = await query(
    `INSERT INTO produk (id_kategori, nama_produk, bahan_utama, deskripsi, deskripsi_dibuat_ai, harga, gambar_utama, slug, stok,
       is_best_seller, is_aktif, can_fry, fry_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    productValues(data, resolveImage(req), slug),
  );
  ok(res, strip(await exports.findProduct(result.insertId)), 'Produk ditambahkan', 201);
};

// PUT /api/products/:id
exports.update = async (req, res) => {
  const current = await exports.findProduct(req.params.id);
  if (!current) fail(404, 'Produk tidak ditemukan');
  const data = await readProductBody(req.body || {});
  const slug = data.name === current.name ? current.slug : await uniqueSlug(query, 'produk', 'id_produk', data.name, current.id);
  await query(
    `UPDATE produk SET id_kategori = ?, nama_produk = ?, bahan_utama = ?, deskripsi = ?, deskripsi_dibuat_ai = ?, harga = ?, gambar_utama = ?,
       slug = ?, stok = ?, is_best_seller = ?, is_aktif = ?, can_fry = ?, fry_price = ? WHERE id_produk = ?`,
    [...productValues(data, resolveImage(req, current._row.gambar_utama), slug), current.id],
  );
  ok(res, strip(await exports.findProduct(current.id)), 'Produk diperbarui');
};

// DELETE /api/products/:id
// Produk yang sudah tercatat di penjualan tidak bisa dihapus (FK detail_penjualan RESTRICT) → sarankan nonaktifkan.
exports.remove = async (req, res) => {
  const current = await exports.findProduct(req.params.id);
  if (!current) fail(404, 'Produk tidak ditemukan');
  const [used] = await query('SELECT COUNT(*) AS total FROM detail_penjualan WHERE id_produk = ?', [current.id]);
  if (Number(used.total)) {
    fail(409, `Produk sudah tercatat di ${used.total} transaksi penjualan sehingga tidak bisa dihapus. Nonaktifkan produk agar tidak tampil di katalog.`);
  }
  await withTransaction(async (conn) => {
    await query('UPDATE order_items SET id_produk = NULL WHERE id_produk = ?', [current.id], conn);
    await query('DELETE FROM produk WHERE id_produk = ?', [current.id], conn); // detail_belanja.id_produk menjadi NULL (ON DELETE SET NULL)
  });
  removeUpload(current._row.gambar_utama);
  ok(res, null, 'Produk dihapus');
};
