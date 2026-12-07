/**
 * Use case: Lihat Laporan Penjualan, Lihat Laporan Belanja & ringkasan Dashboard admin.
 * Penjualan dari tabel penjualan/detail_penjualan, belanja dari belanja/detail_belanja.
 * Sesuai capullet.sql: belanja per produk hanya dari barang yang diberi id_produk,
 * sedangkan selisih (laba kasar) dihitung keseluruhan per tanggal (view v_ringkasan_harian).
 */
const { query } = require('../config/db');
const { ok, reportRange, utcBounds, dateRangeKeys, todayKey, addDaysKey } = require('../config/helpers');
const { loadOrders, STATUS_FROM_DB } = require('./orderController');
const { loadSales } = require('./salesController');
const { loadPurchases } = require('./purchaseController');

const sum = (list, fn) => list.reduce((s, x) => s + fn(x), 0);
const n = (v) => Number(v || 0);

// GET /api/reports/sales?start=YYYY-MM-DD&end=YYYY-MM-DD
exports.sales = async (req, res) => {
  const { start, end } = reportRange(req.query);
  const sales = await loadSales('WHERE pj.tanggal_transaksi >= ? AND pj.tanggal_transaksi <= ?', [start, end]);

  // ringkasan harian penjualan vs belanja (view v_ringkasan_harian)
  const dayRows = await query('SELECT * FROM v_ringkasan_harian WHERE tanggal >= ? AND tanggal <= ?', [start, end]);
  const dayMap = Object.fromEntries(dayRows.map((r) => [String(r.tanggal).slice(0, 10), r]));

  // belanja yang ditandai untuk produk tertentu pada periode ini
  const productSpendRows = await query(
    `SELECT db.id_produk, SUM(db.subtotal) AS total FROM detail_belanja db JOIN belanja b ON b.id_belanja = db.id_belanja
     WHERE db.id_produk IS NOT NULL AND b.tanggal_belanja >= ? AND b.tanggal_belanja <= ? GROUP BY db.id_produk`,
    [start, end],
  );
  const spendOf = Object.fromEntries(productSpendRows.map((r) => [r.id_produk, n(r.total)]));

  const daily = Object.fromEntries(
    dateRangeKeys(start, end).map((k) => [k, { date: k, total: 0, orders: 0, spending: n(dayMap[k]?.total_belanja) }]),
  );
  const byProduct = {};
  sales.forEach((s) => {
    if (daily[s.date]) {
      daily[s.date].total += s.total;
      daily[s.date].orders += 1;
    }
    s.items.forEach((it) => {
      byProduct[it.productId] ??= { productId: it.productId, name: it.productName, qty: 0, revenue: 0, spending: spendOf[it.productId] || 0 };
      byProduct[it.productId].qty += it.qty;
      byProduct[it.productId].revenue += it.subtotal;
    });
  });
  const topProducts = Object.values(byProduct).sort((a, b) => b.revenue - a.revenue);

  // status pesanan website yang masuk pada periode ini
  const { from, to } = utcBounds(start, end);
  const statusRows = await query('SELECT status, COUNT(*) AS total FROM orders WHERE created_at >= ? AND created_at < ? GROUP BY status', [from, to]);
  const statusCount = { pending: 0, dikonfirmasi: 0, diproses: 0, dikirim: 0, selesai: 0, dibatalkan: 0 };
  statusRows.forEach((r) => {
    statusCount[STATUS_FROM_DB[r.status] || r.status] = n(r.total);
  });

  const revenue = sum(sales, (s) => s.total);
  const spending = sum(dayRows, (r) => n(r.total_belanja));
  ok(res, {
    period: { start, end },
    summary: {
      revenue,
      orders: sales.length,
      itemsSold: sum(sales, (s) => sum(s.items, (it) => it.qty)),
      avgOrder: sales.length ? Math.round(revenue / sales.length) : 0,
      spending,
      grossProfit: revenue - spending,
      fromWebsite: sales.filter((s) => s.orderId).length,
      statusCount,
    },
    daily: Object.values(daily),
    topProducts,
    sales,
  });
};

