/**
 * Use case: Buat Ulasan (pelanggan) & Lihat Ulasan dan Sentimen (admin) – tabel testimoni.
 * Sentimen biner (positif / negatif) sesuai kolom testimoni.sentimen; NULL = belum dianalisis / tidak dapat ditentukan.
 */
const { query } = require('../config/db');
const { ok, fail, assertValid, trim, toBool, nowSql, toIso } = require('../config/helpers');

const MODEL = 'leksikon-id-v1';

// ---------- analisis sentimen berbasis leksikon (bahasa Indonesia) ----------
const POSITIVE = [
  'enak', 'lezat', 'nikmat', 'sedap', 'mantap', 'mantul', 'mantab', 'gurih', 'renyah', 'krispi', 'crispy',
  'segar', 'fresh', 'lembut', 'empuk', 'wangi', 'harum', 'suka', 'puas', 'bagus', 'baik', 'rapi', 'rapih',
  'cepat', 'ramah', 'murah', 'terjangkau', 'worth', 'rekomen', 'rekomended', 'recommended', 'recommend',
  'terbaik', 'top', 'juara', 'oke', 'ok', 'mantep', 'pas', 'sesuai', 'higienis', 'bersih', 'favorit',
  'langganan', 'nagih', 'ketagihan', 'best', 'love', 'cinta', 'keren', 'mewah', 'awet', 'tahan', 'banyak',
  'melimpah', 'tebal', 'lumer', 'manis', 'pulen', 'istimewa', 'sempurna', 'memuaskan', 'senang', 'aman',
];
const NEGATIVE = [
  'kecewa', 'mengecewakan', 'jelek', 'buruk', 'parah', 'mahal', 'lama', 'lambat', 'telat', 'basi', 'keras',
  'alot', 'hambar', 'anyep', 'keasinan', 'kemanisan', 'pahit', 'gosong', 'hangus', 'bau', 'apek', 'rusak',
  'hancur', 'bocor', 'kotor', 'jorok', 'sedikit', 'kecil', 'tipis', 'zonk', 'nyesel', 'menyesal', 'lembek',
  'melempem', 'berminyak', 'dingin', 'cacat', 'salah', 'kurang', 'tidakenak', 'jutek', 'kasar', 'ribet',
  'asin', 'cair', 'encer', 'lecek', 'penyok',
];
const NEGATIONS = ['tidak', 'tdk', 'gak', 'ga', 'nggak', 'ngga', 'enggak', 'bukan', 'belum', 'kurang', 'jangan'];
const INTENSIFIERS = ['sangat', 'banget', 'bgt', 'sekali', 'amat', 'paling', 'super', 'terlalu'];
// "terlalu manis", "kebanyakan minyak" → sifat positif menjadi keluhan
const EXCESS = ['terlalu', 'kebanyakan', 'kelewat'];

/**
 * Analisis sentimen berbasis leksikon. Bila teks netral, rating dipakai sebagai penentu (≥4 positif, ≤2 negatif).
 * @returns {{ label: 'positif'|'negatif'|null, score: number }}  score dalam rentang -1..1
 */
function analyzeSentiment(text = '', rating = null) {
  const tokens = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let score = 0;
  tokens.forEach((token, i) => {
    let value = 0;
    if (POSITIVE.includes(token)) value = 1;
    else if (NEGATIVE.includes(token) && token !== 'kurang') value = -1;
    if (value === 0) return;
    const prev = tokens.slice(Math.max(0, i - 2), i);
    if (prev.some((t) => NEGATIONS.includes(t))) value *= -1;
    else if (value > 0 && prev.some((t) => EXCESS.includes(t))) value = -1;
    if (prev.some((t) => INTENSIFIERS.includes(t)) || INTENSIFIERS.includes(tokens[i + 1])) value *= 1.5;
    score += value;
  });
  tokens.forEach((t, i) => {
    if (t === 'kurang' && !POSITIVE.includes(tokens[i + 1])) score -= 0.5;
  });
  const normalized = tokens.length ? Math.max(-1, Math.min(1, score / Math.max(3, tokens.length / 3))) : 0;
  let label = score > 0.25 ? 'positif' : score < -0.25 ? 'negatif' : null;
  if (!label && rating) label = rating >= 4 ? 'positif' : rating <= 2 ? 'negatif' : null;
  return { label, score: Number(normalized.toFixed(4)) };
}
exports.analyzeSentiment = analyzeSentiment;

