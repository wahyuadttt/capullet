/**
 * Use case: Kelola Konten – info yang tampil di halaman publik:
 *  - pengaturan_toko (satu baris, id_pengaturan = 1): nomor WhatsApp checkout, alamat, jam buka, media sosial, dll.
 *  - faq: pertanyaan yang sering diajukan
 *  - tentang_kami: section halaman Tentang Kami
 */
const { query } = require('../config/db');
const {
  ok, fail, assertValid, trim, toBool, toNumber, isValidPhone, normalizePhone, toIso, imageUrl, resolveImage, removeUpload,
} = require('../config/helpers');

// key API → panjang maksimal kolom di tabel pengaturan_toko (nama kolom = nama key)
const TEXT_KEYS = {
  whatsapp: 20,
  phone_display: 30,
  instagram: 100,
  email: 100,
  address: 500,
  maps_name: 200,
  maps_url: 500,
  footer_description: 500,
  status: 20,
};
const HOURS_MAX = 1000;
const SETTING_KEYS = [...Object.keys(TEXT_KEYS), 'hours'];

const mapFaq = (r) => ({
  id: r.id_faq,
  question: r.pertanyaan,
  answer: r.jawaban,
  order: Number(r.urutan || 0),
  isActive: Boolean(Number(r.is_aktif)),
});
const mapSection = (r) => ({
  id: r.id,
  title: r.judul_section || '',
  content: r.konten,
  image: imageUrl(r.gambar),
  order: Number(r.urutan || 0),
  isActive: Boolean(Number(r.is_aktif)),
});

const readSettings = async () => {
  const [row] = await query('SELECT * FROM pengaturan_toko WHERE id_pengaturan = 1');
  if (!row) return {};
  return Object.fromEntries(SETTING_KEYS.map((key) => [key, row[key] ?? '']));
};

// GET /api/content  (publik) – pengaturan toko + FAQ aktif + section Tentang Kami aktif
exports.get = async (req, res) => {
  const [settings, faq, about] = await Promise.all([
    readSettings(),
    query('SELECT * FROM faq WHERE is_aktif = 1 ORDER BY urutan, id_faq'),
    query('SELECT * FROM tentang_kami WHERE is_aktif = 1 ORDER BY urutan, id'),
  ]);
  ok(res, { ...settings, faq: faq.map(mapFaq), about: about.map(mapSection) });
};

// PUT /api/content  (admin) – body: sebagian/semua key pengaturan toko
exports.update = async (req, res) => {
  const b = req.body || {};
  const errors = {};
  const updates = {};
  Object.entries(TEXT_KEYS).forEach(([key, max]) => {
    if (b[key] === undefined) return;
    const value = String(b[key] ?? '').trim();
    if (value.length > max) errors[key] = `Maksimal ${max} karakter`;
    updates[key] = value;
  });
  if (b.hours !== undefined) {
    try {
      const parsed = typeof b.hours === 'string' ? JSON.parse(b.hours) : b.hours;
      if (!Array.isArray(parsed)) throw new Error('bukan array');
      updates.hours = JSON.stringify(parsed);
      if (updates.hours.length > HOURS_MAX) errors.hours = 'Jadwal terlalu panjang. Kurangi jumlah baris.';
    } catch {
      errors.hours = 'Format data tidak valid';
    }
  }
  if (updates.whatsapp !== undefined) {
    if (!isValidPhone(updates.whatsapp)) errors.whatsapp = 'Nomor WhatsApp tidak valid';
    else updates.whatsapp = normalizePhone(updates.whatsapp);
  }
  if (updates.address !== undefined && !updates.address) errors.address = 'Alamat wajib diisi';
  if (updates.status !== undefined && !['buka', 'tutup'].includes(updates.status)) errors.status = 'Status toko harus buka atau tutup';
  if (updates.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) errors.email = 'Email tidak valid';
  assertValid(errors, 'Periksa kembali isian konten');

  const keys = Object.keys(updates); // nama key sudah pasti dari daftar di atas, aman dipakai sebagai nama kolom
  if (keys.length) {
    const values = keys.map((k) => (updates[k] === '' && k !== 'whatsapp' ? null : updates[k]));
    const [exists] = await query('SELECT id_pengaturan FROM pengaturan_toko WHERE id_pengaturan = 1');
    if (exists) {
      await query(`UPDATE pengaturan_toko SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id_pengaturan = 1`, values);
    } else {
      if (!updates.whatsapp) assertValid({ whatsapp: 'Nomor WhatsApp wajib diisi' }, 'Periksa kembali isian konten');
      await query(`INSERT INTO pengaturan_toko (id_pengaturan, ${keys.join(', ')}) VALUES (1, ${keys.map(() => '?').join(', ')})`, values);
    }
  }
  ok(res, await readSettings(), 'Pengaturan toko diperbarui');
};

