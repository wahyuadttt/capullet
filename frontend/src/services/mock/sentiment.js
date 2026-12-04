/**
 * Analisis sentimen ulasan berbahasa Indonesia berbasis leksikon (kamus kata).
 *
 * Dipakai oleh mock API selama backend belum ada. Nantinya proses ini dipindah ke
 * backend (mis. model Naive Bayes / IndoBERT) dan hasilnya disimpan di tabel `reviews`
 * pada kolom `sentiment` & `sentiment_score`. Frontend cukup menampilkan hasilnya.
 */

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
];

const NEGATIONS = ['tidak', 'tdk', 'gak', 'ga', 'nggak', 'ngga', 'enggak', 'bukan', 'belum', 'kurang', 'jangan'];
const INTENSIFIERS = ['sangat', 'banget', 'bgt', 'sekali', 'amat', 'paling', 'super', 'terlalu'];

const tokenize = (text = '') =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

/**
 * @returns {{ label: 'positif'|'netral'|'negatif', score: number }}
 */
export function analyzeSentiment(text = '') {
  const tokens = tokenize(text);
  let score = 0;

  tokens.forEach((token, i) => {
    let value = 0;
    if (POSITIVE.includes(token)) value = 1;
    else if (NEGATIVE.includes(token) && token !== 'kurang') value = -1;
    if (value === 0) return;

    const prev = tokens.slice(Math.max(0, i - 2), i);
    const negated = prev.some((t) => NEGATIONS.includes(t));
    const boosted = prev.some((t) => INTENSIFIERS.includes(t)) || INTENSIFIERS.includes(tokens[i + 1]);

    if (negated) value *= -1;
    if (boosted) value *= 1.5;
    score += value;
  });

  // "kurang" berdiri sendiri (mis. "porsinya kurang") dianggap negatif ringan
  tokens.forEach((t, i) => {
    if (t === 'kurang' && !POSITIVE.includes(tokens[i + 1])) score -= 0.5;
  });

  const normalized = tokens.length ? Math.max(-1, Math.min(1, score / Math.max(3, tokens.length / 3))) : 0;
  const label = score > 0.25 ? 'positif' : score < -0.25 ? 'negatif' : 'netral';
  return { label, score: Number(normalized.toFixed(2)) };
}

