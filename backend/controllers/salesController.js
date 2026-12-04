/**
 * Use case: Kelola Penjualan (tabel penjualan & detail_penjualan – input manual admin, per produk).
 * Stok produk berkurang saat penjualan dicatat dan kembali saat penjualan diubah/dihapus.
 * Pesanan website berstatus "selesai" juga otomatis dicatat di sini (lihat orderController).
 */
const { query, withTransaction } = require('../config/db');
const { ok, fail, assertValid, trim, toNumber, isDateKey, todayKey, toIso } = require('../config/helpers');

const mapSale = (s, items = []) => ({
  id: s.id_penjualan,
  date: String(s.tanggal_transaksi).slice(0, 10),
  total: Number(s.total),
  note: s.catatan || '',
  adminId: s.id_admin,
  adminName: s.admin_username || null,
  orderId: s.id_order || null,
  orderCode: s.order_number || null,
  items: items.map((d) => ({
    id: d.id_detail_penjualan,
    productId: d.id_produk,
    productName: d.nama_produk || '(produk dihapus)',
    price: Number(d.harga_satuan),
    qty: Number(d.jumlah),
    subtotal: Number(d.subtotal),
  })),
  createdAt: toIso(s.created_at),
  updatedAt: toIso(s.updated_at),
});

async function loadSales(whereSql = '', params = [], conn = undefined, limit = 0) {
  const sales = await query(
    `SELECT pj.*, a.username AS admin_username, o.id_order, o.order_number
     FROM penjualan pj LEFT JOIN admin a ON a.id_admin = pj.id_admin LEFT JOIN orders o ON o.id_penjualan = pj.id_penjualan
     ${whereSql} ORDER BY pj.tanggal_transaksi DESC, pj.id_penjualan DESC${limit ? ` LIMIT ${Number(limit)}` : ''}`,
    params,
    conn,
  );
  if (!sales.length) return [];
  const ids = sales.map((s) => s.id_penjualan);
  const items = await query(
    `SELECT dp.*, p.nama_produk FROM detail_penjualan dp LEFT JOIN produk p ON p.id_produk = dp.id_produk
     WHERE dp.id_penjualan IN (${ids.map(() => '?').join(',')}) ORDER BY dp.id_detail_penjualan`,
    ids,
    conn,
  );
  return sales.map((s) => mapSale(s, items.filter((d) => d.id_penjualan === s.id_penjualan)));
}
exports.loadSales = loadSales;
const findSale = async (id, conn) => (await loadSales('WHERE pj.id_penjualan = ?', [id], conn))[0];

/**
 * Susun detail penjualan. Harga satuan default = harga produk saat ini (snapshot),
 * boleh dikirim `price` sendiri (mis. harga goreng / diskon). Stok dicek terhadap stok + jumlah lama.
 */
async function buildSaleItems(conn, items, previous = []) {
  if (!Array.isArray(items) || !items.length) fail(422, 'Penjualan harus berisi minimal 1 produk', { items: 'Tambahkan minimal 1 produk' });
  const ids = [...new Set(items.map((it) => Number(it.productId)))];
  const products = await query(`SELECT id_produk, nama_produk, harga, stok FROM produk WHERE id_produk IN (${ids.map(() => '?').join(',')}) FOR UPDATE`, ids, conn);
  const perProduct = {};
  const result = items.map((it) => {
    const product = products.find((p) => p.id_produk === Number(it.productId));
    if (!product) fail(422, 'Produk tidak ditemukan', { items: 'Pilih produk untuk setiap baris' });
    const qty = Math.floor(Number(it.qty));
    if (!(qty > 0)) fail(422, `Jumlah ${product.nama_produk} minimal 1`, { items: 'Jumlah minimal 1' });
    const custom = toNumber(it.price);
    const price = custom >= 0 ? custom : Number(product.harga);
    perProduct[product.id_produk] = (perProduct[product.id_produk] || 0) + qty;
    return { productId: product.id_produk, name: product.nama_produk, price, qty, subtotal: price * qty };
  });
  Object.entries(perProduct).forEach(([id, qty]) => {
    const product = products.find((p) => p.id_produk === Number(id));
    const reserved = previous.filter((x) => x.productId === product.id_produk).reduce((s, x) => s + x.qty, 0);
    const available = Number(product.stok) + reserved;
    if (qty > available) fail(422, `Stok ${product.nama_produk} tidak cukup (tersedia ${available})`, { items: `Stok ${product.nama_produk} tersisa ${available}` });
  });
  return result;
}
exports.buildSaleItems = buildSaleItems;

/** direction -1 = kurangi stok, +1 = kembalikan stok */
async function adjustStock(conn, items, direction) {
  for (const it of items) {
    if (!it.productId) continue;
    await query('UPDATE produk SET stok = GREATEST(0, stok + ?) WHERE id_produk = ?', [direction * it.qty, it.productId], conn);
  }
}
exports.adjustStock = adjustStock;

