// Konfigurasi global aplikasi. Nilai diambil dari file .env (lihat .env.example).
const env = import.meta.env || {};

// Default '/api' → diteruskan Vite ke backend Express (http://localhost:5000). Lihat vite.config.js.
export const API_URL = env.VITE_API_URL || '/api';

// Cadangan bila pengaturan 'whatsapp' belum diisi di Kelola Konten
export const WA_NUMBER = env.VITE_WA_NUMBER || '6282251004290';

/** Identitas merek (tetap). Info kontak, alamat, jam buka, dsb. diatur admin lewat Kelola Konten. */
export const STORE = {
  name: 'Capullet',
  legalName: 'Capullet Pangan Lumintu',
  tagline: 'A Taste To Remember',
};

/** Nilai awal konten situs – dipakai bila backend belum mengirim / key belum diisi. */
export const DEFAULT_CONTENT = {
  whatsapp: '6282251004290',
  phone_display: '+62 822-5100-4290',
  instagram: 'capull3t.smd',
  email: 'info@capullet.com',
  address: 'Jl. Subulussalam I no. 9, Sidomulyo, Kec. Samarinda Ilir, Kota Samarinda, Kalimantan Timur 75116',
  maps_name: 'Keripik Usus dan Kulit Samarinda Capulet',
  maps_url: 'https://www.google.com/maps/search/?api=1&query=Keripik+Usus+dan+Kulit+Samarinda+Capulet',
  footer_description: 'Capullet Pangan Lumintu memproduksi olahan keripik dan frozen food berkualitas.',
  // section Tentang Kami (tabel tentang_kami): urutan pertama = kisah utama, sisanya kartu (Visi, Misi, ...)
  about: [
    {
      id: 'd1',
      title: 'Kreasi keripik & frozen food dari Samarinda',
      content:
        'Capullet adalah sebuah perusahaan yang membuat kreasi makanan olahan keripik dan frozen food. Dengan tim yang berpengalaman, kami menyiapkan proses produksi higienis, kontrol kualitas ketat, dan pengiriman yang rapi agar setiap pesanan tiba dalam kondisi terbaik.',
      image: null,
    },
    { id: 'd2', title: 'Visi', content: 'Menjadi berkat melalui pemberdayaan, inovasi, dan kepemimpinan.', image: null },
    { id: 'd3', title: 'Misi', content: 'Memberdayakan perempuan agar mampu berkarya dan mandiri.', image: null },
  ],
  hours: [
    { day: 'Senin – Sabtu', time: '08.00 – 17.00', open: true },
    { day: 'Minggu', time: 'Tutup', open: false },
  ],
  faq: [
    { q: 'Apakah semua produk Capullet halal?', a: 'Ya, seluruh produk Capullet 100% halal, dibuat homemade dengan bahan premium.' },
    {
      q: 'Bagaimana cara memesan?',
      a: 'Pilih produk di Katalog, masukkan ke keranjang, isi data pemesan, lalu tekan “Kirim Pesanan ke WhatsApp”. Admin akan mengonfirmasi pesanan Anda.',
    },
    { q: 'Metode pembayaran apa saja yang tersedia?', a: 'Kami menerima QRIS, transfer bank, dan cash saat pengambilan.' },
    { q: 'Kapan jam operasional Capullet?', a: 'Senin – Sabtu pukul 08.00 – 17.00 WITA. Hari Minggu tutup.' },
  ],
};

/** URL gambar dari backend (mis. "/uploads/products/x.jpg"). Path relatif dibiarkan agar lewat proxy Vite. */
export const ASSET_BASE = env.VITE_ASSET_URL || '';
export const assetUrl = (path) => (!path || /^(https?:|data:|blob:)/.test(path) ? path : `${ASSET_BASE}${path}`);

export const ORDER_STATUS = {
  pending: { label: 'Pending', tone: 'warning' },
  dikonfirmasi: { label: 'Dikonfirmasi', tone: 'info' },
  diproses: { label: 'Diproses', tone: 'dark' },
  dikirim: { label: 'Dikirim', tone: 'purple' },
  selesai: { label: 'Selesai', tone: 'success' },
  dibatalkan: { label: 'Dibatalkan', tone: 'danger' },
};

export const PAYMENT_METHODS = {
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  cash: 'Cash',
};

export const DELIVERY_METHODS = {
  pickup: 'Ambil Sendiri',
  kurir: 'Pesan Kurir',
};

/** Saran satuan bahan baku (boleh diisi bebas) */
export const UNITS = ['kg', 'gram', 'liter', 'ml', 'butir', 'ikat', 'pak', 'jar', 'pcs', 'botol', 'karung'];

export const SORT_OPTIONS = [
  { value: 'popular', label: 'Terpopuler' },
  { value: 'newest', label: 'Terbaru' },
  { value: 'rating', label: 'Rating Tertinggi' },
  { value: 'price_asc', label: 'Harga Terendah' },
  { value: 'price_desc', label: 'Harga Tertinggi' },
  { value: 'name_asc', label: 'Nama A–Z' },
];


export const SENTIMENT_META = {
  positif: { label: 'Positif', tone: 'success' },
  negatif: { label: 'Negatif', tone: 'danger' },
  belum: { label: 'Belum dianalisis', tone: 'neutral' },
};