// ---------- FAQ ----------
const readFaq = (b = {}) => {
  const errors = {};
  const d = { question: trim(b.question), answer: trim(b.answer), order: Math.round(toNumber(b.order)) || 0, isActive: toBool(b.isActive, true) };
  if (d.question.length < 5) errors.question = 'Pertanyaan minimal 5 karakter';
  else if (d.question.length > 300) errors.question = 'Pertanyaan maksimal 300 karakter';
  if (d.answer.length < 5) errors.answer = 'Jawaban minimal 5 karakter';
  else if (d.answer.length > 1000) errors.answer = 'Jawaban maksimal 1000 karakter';
  assertValid(errors, 'Data FAQ belum valid');
  return d;
};
const findFaq = async (id) => (await query('SELECT * FROM faq WHERE id_faq = ?', [id]))[0];

// GET /api/content/faq  (admin – termasuk yang nonaktif)
exports.listFaq = async (req, res) => ok(res, (await query('SELECT * FROM faq ORDER BY urutan, id_faq')).map(mapFaq));

exports.createFaq = async (req, res) => {
  const d = readFaq(req.body);
  if (!d.order) {
    const [{ maxOrder }] = await query('SELECT COALESCE(MAX(urutan), 0) AS maxOrder FROM faq');
    d.order = Number(maxOrder) + 1;
  }
  const result = await query('INSERT INTO faq (pertanyaan, jawaban, urutan, is_aktif) VALUES (?, ?, ?, ?)', [d.question, d.answer, d.order, d.isActive ? 1 : 0]);
  ok(res, mapFaq(await findFaq(result.insertId)), 'FAQ ditambahkan', 201);
};

exports.updateFaq = async (req, res) => {
  const current = await findFaq(req.params.id);
  if (!current) fail(404, 'FAQ tidak ditemukan');
  const d = readFaq(req.body);
  await query('UPDATE faq SET pertanyaan = ?, jawaban = ?, urutan = ?, is_aktif = ? WHERE id_faq = ?', [d.question, d.answer, d.order, d.isActive ? 1 : 0, current.id_faq]);
  ok(res, mapFaq(await findFaq(current.id_faq)), 'FAQ diperbarui');
};

exports.removeFaq = async (req, res) => {
  const result = await query('DELETE FROM faq WHERE id_faq = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'FAQ tidak ditemukan');
  ok(res, null, 'FAQ dihapus');
};

// ---------- TENTANG KAMI ----------
const readSection = (b = {}) => {
  const errors = {};
  const d = { title: trim(b.title), content: trim(b.content), order: Math.round(toNumber(b.order)) || 0, isActive: toBool(b.isActive, true) };
  if (d.title.length > 200) errors.title = 'Maksimal 200 karakter';
  if (d.content.length < 5) errors.content = 'Isi minimal 5 karakter';
  else if (d.content.length > 5000) errors.content = 'Isi maksimal 5000 karakter';
  assertValid(errors, 'Data section belum valid');
  return d;
};
const findSection = async (id) => (await query('SELECT * FROM tentang_kami WHERE id = ?', [id]))[0];

// GET /api/content/about  (admin – termasuk yang nonaktif)
exports.listAbout = async (req, res) => ok(res, (await query('SELECT * FROM tentang_kami ORDER BY urutan, id')).map(mapSection));

exports.createAbout = async (req, res) => {
  const d = readSection(req.body);
  if (!d.order) {
    const [{ maxOrder }] = await query('SELECT COALESCE(MAX(urutan), 0) AS maxOrder FROM tentang_kami');
    d.order = Number(maxOrder) + 1;
  }
  const result = await query('INSERT INTO tentang_kami (judul_section, konten, gambar, urutan, is_aktif) VALUES (?, ?, ?, ?, ?)', [
    d.title || null,
    d.content,
    resolveImage(req),
    d.order,
    d.isActive ? 1 : 0,
  ]);
  ok(res, mapSection(await findSection(result.insertId)), 'Section ditambahkan', 201);
};

exports.updateAbout = async (req, res) => {
  const current = await findSection(req.params.id);
  if (!current) fail(404, 'Section tidak ditemukan');
  const d = readSection(req.body);
  await query('UPDATE tentang_kami SET judul_section = ?, konten = ?, gambar = ?, urutan = ?, is_aktif = ? WHERE id = ?', [
    d.title || null,
    d.content,
    resolveImage(req, current.gambar),
    d.order,
    d.isActive ? 1 : 0,
    current.id,
  ]);
  ok(res, mapSection(await findSection(current.id)), 'Section diperbarui');
};

exports.removeAbout = async (req, res) => {
  const current = await findSection(req.params.id);
  if (!current) fail(404, 'Section tidak ditemukan');
  await query('DELETE FROM tentang_kami WHERE id = ?', [current.id]);
  removeUpload(current.gambar);
  ok(res, null, 'Section dihapus');
};