const mapReview = (r) => ({
  id: r.id_testimoni,
  productId: r.id_produk,
  productName: r.nama_produk ?? null,
  name: r.nama_pemberi,
  profile: r.profil || '',
  rating: r.rating === null || r.rating === undefined ? null : Number(r.rating),
  comment: r.isi_testimoni,
  source: r.sumber,
  sentiment: r.sentimen || null,
  sentimentScore: r.skor_sentimen === null || r.skor_sentimen === undefined ? null : Number(r.skor_sentimen),
  sentimentModel: r.model_sentimen || null,
  analyzedAt: toIso(r.dianalisis_at),
  isActive: Boolean(Number(r.is_aktif)),
  createdAt: toIso(r.created_at),
});

const SELECT = 'SELECT t.*, p.nama_produk FROM testimoni t LEFT JOIN produk p ON p.id_produk = t.id_produk';

// GET /api/products/:id/reviews  (publik – hanya ulasan aktif)
exports.listByProduct = async (req, res) => {
  const rows = await query(`${SELECT} WHERE t.id_produk = ? AND t.is_aktif = 1 ORDER BY t.created_at DESC, t.id_testimoni DESC`, [req.params.id]);
  ok(res, rows.map(mapReview));
};

// POST /api/products/:id/reviews atau POST /api/reviews { productId?, name, profile?, rating, comment }
exports.create = async (req, res) => {
  const b = req.body || {};
  const productId = Number(req.params.id || b.productId) || null;
  if (productId) {
    const [product] = await query('SELECT id_produk FROM produk WHERE id_produk = ? AND is_aktif = 1', [productId]);
    if (!product) fail(404, 'Produk tidak ditemukan');
  }
  const errors = {};
  const name = trim(b.name);
  const profile = trim(b.profile);
  const rating = Number(b.rating);
  const comment = trim(b.comment);
  if (!name) errors.name = 'Nama wajib diisi';
  else if (name.length > 100) errors.name = 'Nama maksimal 100 karakter';
  if (profile.length > 255) errors.profile = 'Maksimal 255 karakter';
  if (!(Number.isInteger(rating) && rating >= 1 && rating <= 5)) errors.rating = 'Pilih rating 1–5 bintang';
  if (comment.length < 5) errors.comment = 'Ulasan minimal 5 karakter';
  else if (comment.length > 1000) errors.comment = 'Ulasan maksimal 1000 karakter';
  assertValid(errors, 'Ulasan belum lengkap');

  const s = analyzeSentiment(comment, rating);
  const result = await query(
    `INSERT INTO testimoni (id_produk, nama_pemberi, profil, rating, isi_testimoni, sumber, sentimen, skor_sentimen, model_sentimen, dianalisis_at)
     VALUES (?, ?, ?, ?, ?, 'asli', ?, ?, ?, ?)`,
    [productId, name, profile || null, rating, comment, s.label, s.score, MODEL, nowSql()],
  );
  const [row] = await query(`${SELECT} WHERE t.id_testimoni = ?`, [result.insertId]);
  ok(res, mapReview(row), 'Terima kasih atas ulasan Anda!', 201);
};

// GET /api/reviews/latest?limit=8  (publik – "Kata Mereka" di beranda)
exports.latest = async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 20);
  const rows = await query(
    `${SELECT} WHERE t.is_aktif = 1 AND t.sentimen = 'positif' AND (t.rating IS NULL OR t.rating >= 4)
     ORDER BY t.created_at DESC, t.id_testimoni DESC LIMIT ${limit}`,
  );
  ok(res, rows.map(mapReview));
};

