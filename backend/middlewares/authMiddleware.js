/** Middleware autentikasi JWT untuk endpoint admin. Header: Authorization: Bearer <token> */
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { HttpError } = require('../config/helpers');
const { publicUser } = require('../controllers/authController');

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

async function findAdmin(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const rows = await query('SELECT id_admin, username, email FROM admin WHERE id_admin = ?', [payload.id]);
    return rows[0] ? publicUser(rows[0]) : null;
  } catch {
    return null;
  }
}

/** Wajib login sebagai admin */
async function requireAuth(req, res, next) {
  try {
    const admin = await findAdmin(readToken(req));
    if (!admin) return next(new HttpError(401, 'Sesi berakhir, silakan login kembali'));
    req.admin = admin;
    return next();
  } catch (err) {
    return next(err);
  }
}

/** Login opsional: req.admin diisi bila token valid (mis. admin melihat produk nonaktif) */
async function optionalAuth(req, res, next) {
  try {
    req.admin = await findAdmin(readToken(req));
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireAuth, optionalAuth };
