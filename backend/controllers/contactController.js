/** Pesan dari formulir Kontak (tabel kontak) – dikirim pelanggan, dikelola admin */
const { query } = require('../config/db');
const { ok, fail, assertValid, trim, toIso, normalizePhone, isValidPhone } = require('../config/helpers');

const STATUSES = ['baru', 'dibaca', 'diproses', 'selesai'];

const mapMessage = (r) => ({
  id: r.id_kontak,
  name: r.nama,
  email: r.email,
  phone: r.no_telepon || '',
  message: r.pesan,
  status: r.status,
  createdAt: toIso(r.created_at),
  updatedAt: toIso(r.updated_at),
});

// POST /api/contacts  (publik)  { name, email, phone?, message }
exports.create = async (req, res) => {
  const b = req.body || {};
  const errors = {};
  const d = { name: trim(b.name), email: trim(b.email), phone: trim(b.phone), message: trim(b.message) };
  if (!d.name) errors.name = 'Nama wajib diisi';
  else if (d.name.length > 100) errors.name = 'Maksimal 100 karakter';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errors.email = 'Email tidak valid';
  if (d.phone && !isValidPhone(d.phone)) errors.phone = 'Nomor telepon tidak valid';
  if (d.message.length < 10) errors.message = 'Pesan minimal 10 karakter';
  else if (d.message.length > 2000) errors.message = 'Pesan maksimal 2000 karakter';
  assertValid(errors, 'Periksa kembali isian formulir');
  const result = await query('INSERT INTO kontak (nama, email, no_telepon, pesan) VALUES (?, ?, ?, ?)', [
    d.name,
    d.email,
    d.phone ? normalizePhone(d.phone) : null,
    d.message,
  ]);
  ok(res, { id: result.insertId }, 'Pesan terkirim. Kami akan segera menghubungi Anda.', 201);
};

// GET /api/contacts?status=&search=  (admin)
exports.list = async (req, res) => {
  const where = [];
  const params = [];
  if (STATUSES.includes(req.query.status)) {
    where.push('status = ?');
    params.push(req.query.status);
  }
  const search = trim(req.query.search).toLowerCase();
  if (search) {
    where.push("LOWER(CONCAT(nama, ' ', email, ' ', COALESCE(no_telepon, ''), ' ', pesan)) LIKE ?");
    params.push(`%${search}%`);
  }
  const rows = await query(`SELECT * FROM kontak ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id_kontak DESC`, params);
  const counts = await query('SELECT status, COUNT(*) AS total FROM kontak GROUP BY status');
  const summary = Object.fromEntries(STATUSES.map((s) => [s, Number(counts.find((c) => c.status === s)?.total || 0)]));
  ok(res, { messages: rows.map(mapMessage), summary });
};

// PATCH /api/contacts/:id  { status }
exports.updateStatus = async (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) fail(422, 'Status tidak valid');
  const result = await query('UPDATE kontak SET status = ? WHERE id_kontak = ?', [status, req.params.id]);
  if (!result.affectedRows) fail(404, 'Pesan tidak ditemukan');
  const [row] = await query('SELECT * FROM kontak WHERE id_kontak = ?', [req.params.id]);
  ok(res, mapMessage(row), 'Status pesan diperbarui');
};

// DELETE /api/contacts/:id
exports.remove = async (req, res) => {
  const result = await query('DELETE FROM kontak WHERE id_kontak = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'Pesan tidak ditemukan');
  ok(res, null, 'Pesan dihapus');
};
