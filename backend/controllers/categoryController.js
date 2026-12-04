/** Use case: Kelola Kategori (tabel kategori) */
const { query } = require('../config/db');
const { ok, fail, trim, toBool, toIso, imageUrl, resolveImage, removeUpload, uniqueSlug } = require('../config/helpers');

const SELECT = `SELECT k.*, (SELECT COUNT(*) FROM produk p WHERE p.id_kategori = k.id_kategori) AS jumlah_produk,
  (SELECT COUNT(*) FROM produk p WHERE p.id_kategori = k.id_kategori AND p.is_aktif = 1) AS jumlah_produk_aktif
  FROM kategori k`;

const mapCategory = (r, isAdmin) => ({
  id: r.id_kategori,
  name: r.nama_kategori,
  slug: r.slug,
  description: r.deskripsi || '',
  image: imageUrl(r.gambar),
  isActive: Boolean(Number(r.is_aktif)),
  // pelanggan hanya melihat jumlah produk aktif
  productCount: Number(isAdmin ? r.jumlah_produk : r.jumlah_produk_aktif),
  createdAt: toIso(r.created_at),
});

const findCategory = async (id) => (await query(`${SELECT} WHERE k.id_kategori = ?`, [id]))[0];

const validateName = async (name, exceptId = 0) => {
  if (!name) fail(422, 'Nama kategori wajib diisi', { name: 'Nama kategori wajib diisi' });
  if (name.length > 100) fail(422, 'Nama kategori terlalu panjang', { name: 'Maksimal 100 karakter' });
  const dup = await query('SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = ? AND id_kategori <> ?', [name.toLowerCase(), exceptId]);
  if (dup.length) fail(422, 'Kategori sudah ada', { name: 'Nama kategori sudah dipakai' });
};

// GET /api/categories  (publik: hanya kategori aktif; admin: semua)
exports.list = async (req, res) => {
  const rows = await query(`${SELECT} ${req.admin ? '' : 'WHERE k.is_aktif = 1'} ORDER BY k.id_kategori`);
  ok(res, rows.map((r) => mapCategory(r, Boolean(req.admin))));
};

// POST /api/categories  (JSON atau multipart dengan field image)
exports.create = async (req, res) => {
  const b = req.body || {};
  const name = trim(b.name);
  await validateName(name);
  const slug = await uniqueSlug(query, 'kategori', 'id_kategori', name);
  const result = await query('INSERT INTO kategori (nama_kategori, slug, deskripsi, gambar, is_aktif) VALUES (?, ?, ?, ?, ?)', [
    name,
    slug,
    trim(b.description),
    resolveImage(req),
    toBool(b.isActive, true) ? 1 : 0,
  ]);
  ok(res, mapCategory(await findCategory(result.insertId), true), 'Kategori ditambahkan', 201);
};

// PUT /api/categories/:id
exports.update = async (req, res) => {
  const category = await findCategory(req.params.id);
  if (!category) fail(404, 'Kategori tidak ditemukan');
  const b = req.body || {};
  const name = trim(b.name);
  await validateName(name, category.id_kategori);
  const slug = name === category.nama_kategori ? category.slug : await uniqueSlug(query, 'kategori', 'id_kategori', name, category.id_kategori);
  await query('UPDATE kategori SET nama_kategori = ?, slug = ?, deskripsi = ?, gambar = ?, is_aktif = ? WHERE id_kategori = ?', [
    name,
    slug,
    trim(b.description),
    resolveImage(req, category.gambar),
    toBool(b.isActive, Boolean(Number(category.is_aktif))) ? 1 : 0,
    category.id_kategori,
  ]);
  ok(res, mapCategory(await findCategory(category.id_kategori), true), 'Kategori diperbarui');
};

// DELETE /api/categories/:id  (ditolak bila masih dipakai produk – FK ON DELETE RESTRICT)
exports.remove = async (req, res) => {
  const category = await findCategory(req.params.id);
  if (!category) fail(404, 'Kategori tidak ditemukan');
  const used = Number(category.jumlah_produk);
  if (used) fail(409, `Kategori masih dipakai oleh ${used} produk. Pindahkan produknya atau nonaktifkan kategori ini.`);
  await query('DELETE FROM kategori WHERE id_kategori = ?', [category.id_kategori]);
  removeUpload(category.gambar);
  ok(res, null, 'Kategori dihapus');
};
