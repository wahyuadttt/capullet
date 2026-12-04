/** Use case: Manajemen Produk & Lihat Produk (+ Filter, Search, Sort) – tabel produk & komposisi_produk */
const { query, withTransaction } = require('../config/db');
const {
  ok, fail, assertValid, trim, toNumber, toBool, toIso, imageUrl, resolveImage, removeUpload, uniqueSlug, parseJsonField,
} = require('../config/helpers');

// rating rata-rata & jumlah ulasan (testimoni aktif), jumlah terjual (detail_penjualan)
const PRODUCT_SELECT = `
  SELECT p.*, k.nama_kategori, k.is_aktif AS kategori_aktif,
    (SELECT AVG(t.rating) FROM testimoni t WHERE t.id_produk = p.id_produk AND t.is_aktif = 1 AND t.rating IS NOT NULL) AS avg_rating,
    (SELECT COUNT(*) FROM testimoni t WHERE t.id_produk = p.id_produk AND t.is_aktif = 1) AS review_count,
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
  rating: r.avg_rating ? Number(Number(r.avg_rating).toFixed(1)) : 0,
  reviewCount: Number(r.review_count || 0),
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
  rating: 'avg_rating DESC, review_count DESC',
  stock_asc: 'stok ASC',
};

/** Komposisi bahan + estimasi biaya bahan per porsi (dari harga rata-rata pembelian) */
async function loadComposition(productId) {
  const rows = await query(
    `SELECT kp.id_bahan, kp.takaran_per_porsi, b.nama_bahan, b.satuan, h.harga_rata_rata
     FROM komposisi_produk kp JOIN bahan_baku b ON b.id_bahan = kp.id_bahan
     LEFT JOIN v_harga_rata_bahan h ON h.id_bahan = kp.id_bahan
     WHERE kp.id_produk = ? ORDER BY b.nama_bahan`,
    [productId],
  );
  const composition = rows.map((r) => ({
    materialId: r.id_bahan,
    materialName: r.nama_bahan,
    unit: r.satuan,
    amount: Number(r.takaran_per_porsi),
    avgPrice: r.harga_rata_rata === null || r.harga_rata_rata === undefined ? null : Math.round(Number(r.harga_rata_rata)),
  }));
  const costPerPortion = Math.round(composition.reduce((s, c) => s + (c.avgPrice ? c.amount * c.avgPrice : 0), 0));
  return { composition, costPerPortion };
}

exports.findProduct = async (id) => {
  const rows = await query(`${PRODUCT_SELECT} WHERE p.id_produk = ?`, [id]);
  return rows[0] ? { ...mapProduct(rows[0]), _row: rows[0] } : null;
};
const strip = ({ _row, ...p }) => p;

// GET /api/products?search=&category=&minPrice=&maxPrice=&inStock=&minRating=&status=&sort=&includeInactive=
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
  if (toNumber(q.minRating) > 0) {
    where.push('COALESCE(avg_rating, 0) >= ?');
    params.push(Number(q.minRating));
  }
  const sql = `SELECT * FROM (${PRODUCT_SELECT}) AS t ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${SORTS[q.sort] || SORTS.newest}`;
  const rows = await query(sql, params);
  ok(res, rows.map(mapProduct));
};

// GET /api/products/:id  (admin juga menerima komposisi bahan & estimasi biaya per porsi)
exports.detail = async (req, res) => {
  const product = await exports.findProduct(req.params.id);
  const visible = product && product.isActive && Number(product._row.kategori_aktif ?? 1) === 1;
  if (!product || (!visible && !req.admin)) fail(404, 'Produk tidak ditemukan');
  ok(res, req.admin ? { ...strip(product), ...(await loadComposition(product.id)) } : strip(product));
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
    composition: parseJsonField(b.composition, null),
  };
  if (!data.name) errors.name = 'Nama produk wajib diisi';
  else if (data.name.length > 200) errors.name = 'Maksimal 200 karakter';
  if (data.mainIngredients.length > 255) errors.mainIngredients = 'Maksimal 255 karakter';
  const cat = data.categoryId ? await query('SELECT id_kategori FROM kategori WHERE id_kategori = ?', [data.categoryId]) : [];
  if (!cat.length) errors.categoryId = 'Pilih kategori';
  if (!(data.price > 0)) errors.price = 'Harga harus lebih dari 0';
  if (!(data.stock >= 0) || !Number.isInteger(data.stock)) errors.stock = 'Stok tidak boleh negatif';
  if (data.canFry && !(data.fryPrice >= 0)) errors.fryPrice = 'Harga tambahan goreng tidak valid';

  if (data.composition !== null) {
    if (!Array.isArray(data.composition)) errors.composition = 'Format komposisi tidak valid';
    else {
      const seen = new Set();
      const ids = data.composition.map((c) => Number(c.materialId));
      const found = ids.length ? await query(`SELECT id_bahan FROM bahan_baku WHERE id_bahan IN (${ids.map(() => '?').join(',')})`, ids) : [];
      data.composition.forEach((c) => {
        const id = Number(c.materialId);
        if (!found.some((f) => f.id_bahan === id)) errors.composition = 'Pilih bahan baku untuk setiap baris komposisi';
        else if (!(Number(c.amount) > 0)) errors.composition = 'Takaran per porsi harus lebih dari 0';
        else if (seen.has(id)) errors.composition = 'Bahan yang sama tidak boleh dipilih dua kali';
        seen.add(id);
      });
    }
  }
  assertValid(errors, 'Data produk belum valid');
  data.fryPrice = data.canFry ? Math.max(0, data.fryPrice || 0) : 0;
  return data;
};

async function saveComposition(conn, productId, composition) {
  if (composition === null) return; // tidak dikirim → komposisi lama dipertahankan
  await query('DELETE FROM komposisi_produk WHERE id_produk = ?', [productId], conn);
  for (const c of composition) {
    await query('INSERT INTO komposisi_produk (id_produk, id_bahan, takaran_per_porsi) VALUES (?, ?, ?)', [productId, Number(c.materialId), Number(c.amount)], conn);
  }
}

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

// POST /api/products  (multipart/form-data, field gambar: image, komposisi: JSON string)
exports.create = async (req, res) => {
  const data = await readProductBody(req.body || {});
  const slug = await uniqueSlug(query, 'produk', 'id_produk', data.name);
  const id = await withTransaction(async (conn) => {
    const result = await query(
      `INSERT INTO produk (id_kategori, nama_produk, bahan_utama, deskripsi, deskripsi_dibuat_ai, harga, gambar_utama, slug, stok,
         is_best_seller, is_aktif, can_fry, fry_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      productValues(data, resolveImage(req), slug),
      conn,
    );
    await saveComposition(conn, result.insertId, data.composition);
    return result.insertId;
  });
  const product = await exports.findProduct(id);
  ok(res, { ...strip(product), ...(await loadComposition(id)) }, 'Produk ditambahkan', 201);
};