// GET /api/reports/purchases?start=&end=
exports.purchases = async (req, res) => {
  const { start, end } = reportRange(req.query);
  const list = await loadPurchases('WHERE be.tanggal_belanja >= ? AND be.tanggal_belanja <= ?', [start, end]);
  const daily = Object.fromEntries(dateRangeKeys(start, end).map((k) => [k, { date: k, total: 0, count: 0 }]));
  const byItem = {};
  const byProduct = {};
  list.forEach((p) => {
    if (daily[p.date]) {
      daily[p.date].total += p.total;
      daily[p.date].count += 1;
    }
    p.items.forEach((it) => {
      // barang dengan nama sama (huruf besar/kecil diabaikan) digabung
      const key = it.name.trim().toLowerCase();
      byItem[key] ??= { name: it.name, unit: '', qty: 0, qtyComplete: true, total: 0, count: 0 };
      const m = byItem[key];
      m.total += it.subtotal;
      m.count += 1;
      if (it.qty === null) m.qtyComplete = false;
      else m.qty += it.qty;
      if (!m.unit && it.unit) m.unit = it.unit;
      if (it.productId) {
        byProduct[it.productId] ??= { productId: it.productId, name: it.productName || '(produk dihapus)', total: 0, count: 0 };
        byProduct[it.productId].total += it.subtotal;
        byProduct[it.productId].count += 1;
      }
    });
  });
  // harga rata-rata hanya bila semua baris barang itu mencatat jumlah
  const items = Object.values(byItem)
    .map(({ qtyComplete, ...m }) => ({
      ...m,
      qty: m.qty ? Math.round(m.qty * 100) / 100 : null,
      avgPrice: qtyComplete && m.qty ? Math.round(m.total / m.qty) : null,
    }))
    .sort((a, b) => b.total - a.total);
  const spending = sum(list, (p) => p.total);
  const productSpending = sum(Object.values(byProduct), (p) => p.total);
  ok(res, {
    period: { start, end },
    summary: {
      spending,
      transactions: list.length,
      items: items.length,
      avgPerTransaction: list.length ? Math.round(spending / list.length) : 0,
      productSpending,
      generalSpending: spending - productSpending,
    },
    daily: Object.values(daily),
    byItem: items,
    byProduct: Object.values(byProduct).sort((a, b) => b.total - a.total),
    purchases: list,
  });
};

// GET /api/reports/products – laporan per produk sepanjang waktu (view v_laporan_produk)
exports.products = async (req, res) => {
  const rows = await query('SELECT * FROM v_laporan_produk ORDER BY total_pendapatan DESC');
  ok(res, rows.map((r) => ({
    productId: r.id_produk,
    name: r.nama_produk,
    qty: n(r.total_terjual),
    revenue: n(r.total_pendapatan),
    spending: n(r.total_belanja_produk),
  })));
};

// GET /api/dashboard
exports.dashboard = async (req, res) => {
  const today = todayKey();
  const monthStart = `${today.slice(0, 8)}01`;
  const last7Start = addDaysKey(today, -6);

  const salesRows = await query(
    'SELECT tanggal_transaksi, SUM(total) AS total FROM penjualan WHERE tanggal_transaksi >= ? AND tanggal_transaksi <= ? GROUP BY tanggal_transaksi',
    [monthStart < last7Start ? monthStart : last7Start, today],
  );
  const salesByDay = Object.fromEntries(salesRows.map((r) => [String(r.tanggal_transaksi).slice(0, 10), n(r.total)]));
  const monthRevenue = sum(Object.entries(salesByDay).filter(([k]) => k >= monthStart), ([, v]) => v);
  const [spend] = await query('SELECT COALESCE(SUM(total), 0) AS total FROM belanja WHERE tanggal_belanja >= ? AND tanggal_belanja <= ?', [monthStart, today]);

  const [c] = await query(`SELECT
      (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
      (SELECT COUNT(*) FROM orders WHERE status IN ('confirmed', 'processing', 'shipped')) AS processing_orders,
      (SELECT COUNT(*) FROM orders) AS total_orders,
      (SELECT COUNT(*) FROM penjualan) AS total_sales,
      (SELECT COALESCE(SUM(total), 0) FROM penjualan) AS total_revenue,
      (SELECT COUNT(*) FROM produk) AS total_products,
      (SELECT COUNT(*) FROM produk WHERE is_aktif = 1) AS active_products,
      (SELECT COUNT(*) FROM kategori) AS total_categories,
      (SELECT COUNT(*) FROM belanja) AS total_purchases,
      (SELECT COUNT(*) FROM testimoni) AS total_reviews,
      (SELECT COUNT(*) FROM kegiatan) AS total_activities`);

  const sentimentRows = await query('SELECT sentimen, COUNT(*) AS total FROM testimoni GROUP BY sentimen');
  const sentiment = { positif: 0, negatif: 0, belum: 0 };
  sentimentRows.forEach((r) => {
    sentiment[r.sentimen || 'belum'] += n(r.total);
  });

  const lowStock = await query('SELECT id_produk, nama_produk, stok FROM produk WHERE is_aktif = 1 AND stok <= 5 ORDER BY stok ASC');
  const recentOrders = await loadOrders('', [], undefined, 5);
  const monthSpending = n(spend.total);

  ok(res, {
    todayRevenue: salesByDay[today] || 0,
    monthRevenue,
    monthSpending,
    monthProfit: monthRevenue - monthSpending,
    pendingOrders: n(c.pending_orders),
    processingOrders: n(c.processing_orders),
    totalOrders: n(c.total_orders),
    totalSales: n(c.total_sales),
    totalRevenue: n(c.total_revenue),
    totalProducts: n(c.total_products),
    activeProducts: n(c.active_products),
    totalCategories: n(c.total_categories),
    totalPurchases: n(c.total_purchases),
    totalReviews: n(c.total_reviews),
    totalActivities: n(c.total_activities),
    lowStock: lowStock.map((p) => ({ id: p.id_produk, name: p.nama_produk, stock: n(p.stok) })),
    recentOrders,
    sentiment,
    last7: dateRangeKeys(last7Start, today).map((k) => ({ date: k, total: salesByDay[k] || 0 })),
  });
};