async function insertDetails(conn, saleId, items) {
  for (const it of items) {
    await query('INSERT INTO detail_penjualan (id_penjualan, id_produk, harga_satuan, jumlah, subtotal) VALUES (?, ?, ?, ?, ?)', [saleId, it.productId, it.price, it.qty, it.subtotal], conn);
  }
}

/** Catat penjualan baru + kurangi stok. Dipakai juga saat pesanan website selesai. */
async function createSale(conn, { date, note, items, adminId }) {
  const built = await buildSaleItems(conn, items);
  const total = built.reduce((s, it) => s + it.subtotal, 0);
  const result = await query('INSERT INTO penjualan (tanggal_transaksi, total, catatan, id_admin) VALUES (?, ?, ?, ?)', [date, total, note || null, adminId || null], conn);
  await insertDetails(conn, result.insertId, built);
  await adjustStock(conn, built, -1);
  return result.insertId;
}
exports.createSale = createSale;

/** Ganti isi penjualan (stok lama dikembalikan, stok baru dikurangi). */
async function replaceSale(conn, saleId, { date, note, items }) {
  const current = await findSale(saleId, conn);
  if (!current) fail(404, 'Penjualan tidak ditemukan');
  const built = await buildSaleItems(conn, items, current.items);
  await adjustStock(conn, current.items, +1);
  await query('DELETE FROM detail_penjualan WHERE id_penjualan = ?', [saleId], conn);
  await insertDetails(conn, saleId, built);
  await adjustStock(conn, built, -1);
  await query('UPDATE penjualan SET tanggal_transaksi = ?, total = ?, catatan = ? WHERE id_penjualan = ?', [
    date || current.date,
    built.reduce((s, it) => s + it.subtotal, 0),
    note === undefined ? current.note || null : note || null,
    saleId,
  ], conn);
}
exports.replaceSale = replaceSale;

/** Hapus penjualan + kembalikan stok. */
async function deleteSale(conn, saleId) {
  const current = await findSale(saleId, conn);
  if (!current) return false;
  await adjustStock(conn, current.items, +1);
  await query('UPDATE orders SET id_penjualan = NULL WHERE id_penjualan = ?', [saleId], conn);
  await query('DELETE FROM penjualan WHERE id_penjualan = ?', [saleId], conn); // detail ikut terhapus (CASCADE)
  return true;
}
exports.deleteSale = deleteSale;

const readBody = (b = {}) => {
  const errors = {};
  if (!isDateKey(b.date)) errors.date = 'Tanggal transaksi wajib diisi';
  else if (b.date > todayKey()) errors.date = 'Tanggal tidak boleh melebihi hari ini';
  if (trim(b.note).length > 1000) errors.note = 'Catatan terlalu panjang';
  assertValid(errors, 'Data penjualan belum valid');
  return { date: b.date, note: trim(b.note), items: b.items };
};

// GET /api/sales?start=&end=&search=&source=manual|order
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (isDateKey(q.start)) {
    where.push('pj.tanggal_transaksi >= ?');
    params.push(q.start);
  }
  if (isDateKey(q.end)) {
    where.push('pj.tanggal_transaksi <= ?');
    params.push(q.end);
  }
  if (q.source === 'order') where.push('o.id_order IS NOT NULL');
  if (q.source === 'manual') where.push('o.id_order IS NULL');
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push(`(LOWER(COALESCE(pj.catatan, '')) LIKE ? OR LOWER(COALESCE(o.order_number, '')) LIKE ?
      OR EXISTS (SELECT 1 FROM detail_penjualan d JOIN produk p ON p.id_produk = d.id_produk WHERE d.id_penjualan = pj.id_penjualan AND LOWER(p.nama_produk) LIKE ?))`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  ok(res, await loadSales(where.length ? `WHERE ${where.join(' AND ')}` : '', params));
};

// POST /api/sales  { date, note, items: [{ productId, qty, price? }] }
exports.create = async (req, res) => {
  const d = readBody(req.body);
  const sale = await withTransaction(async (conn) => findSale(await createSale(conn, { ...d, adminId: req.admin.id }), conn));
  ok(res, sale, 'Penjualan dicatat', 201);
};

// PUT /api/sales/:id
exports.update = async (req, res) => {
  const d = readBody(req.body);
  const sale = await withTransaction(async (conn) => {
    await replaceSale(conn, Number(req.params.id), d);
    return findSale(Number(req.params.id), conn);
  });
  ok(res, sale, 'Penjualan diperbarui');
};

// DELETE /api/sales/:id
exports.remove = async (req, res) => {
  const deleted = await withTransaction((conn) => deleteSale(conn, Number(req.params.id)));
  if (!deleted) fail(404, 'Penjualan tidak ditemukan');
  ok(res, null, 'Penjualan dihapus, stok dikembalikan');
};
