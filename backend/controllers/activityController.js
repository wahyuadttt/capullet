/** Use case: Kelola Kegiatan (admin) & halaman Kegiatan Kami (publik) – tabel kegiatan */
const { query } = require('../config/db');
const { ok, fail, assertValid, trim, toBool, isDateKey, toIso, imageUrl, resolveImage, removeUpload, uniqueSlug } = require('../config/helpers');

const CATEGORIES = ['Event', 'Bazar Rutin'];

const mapActivity = (r) => ({
  id: r.id_kegiatan,
  title: r.judul,
  slug: r.slug,
  category: r.kategori || 'Event',
  badge: r.label || r.kategori || 'Event',
  location: r.lokasi || '',
  description: r.deskripsi || '',
  image: imageUrl(r.gambar),
  date: r.tanggal_kegiatan ? String(r.tanggal_kegiatan).slice(0, 10) : null,
  isActive: Boolean(Number(r.is_aktif)),
  createdAt: toIso(r.created_at),
});

const findActivity = async (id) => (await query('SELECT * FROM kegiatan WHERE id_kegiatan = ?', [id]))[0];

const readBody = (b = {}) => {
  const errors = {};
  const data = {
    title: trim(b.title),
    category: CATEGORIES.includes(b.category) ? b.category : 'Event',
    badge: trim(b.badge),
    location: trim(b.location),
    description: trim(b.description),
    date: b.date || null,
    isActive: toBool(b.isActive, true),
  };
  if (!data.title) errors.title = 'Judul kegiatan wajib diisi';
  else if (data.title.length > 200) errors.title = 'Maksimal 200 karakter';
  if (data.date && !isDateKey(data.date)) errors.date = 'Tanggal tidak valid';
  if (data.location.length > 200) errors.location = 'Maksimal 200 karakter';
  if (data.badge.length > 40) errors.badge = 'Maksimal 40 karakter';
  if (data.description.length < 10) errors.description = 'Deskripsi minimal 10 karakter';
  assertValid(errors, 'Data kegiatan tidak valid');
  return data;
};

// GET /api/activities?category=  (publik: hanya yang aktif; admin: semua)
exports.list = async (req, res) => {
  const where = [];
  const params = [];
  if (!req.admin || req.query.status === 'active') where.push('is_aktif = 1');
  if (req.admin && req.query.status === 'inactive') where.push('is_aktif = 0');
  if (CATEGORIES.includes(req.query.category)) {
    where.push('kategori = ?');
    params.push(req.query.category);
  }
  // kegiatan tanpa tanggal ditampilkan setelah yang bertanggal
  const rows = await query(
    `SELECT * FROM kegiatan ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY (tanggal_kegiatan IS NULL), tanggal_kegiatan DESC, id_kegiatan DESC`,
    params,
  );
  ok(res, rows.map(mapActivity));
};

// GET /api/activities/:id  (id atau slug)
exports.detail = async (req, res) => {
  const [row] = await query('SELECT * FROM kegiatan WHERE id_kegiatan = ? OR slug = ?', [Number(req.params.id) || 0, req.params.id]);
  if (!row || (!Number(row.is_aktif) && !req.admin)) fail(404, 'Kegiatan tidak ditemukan');
  ok(res, mapActivity(row));
};

const values = (d) => [d.title, d.category, d.badge || null, d.location || null, d.description, d.date, d.isActive ? 1 : 0];

// POST /api/activities  (multipart, field gambar: image)
exports.create = async (req, res) => {
  const d = readBody(req.body);
  const slug = await uniqueSlug(query, 'kegiatan', 'id_kegiatan', d.title);
  const result = await query(
    'INSERT INTO kegiatan (judul, kategori, label, lokasi, deskripsi, tanggal_kegiatan, is_aktif, slug, gambar) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [...values(d), slug, resolveImage(req)],
  );
  ok(res, mapActivity(await findActivity(result.insertId)), 'Kegiatan ditambahkan', 201);
};

// PUT /api/activities/:id
exports.update = async (req, res) => {
  const current = await findActivity(req.params.id);
  if (!current) fail(404, 'Kegiatan tidak ditemukan');
  const d = readBody(req.body);
  const slug = d.title === current.judul ? current.slug : await uniqueSlug(query, 'kegiatan', 'id_kegiatan', d.title, current.id_kegiatan);
  await query(
    'UPDATE kegiatan SET judul = ?, kategori = ?, label = ?, lokasi = ?, deskripsi = ?, tanggal_kegiatan = ?, is_aktif = ?, slug = ?, gambar = ? WHERE id_kegiatan = ?',
    [...values(d), slug, resolveImage(req, current.gambar), current.id_kegiatan],
  );
  ok(res, mapActivity(await findActivity(current.id_kegiatan)), 'Kegiatan diperbarui');
};

// DELETE /api/activities/:id
exports.remove = async (req, res) => {
  const current = await findActivity(req.params.id);
  if (!current) fail(404, 'Kegiatan tidak ditemukan');
  await query('DELETE FROM kegiatan WHERE id_kegiatan = ?', [current.id_kegiatan]);
  removeUpload(current.gambar);
  ok(res, null, 'Kegiatan dihapus');
};