// GET /api/reviews?search=&sentiment=positif|negatif|belum&productId=&rating=&source=asli|dummy&status=active|hidden  (admin)
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (q.productId) {
    where.push('t.id_produk = ?');
    params.push(Number(q.productId));
  }
  if (q.rating) {
    where.push('t.rating = ?');
    params.push(Number(q.rating));
  }
  if (['asli', 'dummy'].includes(q.source)) {
    where.push('t.sumber = ?');
    params.push(q.source);
  }
  if (q.status === 'active') where.push('t.is_aktif = 1');
  if (q.status === 'hidden') where.push('t.is_aktif = 0');
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push("LOWER(CONCAT(t.nama_pemberi, ' ', t.isi_testimoni, ' ', COALESCE(p.nama_produk, ''))) LIKE ?");
    params.push(`%${search}%`);
  }
  const rows = await query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY t.created_at DESC, t.id_testimoni DESC`, params);
  let reviews = rows.map(mapReview);

  // ringkasan dihitung sebelum filter sentimen agar kartu ringkasan tetap utuh
  const rated = reviews.filter((r) => r.rating);
  const summary = {
    total: reviews.length,
    positif: reviews.filter((r) => r.sentiment === 'positif').length,
    negatif: reviews.filter((r) => r.sentiment === 'negatif').length,
    belum: reviews.filter((r) => !r.sentiment).length,
    avgRating: rated.length ? Number((rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1)) : 0,
  };
  if (q.sentiment === 'belum') reviews = reviews.filter((r) => !r.sentiment);
  else if (q.sentiment) reviews = reviews.filter((r) => r.sentiment === q.sentiment);
  ok(res, { reviews, summary });
};

// PATCH /api/reviews/:id  { isActive }  – tampilkan / sembunyikan ulasan (admin)
exports.setActive = async (req, res) => {
  const isActive = toBool(req.body?.isActive, true);
  const result = await query('UPDATE testimoni SET is_aktif = ? WHERE id_testimoni = ?', [isActive ? 1 : 0, req.params.id]);
  if (!result.affectedRows) fail(404, 'Ulasan tidak ditemukan');
  const [row] = await query(`${SELECT} WHERE t.id_testimoni = ?`, [req.params.id]);
  ok(res, mapReview(row), isActive ? 'Ulasan ditampilkan' : 'Ulasan disembunyikan');
};

// POST /api/reviews/analyze  { all?: boolean } – analisis ulasan yang sentimennya masih kosong (admin)
exports.analyze = async (req, res) => {
  const all = toBool(req.body?.all);
  const rows = await query(`SELECT * FROM testimoni ${all ? '' : 'WHERE sentimen IS NULL OR skor_sentimen IS NULL'}`);
  let updated = 0;
  for (const r of rows) {
    const s = analyzeSentiment(r.isi_testimoni, r.rating ? Number(r.rating) : null);
    // label yang sudah diisi manual (mis. data dummy berlabel) dipertahankan, kecuali diminta analisis ulang semua
    const label = all || !r.sentimen ? s.label : r.sentimen;
    await query('UPDATE testimoni SET sentimen = ?, skor_sentimen = ?, model_sentimen = ?, dianalisis_at = ? WHERE id_testimoni = ?', [
      label,
      s.score,
      all || !r.sentimen ? MODEL : r.model_sentimen || 'label-manual',
      nowSql(),
      r.id_testimoni,
    ]);
    updated += 1;
  }
  ok(res, { updated }, updated ? `${updated} ulasan dianalisis` : 'Semua ulasan sudah dianalisis');
};

// DELETE /api/reviews/:id  (admin)
exports.remove = async (req, res) => {
  const result = await query('DELETE FROM testimoni WHERE id_testimoni = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'Ulasan tidak ditemukan');
  ok(res, null, 'Ulasan dihapus');
};
