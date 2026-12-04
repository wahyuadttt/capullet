/**
 * Use case: Lihat Laporan Penjualan, Lihat Laporan Belanja & ringkasan Dashboard admin.
 * Penjualan dari tabel penjualan/detail_penjualan, belanja dari belanja/detail_belanja.
 * Estimasi biaya bahan per produk memakai view v_biaya_per_porsi (komposisi × harga rata-rata bahan).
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

  const costRows = await query('SELECT id_produk, biaya_bahan_per_porsi FROM v_biaya_per_porsi');
  const costOf = Object.fromEntries(costRows.map((r) => [r.id_produk, n(r.biaya_bahan_per_porsi)]));

  const daily = Object.fromEntries(dateRangeKeys(start, end).map((k) => [k, { date: k, total: 0, orders: 0 }]));
  const byProduct = {};
  sales.forEach((s) => {
    if (daily[s.date]) {
      daily[s.date].total += s.total;
      daily[s.date].orders += 1;
    }
    s.items.forEach((it) => {
      byProduct[it.productId] ??= { productId: it.productId, name: it.productName, qty: 0, revenue: 0, estimatedCost: 0 };
      byProduct[it.productId].qty += it.qty;
      byProduct[it.productId].revenue += it.subtotal;
      byProduct[it.productId].estimatedCost += it.qty * (costOf[it.productId] || 0);
    });
  });
  const topProducts = Object.values(byProduct)
    .map((p) => ({ ...p, estimatedCost: Math.round(p.estimatedCost), estimatedProfit: Math.round(p.revenue - p.estimatedCost) }))
    .sort((a, b) => b.revenue - a.revenue);

  // status pesanan website yang masuk pada periode ini
  const { from, to } = utcBounds(start, end);
  const statusRows = await query('SELECT status, COUNT(*) AS total FROM orders WHERE created_at >= ? AND created_at < ? GROUP BY status', [from, to]);
  const statusCount = { pending: 0, dikonfirmasi: 0, diproses: 0, dikirim: 0, selesai: 0, dibatalkan: 0 };
  statusRows.forEach((r) => {
    statusCount[STATUS_FROM_DB[r.status] || r.status] = n(r.total);
  });

  const revenue = sum(sales, (s) => s.total);
  const estimatedCost = sum(topProducts, (p) => p.estimatedCost);
  ok(res, {
    period: { start, end },
    summary: {
      revenue,
      orders: sales.length,
      itemsSold: sum(sales, (s) => sum(s.items, (it) => it.qty)),
      avgOrder: sales.length ? Math.round(revenue / sales.length) : 0,
      estimatedCost,
      estimatedProfit: revenue - estimatedCost,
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
  const byMaterial = {};
  list.forEach((p) => {
    if (daily[p.date]) {
      daily[p.date].total += p.total;
      daily[p.date].count += 1;
    }
    p.items.forEach((it) => {
      byMaterial[it.materialId] ??= { materialId: it.materialId, name: it.materialName, unit: it.unit, qty: 0, total: 0, count: 0 };
      const m = byMaterial[it.materialId];
      m.qty += it.qty;
      m.total += it.subtotal;
      m.count += 1;
    });
  });
  const materials = Object.values(byMaterial)
    .map((m) => ({ ...m, qty: Math.round(m.qty * 100) / 100, avgPrice: m.qty ? Math.round(m.total / m.qty) : 0 }))
    .sort((a, b) => b.total - a.total);
  const spending = sum(list, (p) => p.total);
  ok(res, {
    period: { start, end },
    summary: {
      spending,
      transactions: list.length,
      materials: materials.length,
      avgPerTransaction: list.length ? Math.round(spending / list.length) : 0,
    },
    daily: Object.values(daily),
    byMaterial: materials,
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
    estimatedCost: Math.round(n(r.estimasi_biaya_bahan)),
    estimatedProfit: Math.round(n(r.estimasi_laba_kotor)),
    positiveReviews: n(r.ulasan_positif),
    negativeReviews: n(r.ulasan_negatif),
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
      (SELECT COUNT(*) FROM bahan_baku) AS total_materials,
      (SELECT COUNT(*) FROM testimoni) AS total_reviews,
      (SELECT COUNT(*) FROM kegiatan) AS total_activities,
      (SELECT COUNT(*) FROM kontak WHERE status = 'baru') AS new_messages`);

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
    totalMaterials: n(c.total_materials),
    totalReviews: n(c.total_reviews),
    totalActivities: n(c.total_activities),
    newMessages: n(c.new_messages),
    lowStock: lowStock.map((p) => ({ id: p.id_produk, name: p.nama_produk, stock: n(p.stok) })),
    recentOrders,
    sentiment,
    last7: dateRangeKeys(last7Start, today).map((k) => ({ date: k, total: salesByDay[k] || 0 })),
  });
};
