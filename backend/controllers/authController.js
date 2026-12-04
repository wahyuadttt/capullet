/** Use case: Login & Logout admin (tabel admin) */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { ok, fail, trim } = require('../config/helpers');

const publicUser = (a) => ({ id: a.id_admin, name: a.username, username: a.username, email: a.email || '', role: 'admin' });
exports.publicUser = publicUser;

/** Hash bcrypt dari PHP ($2y$) setara dengan $2a$/$2b$ */
const comparePassword = (plain, hash) => bcrypt.compare(plain, String(hash || '').replace(/^\$2y\$/, '$2a$'));

// POST /api/auth/login  { username, password }  (username boleh diisi email)
exports.login = async (req, res) => {
  const login = trim(req.body?.username).toLowerCase();
  const password = String(req.body?.password || '');
  if (!login || !password) fail(422, 'Nama pengguna dan kata sandi wajib diisi');

  const rows = await query('SELECT * FROM admin WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1', [login, login]);
  const admin = rows[0];
  if (!admin || !(await comparePassword(password, admin.password))) fail(401, 'Nama pengguna atau kata sandi salah');

  const token = jwt.sign({ id: admin.id_admin }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
  ok(res, { token, user: publicUser(admin) }, 'Login berhasil');
};

// GET /api/auth/me
exports.me = async (req, res) => ok(res, req.admin);

// POST /api/auth/logout – JWT bersifat stateless, token cukup dihapus di sisi klien
exports.logout = async (req, res) => ok(res, null, 'Logout berhasil');

// PUT /api/auth/password  { currentPassword, newPassword }
exports.changePassword = async (req, res) => {
  const { currentPassword = '', newPassword = '' } = req.body || {};
  const [admin] = await query('SELECT * FROM admin WHERE id_admin = ?', [req.admin.id]);
  if (!(await comparePassword(String(currentPassword), admin.password))) fail(422, 'Kata sandi lama salah', { currentPassword: 'Kata sandi lama salah' });
  if (String(newPassword).length < 8) fail(422, 'Kata sandi baru minimal 8 karakter', { newPassword: 'Minimal 8 karakter' });
  const hash = await bcrypt.hash(String(newPassword), 10);
  await query('UPDATE admin SET password = ? WHERE id_admin = ?', [hash, admin.id_admin]);
  ok(res, null, 'Kata sandi diperbarui');
};

/** Buat akun admin dari .env bila tabel admin masih kosong (capullet.sql sudah berisi 1 admin). */
exports.ensureDefaultAdmin = async () => {
  const [{ total }] = await query('SELECT COUNT(*) AS total FROM admin');
  if (Number(total) > 0) return false;
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
  await query('INSERT INTO admin (username, password, email) VALUES (?, ?, ?)', [
    process.env.ADMIN_USERNAME || 'admin',
    hash,
    process.env.ADMIN_EMAIL || 'admin@capullet.com',
  ]);
  return true;
};
