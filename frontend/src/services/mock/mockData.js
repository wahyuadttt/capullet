import { DEFAULT_CONTENT } from '../../utils/config';
/**
 * Data dummy awal untuk mock API (mengikuti konten desain Figma Capullet).
 * Struktur field mengikuti rancangan tabel MySQL di docs/API.md.
 */
import { analyzeSentiment } from './sentiment';
import { toDateKey } from '../../utils/format';

const daysAgo = (n, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, (n * 7) % 60, 0, 0);
  return d.toISOString();
};

export function createSeed() {
  const categories = [
    { id: 1, name: 'Keripik', slug: 'keripik', description: 'Keripik renyah dan gurih', image: '/uploads/categories/keripik.jpg', createdAt: daysAgo(200) },
    { id: 2, name: 'Risol', slug: 'risol', description: 'Risol dengan berbagai isian', image: '/uploads/categories/risol.jpg', createdAt: daysAgo(200) },
    { id: 3, name: 'Minuman', slug: 'minuman', description: 'Minuman segar dan nikmat', image: '/uploads/categories/minuman.jpg', createdAt: daysAgo(200) },
  ];

  const p = (id, categoryId, name, price, stock, description, image, extra, age) => ({
    id,
    categoryId,
    name,
    price,
    stock,
    description,
    image,
    isActive: true,
    isBestSeller: false,
    canFry: false,
    fryPrice: 0,
    ...extra,
    createdAt: daysAgo(age),
  });

  const products = [
    p(1, 1, 'Keripik Mustofa Usus', 23000, 100, 'Olahan usus ayam pilihan yang renyah dan gurih.', '/uploads/products/keripik-mustofa-usus.jpg', { isBestSeller: true }, 2),
    p(2, 1, 'Keripik Mustofa Kulit', 25000, 100, 'Kulit ayam crispy dengan bumbu mustofa khas.', '/uploads/products/keripik-mustofa-kulit.jpg', {}, 90),
    p(3, 2, 'American Risol', 33000, 50, 'Isian smokebeef, telur, keju, dan mayones.', '/uploads/products/american-risol.jpg', { isBestSeller: true, canFry: true, fryPrice: 3000 }, 120),
    p(4, 2, 'American Mentai', 35000, 50, 'Risol premium dengan saus mentai yang creamy.', '/uploads/products/american-mentai.jpg', { canFry: true, fryPrice: 3000 }, 60),
    p(5, 3, 'Lemongrass', 7000, 200, 'Minuman segar serai dan lemon.', '/uploads/products/lemongrass.jpg', {}, 45),
    p(6, 3, 'Es Nutella', 20000, 150, 'Minuman coklat Nutella yang manis dan creamy.', '/uploads/products/es-nutella.jpg', {}, 30),
  ];

  const reviewSeed = [
    [3, 'Budi Santoso', 5, 'Rasanya mantap! Frozen foodnya praktis banget buat stok di rumah. Anak-anak suka banget sama risol mayonya.', 40],
    [1, 'PELANGIJAYA.2024', 5, 'Enak dan sudah lama langganan. Rekomen banget buat yang cari camilan gurih di Samarinda.', 32],
    [1, 'Oryza Maghfirotunisa', 5, 'Produksi usus ter the best! Enak renyah dan rasanya ga bisa bikin lupa. Bumbunya pas banget.', 25],
    [1, 'Muhammad Fadjar', 5, 'Produk ususnya saya suka yang original tidak pedas. Kerasnya pas, krenyes, dan gurihnya mantap pol!', 18],
    [2, 'Siti Aminah', 5, 'Pelayanan ramah, pengiriman cepat, dan rasanya konsisten enak dari dulu. Sukses terus Capullet!', 12],
    [4, 'Dewi Lestari', 4, 'Saus mentainya enak, cuma porsinya agak sedikit untuk harga segitu.', 9],
    [6, 'Fajar Nugroho', 3, 'Es nutellanya biasa saja, standar.', 6],
    [5, 'Sari Melati', 2, 'Lemongrass kemanisan dan esnya sudah cair waktu sampai. Kecewa.', 3],
  ];
  const reviews = reviewSeed.map(([productId, name, rating, comment, age], i) => {
    const s = analyzeSentiment(comment);
    return { id: i + 1, productId, name, rating, comment, sentiment: s.label, sentimentScore: s.score, createdAt: daysAgo(age, 14) };
  });

  // Pesanan 45 hari terakhir
  const customers = [
    ['Rina Wulandari', '081234567801', ''],
    ['Andi Pratama', '081234567802', 'Jl. Pahlawan No. 4, Samarinda'],
    ['Dewi Lestari', '081234567803', 'Jl. Antasari Gg. 3, Samarinda'],
    ['Fajar Nugroho', '081234567804', ''],
    ['Sari Melati', '081234567805', 'Perum Bukit Pinang Blok C2'],
    ['Budi Santoso', '081234567806', ''],
  ];
  const payments = ['qris', 'transfer', 'cash'];
  const orders = [];
  let orderId = 1;
  for (let day = 44; day >= 0; day -= 1) {
    const count = (day * 7) % 3;
    for (let k = 0; k < count; k += 1) {
      const c = customers[(day + k) % customers.length];
      const itemCount = 1 + ((day + k) % 2);
      const items = [];
      for (let j = 0; j < itemCount; j += 1) {
        const prod = products[(day * 3 + k * 5 + j * 2) % products.length];
        if (items.some((it) => it.productId === prod.id)) continue;
        const qty = 1 + ((day + j) % 3);
        const fried = prod.canFry && (day + j) % 2 === 0;
        const price = prod.price + (fried ? prod.fryPrice : 0);
        items.push({ productId: prod.id, name: prod.name, price, fried, qty, subtotal: price * qty });
      }
      const total = items.reduce((s, it) => s + it.subtotal, 0);
      const createdAt = daysAgo(day, 9 + ((k * 4 + day) % 9));
      const status =
        day > 3 ? (orderId % 13 === 0 ? 'dibatalkan' : 'selesai') : ['pending', 'pending', 'diproses', 'dikirim'][(day + k) % 4];
      orders.push({
        id: orderId,
        code: makeOrderCode(createdAt, orderId),
        customerName: c[0],
        phone: c[1],
        address: c[2],
        deliveryMethod: c[2] ? 'kurir' : 'pickup',
        paymentMethod: payments[orderId % payments.length],
        note: '',
        items,
        total,
        status,
        source: orderId % 4 !== 0 ? 'website' : 'offline',
        createdAt,
        updatedAt: createdAt,
      });
      orderId += 1;
    }
  }

  // Belanja bahan baku
  const materials = [
    ['Usus ayam', 'kg', 38000, 'Pasar Segiri'],
    ['Kulit ayam', 'kg', 30000, 'Pasar Segiri'],
    ['Tepung bumbu', 'kg', 16000, 'Toko Sumber Rejeki'],
    ['Minyak goreng', 'liter', 18000, 'Toko Sumber Rejeki'],
    ['Kulit risol', 'pack', 25000, 'Toko Bahan Kue Lestari'],
    ['Smoked beef', 'pack', 42000, 'Toko Frozen Jaya'],
    ['Keju cheddar', 'pcs', 24000, 'Toko Bahan Kue Lestari'],
    ['Mayones', 'pcs', 32000, 'Toko Bahan Kue Lestari'],
    ['Serai & lemon', 'kg', 20000, 'Pasar Pagi'],
    ['Nutella', 'pcs', 65000, 'Swalayan Mitra'],
    ['Botol plastik 250 ml', 'pcs', 1500, 'Toko Kemasan Jaya'],
    ['Standing pouch', 'pack', 25000, 'Toko Kemasan Jaya'],
  ];
  const purchases = [];
  let purchaseId = 1;
  for (let day = 44; day >= 0; day -= 3) {
    const n = 1 + (day % 2);
    for (let k = 0; k < n; k += 1) {
      const [materialName, unit, unitPrice, supplier] = materials[(day + k * 5) % materials.length];
      const qty = unit === 'pcs' && unitPrice < 5000 ? 100 : unit === 'pack' || unit === 'pcs' ? 2 + (day % 3) : 3 + ((day + k) % 5);
      purchases.push({
        id: purchaseId,
        date: toDateKey(daysAgo(day, 8)),
        materialName,
        qty,
        unit,
        unitPrice,
        total: qty * unitPrice,
        supplier,
        note: '',
        createdAt: daysAgo(day, 8),
      });
      purchaseId += 1;
    }
  }

  // Kegiatan (konten halaman publik "Kegiatan Kami")
  const activities = [
    {
      id: 1,
      title: 'Kita Indonesia Pasar Seni Tradisional',
      category: 'Event',
      badge: 'Event',
      location: 'GOR Segiri',
      description:
        'Capullet turut berpartisipasi dalam acara yang diselenggarakan oleh RBI Samarinda di Halaman GOR Segiri. Pengunjung bisa mencicipi keripik usus, risol, dan minuman segar khas Capullet.',
      image: '/uploads/activities/kita-indonesia.jpg',
      date: daysAgo(7).slice(0, 10),
    },
    {
      id: 2,
      title: 'Pojok UMKM',
      category: 'Bazar Rutin',
      badge: 'Akhir Pekan',
      location: 'Hotel Puri Senyiur',
      description:
        'Setiap akhir pekan, Capullet hadir di Lobby Hotel Puri Senyiur dalam acara Pojok UMKM. Mampir dan dapatkan produk Capullet langsung dari kami.',
      image: '/uploads/activities/pojok-umkm.jpg',
      date: daysAgo(30).slice(0, 10),
    },
  ];

  const admins = [{ id: 1, name: 'Admin', username: 'admin', email: 'admin@capullet.com', password: 'admin123', role: 'admin' }];

  // Konten situs (key/value) – nilai default ada di utils/config.js (DEFAULT_CONTENT)
  const content = Object.fromEntries(
    Object.entries(DEFAULT_CONTENT).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
  );

  return { categories, products, reviews, orders, purchases, activities, admins, content };
}

export function makeOrderCode(iso, id) {
  return `ORD-${new Date(iso).getFullYear()}-${String(id).padStart(3, '0')}`;
}
