/** Helper bersama: format respons, error HTTP, tanggal (UTC ↔ WITA), nomor telepon, dll. */
const fs = require('fs');
const path = require('path');

// ---------- respons & error ----------
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
const fail = (status, message, errors) => {
  throw new HttpError(status, message, errors);
};
/** Format respons sukses: { success, message, data } */
const ok = (res, data = null, message = 'OK', status = 200) => res.status(status).json({ success: true, message, data });
/** Bungkus handler async agar error diteruskan ke error handler Express. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
/** Lempar 422 bila objek errors tidak kosong. */
const assertValid = (errors, message) => {
  if (Object.keys(errors).length) fail(422, message, errors);
};

// ---------- tipe data ----------
const toNumber = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
/** Terima boolean dari JSON maupun multipart ('1'/'0'/'true'/'false'). */
const toBool = (v, fallback = false) => {
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v === 'boolean') return v;
  return ['1', 'true', 'on', 'yes'].includes(String(v).toLowerCase());
};
const trim = (v) => (typeof v === 'string' ? v.trim() : '');
const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

// ---------- telepon ----------
const normalizePhone = (phone = '') => {
  let p = String(phone).replace(/[^\d]/g, '');
  if (p.startsWith('0')) p = `62${p.slice(1)}`;
  else if (p.startsWith('8')) p = `62${p}`;
  return p;
};
const isValidPhone = (phone = '') => /^628\d{7,12}$/.test(normalizePhone(phone));

// ---------- tanggal ----------
// DATETIME disimpan UTC "YYYY-MM-DD HH:MM:SS"; tanggal bisnis memakai zona APP_TZ_OFFSET (default WITA +08:00)
const tzOffsetMinutes = () => {
  const m = String(process.env.APP_TZ_OFFSET || '+08:00').match(/^([+-])(\d{2}):?(\d{2})$/);
  if (!m) return 480;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
};
const pad = (n) => String(n).padStart(2, '0');
/** Date → "YYYY-MM-DD HH:MM:SS" (UTC) untuk disimpan ke MySQL */
const toSqlDateTime = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};
const nowSql = () => toSqlDateTime(new Date());
/** "YYYY-MM-DD HH:MM:SS" (UTC dari MySQL) → ISO 8601 */
const toIso = (sqlDateTime) => (sqlDateTime ? `${String(sqlDateTime).replace(' ', 'T').slice(0, 19)}.000Z` : null);
/** Tanggal lokal (WITA) dari waktu UTC → "YYYY-MM-DD" */
const localDateKey = (dateLike = new Date()) => {
  const d = new Date(typeof dateLike === 'string' && !dateLike.includes('T') && dateLike.length > 10 ? toIso(dateLike) : dateLike);
  const local = new Date(d.getTime() + tzOffsetMinutes() * 60000);
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`;
};
const todayKey = () => localDateKey(new Date());
const isDateKey = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime());
const addDaysKey = (key, days) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const dateRangeKeys = (start, end) => {
  const keys = [];
  for (let k = start; k <= end && keys.length < 400; k = addDaysKey(k, 1)) keys.push(k);
  return keys;
};
/** Batas UTC [awal, akhir) untuk rentang tanggal lokal – dipakai di klausa WHERE created_at */
const utcBounds = (startKey, endKey) => {
  const off = tzOffsetMinutes() * 60000;
  const from = startKey ? toSqlDateTime(new Date(new Date(`${startKey}T00:00:00Z`).getTime() - off)) : null;
  const to = endKey ? toSqlDateTime(new Date(new Date(`${addDaysKey(endKey, 1)}T00:00:00Z`).getTime() - off)) : null;
  return { from, to };
};
/** Gabungkan tanggal lokal (YYYY-MM-DD) dengan jam lokal sekarang → DATETIME UTC */
const localDateWithCurrentTime = (dateKey, base = new Date()) => {
  const off = tzOffsetMinutes() * 60000;
  const local = new Date(base.getTime() + off);
  const msOfDay = local.getUTCHours() * 3600000 + local.getUTCMinutes() * 60000 + local.getUTCSeconds() * 1000;
  return toSqlDateTime(new Date(new Date(`${dateKey}T00:00:00Z`).getTime() + msOfDay - off));
};
/** Rentang default laporan: 30 hari terakhir */
const reportRange = (query) => {
  const end = isDateKey(query.end) ? query.end : todayKey();
  const start = isDateKey(query.start) ? query.start : addDaysKey(end, -29);
  return start <= end ? { start, end } : { start: end, end: start };
};

// ---------- file upload ----------
// Gambar disimpan di backend/uploads/images/ dan di database ditulis relatif, mis. "images/produk-123.jpg"
// (sama seperti data awal capullet.sql). URL publiknya: /uploads/images/produk-123.jpg
const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const IMAGE_DIR = 'images';
/** Path database → URL publik */
const imageUrl = (dbPath) => {
  if (!dbPath) return null;
  if (/^(https?:)?\/\//.test(dbPath) || dbPath.startsWith('/')) return dbPath;
  return `/uploads/${dbPath}`;
};
/** URL publik / path database → path database */
const toDbPath = (value) => (value ? String(value).replace(/^\/?uploads\//, '') : null);
/** Hapus file lama di folder uploads (abaikan bila tidak ada) */
const removeUpload = (dbPath) => {
  if (!dbPath || /^(https?:)?\/\//.test(dbPath)) return;
  const target = path.join(UPLOAD_ROOT, toDbPath(dbPath));
  if (!target.startsWith(UPLOAD_ROOT + path.sep)) return;
  fs.promises.unlink(target).catch(() => {});
};
/**
 * Tentukan nilai kolom gambar setelah request:
 * - ada file baru → "images/<file>" (file lama dihapus)
 * - removeImage=1 → null (file lama dihapus)
 * - selain itu → tetap gambar lama
 */
const resolveImage = (req, current = null) => {
  if (req.file) {
    removeUpload(current);
    return `${IMAGE_DIR}/${req.file.filename}`;
  }
  if (toBool(req.body?.removeImage)) {
    removeUpload(current);
    return null;
  }
  return current;
};
/** Ambil field JSON dari body (multipart mengirimnya sebagai string) */
const parseJsonField = (value, fallback = []) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};
/** Buat slug unik pada tabel tertentu: "nama-produk", "nama-produk-2", ... */
async function uniqueSlug(queryFn, table, idColumn, text, exceptId = 0) {
  const base = slugify(text) || 'item';
  let slug = base;
  for (let n = 2; ; n += 1) {
    const rows = await queryFn(`SELECT ${idColumn} FROM ${table} WHERE slug = ? AND ${idColumn} <> ?`, [slug, exceptId]);
    if (!rows.length) return slug;
    slug = `${base}-${n}`;
  }
}

module.exports = {
  HttpError,
  fail,
  ok,
  asyncHandler,
  assertValid,
  toNumber,
  toBool,
  trim,
  slugify,
  normalizePhone,
  isValidPhone,
  toSqlDateTime,
  nowSql,
  toIso,
  localDateKey,
  todayKey,
  isDateKey,
  addDaysKey,
  dateRangeKeys,
  utcBounds,
  localDateWithCurrentTime,
  reportRange,
  UPLOAD_ROOT,
  IMAGE_DIR,
  imageUrl,
  toDbPath,
  removeUpload,
  resolveImage,
  parseJsonField,
  uniqueSlug,
};