// PUT /api/products/:id
exports.update = async (req, res) => {
  const current = await exports.findProduct(req.params.id);
  if (!current) fail(404, 'Produk tidak ditemukan');
  const data = await readProductBody(req.body || {});
  const slug = data.name === current.name ? current.slug : await uniqueSlug(query, 'produk', 'id_produk', data.name, current.id);
  await withTransaction(async (conn) => {
    await query(
      `UPDATE produk SET id_kategori = ?, nama_produk = ?, bahan_utama = ?, deskripsi = ?, deskripsi_dibuat_ai = ?, harga = ?, gambar_utama = ?,
         slug = ?, stok = ?, is_best_seller = ?, is_aktif = ?, can_fry = ?, fry_price = ? WHERE id_produk = ?`,
      [...productValues(data, resolveImage(req, current._row.gambar_utama), slug), current.id],
      conn,
    );
    await saveComposition(conn, current.id, data.composition);
  });
  const product = await exports.findProduct(current.id);
  ok(res, { ...strip(product), ...(await loadComposition(current.id)) }, 'Produk diperbarui');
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
    await query('DELETE FROM produk WHERE id_produk = ?', [current.id], conn); // komposisi & testimoni ikut terhapus (CASCADE)
  });
  removeUpload(current._row.gambar_utama);
  ok(res, null, 'Produk dihapus');
};
