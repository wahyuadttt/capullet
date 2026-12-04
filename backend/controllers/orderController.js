/**
 * Use case: Buat Pesanan + Checkout ke WhatsApp (pelanggan) & pemantauan pesanan website (admin).
 * Tabel orders & order_items. Stok belum dipotong saat pesanan dibuat (hanya dicek);
 * ketika status menjadi "selesai", pesanan otomatis dicatat sebagai penjualan (stok berkurang),
 * dan bila status selesai dibatalkan, catatan penjualannya dihapus kembali.
 */
const { query, withTransaction } = require('../config/db');
const {
  ok, fail, assertValid, trim, normalizePhone, isValidPhone, toIso, utcBounds, isDateKey, localDateKey, todayKey, toBool,
} = require('../config/helpers');
const { createSale, replaceSale, deleteSale } = require('./salesController');

// status di API (bahasa Indonesia) ↔ ENUM di database
const STATUS_TO_DB = { pending: 'pending', dikonfirmasi: 'confirmed', diproses: 'processing', dikirim: 'shipped', selesai: 'completed', dibatalkan: 'cancelled' };
const STATUS_FROM_DB = Object.fromEntries(Object.entries(STATUS_TO_DB).map(([k, v]) => [v, k]));
const STATUSES = Object.keys(STATUS_TO_DB);
const DELIVERY = ['pickup', 'kurir'];
const PAYMENT = ['qris', 'transfer', 'cash'];
exports.STATUS_TO_DB = STATUS_TO_DB;
exports.STATUS_FROM_DB = STATUS_FROM_DB;

const mapOrder = (o, items = []) => ({
  id: o.id_order,
  code: o.order_number,
  customerName: o.customer_name,
  phone: o.customer_phone || '',
  email: o.customer_email || '',
  address: o.customer_address || '',
  deliveryMethod: o.delivery_method || 'pickup',
  paymentMethod: o.payment_method || 'transfer',
  note: o.notes || '',
  items: items.map((it) => ({
    productId: it.id_produk,
    name: it.nama_produk,
    price: Number(it.harga),
    fried: Boolean(Number(it.is_fried)),
    qty: Number(it.quantity),
    subtotal: Number(it.subtotal),
  })),
  subtotal: Number(o.subtotal),
  shippingCost: Number(o.shipping_cost || 0),
  total: Number(o.total_amount),
  status: STATUS_FROM_DB[o.status] || o.status,
  saleId: o.id_penjualan || null,
  createdAt: toIso(o.created_at),
  updatedAt: toIso(o.updated_at),
});

/** Ambil pesanan beserta item-itemnya */
async function loadOrders(whereSql = '', params = [], conn = undefined, limit = 0) {
  const orders = await query(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC, id_order DESC${limit ? ` LIMIT ${Number(limit)}` : ''}`, params, conn);
  if (!orders.length) return [];
  const ids = orders.map((o) => o.id_order);
  const items = await query(`SELECT * FROM order_items WHERE id_order IN (${ids.map(() => '?').join(',')}) ORDER BY id_order_item`, ids, conn);
  return orders.map((o) => mapOrder(o, items.filter((it) => it.id_order === o.id_order)));
}
exports.loadOrders = loadOrders;
const findOrder = async (id, conn) => (await loadOrders('WHERE id_order = ?', [id], conn))[0];

const validateCustomer = (b) => {
  const errors = {};
  if (!trim(b.customerName)) errors.customerName = 'Nama wajib diisi';
  else if (trim(b.customerName).length > 100) errors.customerName = 'Maksimal 100 karakter';
  if (!isValidPhone(b.phone)) errors.phone = 'Nomor WhatsApp tidak valid';
  if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trim(b.email))) errors.email = 'Email tidak valid';
  if (b.deliveryMethod && !DELIVERY.includes(b.deliveryMethod)) errors.deliveryMethod = 'Metode pengambilan tidak valid';
  if (b.paymentMethod && !PAYMENT.includes(b.paymentMethod)) errors.paymentMethod = 'Metode pembayaran tidak valid';
  if (b.deliveryMethod === 'kurir' && !trim(b.address)) errors.address = 'Alamat wajib diisi untuk pengantaran';
  if (b.status && !STATUSES.includes(b.status)) errors.status = 'Status tidak valid';
  assertValid(errors, 'Data pemesan belum lengkap');
};

/** Susun item dari data produk terbaru (harga dihitung di server) dan cek ketersediaan stok. */
async function buildItems(conn, items) {
  if (!Array.isArray(items) || !items.length) fail(422, 'Pesanan harus berisi minimal 1 produk');
  const merged = {};
  items.forEach((it) => {
    const key = `${Number(it.productId)}-${toBool(it.fried) ? 1 : 0}`;
    merged[key] = (merged[key] || 0) + Math.max(0, Math.floor(Number(it.qty) || 0));
  });
  const ids = [...new Set(Object.keys(merged).map((k) => Number(k.split('-')[0])))];
  const products = await query(`SELECT * FROM produk WHERE id_produk IN (${ids.map(() => '?').join(',')})`, ids, conn);
  const perProduct = {};
  const result = Object.entries(merged).map(([key, qty]) => {
    const [id, friedFlag] = key.split('-');
    const product = products.find((p) => p.id_produk === Number(id));
    if (!product || !Number(product.is_aktif)) fail(422, 'Ada produk yang sudah tidak tersedia, silakan perbarui keranjang');
    if (qty < 1) fail(422, `Jumlah ${product.nama_produk} minimal 1`);
    const fried = friedFlag === '1' && Boolean(Number(product.can_fry));
    const price = Number(product.harga) + (fried ? Number(product.fry_price || 0) : 0);
    perProduct[product.id_produk] = (perProduct[product.id_produk] || 0) + qty;
    return { productId: product.id_produk, name: product.nama_produk, price, fried, qty, subtotal: price * qty };
  });
  Object.entries(perProduct).forEach(([id, qty]) => {
    const product = products.find((p) => p.id_produk === Number(id));
    if (qty > Number(product.stok)) fail(422, `Stok ${product.nama_produk} tidak cukup (tersisa ${product.stok})`);
  });
  return result;
}

async function insertItems(conn, orderId, items) {
  for (const it of items) {
    await query('INSERT INTO order_items (id_order, id_produk, nama_produk, harga, quantity, subtotal, is_fried) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId,
      it.productId,
      it.fried ? `${it.name} (Digoreng)` : it.name,
      it.price,
      it.qty,
      it.subtotal,
      it.fried ? 1 : 0,
    ], conn);
  }
}

/** Sinkronkan pesanan dengan tabel penjualan sesuai statusnya. */
async function syncSale(conn, orderId, adminId) {
  const order = await findOrder(orderId, conn);
  const saleItems = () => {
    if (order.items.some((it) => !it.productId)) fail(422, 'Ada produk pada pesanan ini yang sudah dihapus sehingga tidak bisa dicatat sebagai penjualan');
    return order.items.map((it) => ({ productId: it.productId, qty: it.qty, price: it.price }));
  };
  const note = `Pesanan website ${order.code} – ${order.customerName}`;
  if (order.status === 'selesai') {
    if (order.saleId) await replaceSale(conn, order.saleId, { items: saleItems(), note });
    else {
      const saleId = await createSale(conn, { date: todayKey(), note, items: saleItems(), adminId });
      await query('UPDATE orders SET id_penjualan = ? WHERE id_order = ?', [saleId, orderId], conn);
    }
  } else if (order.saleId) {
    await deleteSale(conn, order.saleId);
    await query('UPDATE orders SET id_penjualan = NULL WHERE id_order = ?', [orderId], conn);
  }
}

// POST /api/orders – pelanggan checkout dari website
exports.create = async (req, res) => {
  const b = req.body || {};
  validateCustomer({ ...b, status: undefined });
  const order = await withTransaction(async (conn) => {
    const items = await buildItems(conn, b.items);
    const subtotal = items.reduce((s, it) => s + it.subtotal, 0);
    const result = await query(
      `INSERT INTO orders (order_number, customer_name, customer_phone, customer_email, customer_address, subtotal, shipping_cost,
         total_amount, payment_method, status, notes, delivery_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        trim(b.customerName),
        normalizePhone(b.phone),
        trim(b.email) || null,
        b.deliveryMethod === 'kurir' ? trim(b.address) : trim(b.address) || '',
        subtotal,
        0, // ongkos kirim kurir dikonfirmasi admin via WhatsApp
        subtotal,
        b.paymentMethod || 'transfer',
        'pending',
        trim(b.note) || null,
        b.deliveryMethod || 'pickup',
      ],
      conn,
    );
    const id = result.insertId;
    const [row] = await query('SELECT created_at FROM orders WHERE id_order = ?', [id], conn);
    const year = row?.created_at ? localDateKey(row.created_at).slice(0, 4) : todayKey().slice(0, 4);
    await query('UPDATE orders SET order_number = ? WHERE id_order = ?', [`ORD-${year}-${String(id).padStart(3, '0')}`, id], conn);
    await insertItems(conn, id, items);
    return findOrder(id, conn);
  });
  ok(res, order, 'Pesanan berhasil dibuat', 201);
};

// GET /api/orders?search=&status=&start=&end=  (admin)
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (STATUSES.includes(q.status)) {
    where.push('status = ?');
    params.push(STATUS_TO_DB[q.status]);
  }
  const { from, to } = utcBounds(isDateKey(q.start) ? q.start : null, isDateKey(q.end) ? q.end : null);
  if (from) {
    where.push('created_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('created_at < ?');
    params.push(to);
  }
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push(`(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR customer_phone LIKE ?
      OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.id_order = orders.id_order AND LOWER(oi.nama_produk) LIKE ?))`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  ok(res, await loadOrders(where.length ? `WHERE ${where.join(' AND ')}` : '', params));
};

// PUT /api/orders/:id – ubah data pesanan (admin)
exports.update = async (req, res) => {
  const b = req.body || {};
  validateCustomer(b);
  const order = await withTransaction(async (conn) => {
    const current = await findOrder(req.params.id, conn);
    if (!current) fail(404, 'Pesanan tidak ditemukan');
    // bila pesanan sudah tercatat sebagai penjualan, stok yang terpotong olehnya dihitung tersedia kembali
    const finalItems = current.saleId ? await buildItemsAllowingReserved(conn, b.items, current) : await buildItems(conn, b.items);
    const subtotal = finalItems.reduce((s, it) => s + it.subtotal, 0);
    const shipping = Math.max(0, Number(b.shippingCost ?? current.shippingCost) || 0);
    await query(
      `UPDATE orders SET customer_name = ?, customer_phone = ?, customer_email = ?, customer_address = ?, delivery_method = ?, payment_method = ?,
         notes = ?, subtotal = ?, shipping_cost = ?, total_amount = ?, status = ? WHERE id_order = ?`,
      [
        trim(b.customerName),
        normalizePhone(b.phone),
        trim(b.email) || null,
        trim(b.address),
        b.deliveryMethod || current.deliveryMethod,
        b.paymentMethod || current.paymentMethod,
        trim(b.note) || null,
        subtotal,
        shipping,
        subtotal + shipping,
        STATUS_TO_DB[b.status || current.status],
        current.id,
      ],
      conn,
    );
    await query('DELETE FROM order_items WHERE id_order = ?', [current.id], conn);
    await insertItems(conn, current.id, finalItems);
    await syncSale(conn, current.id, req.admin.id);
    return findOrder(current.id, conn);
  });
  ok(res, order, 'Pesanan diperbarui');
};

/** Seperti buildItems, tetapi stok yang sedang dipakai penjualan pesanan ini dianggap tersedia. */
async function buildItemsAllowingReserved(conn, items, current) {
  const reserved = {};
  current.items.forEach((it) => {
    if (it.productId) reserved[it.productId] = (reserved[it.productId] || 0) + it.qty;
  });
  for (const [id, qty] of Object.entries(reserved)) await query('UPDATE produk SET stok = stok + ? WHERE id_produk = ?', [qty, Number(id)], conn);
  try {
    return await buildItems(conn, items);
  } finally {
    for (const [id, qty] of Object.entries(reserved)) await query('UPDATE produk SET stok = stok - ? WHERE id_produk = ?', [qty, Number(id)], conn);
  }
}

// PATCH /api/orders/:id/status  { status }
exports.updateStatus = async (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) fail(422, 'Status tidak valid');
  const order = await withTransaction(async (conn) => {
    const current = await findOrder(req.params.id, conn);
    if (!current) fail(404, 'Pesanan tidak ditemukan');
    await query('UPDATE orders SET status = ? WHERE id_order = ?', [STATUS_TO_DB[status], current.id], conn);
    await syncSale(conn, current.id, req.admin.id);
    return findOrder(current.id, conn);
  });
  ok(res, order, status === 'selesai' ? 'Pesanan selesai dan dicatat sebagai penjualan' : 'Status pesanan diperbarui');
};

// DELETE /api/orders/:id  (catatan penjualan dari pesanan yang sudah selesai tetap disimpan)
exports.remove = async (req, res) => {
  const current = await findOrder(req.params.id);
  if (!current) fail(404, 'Pesanan tidak ditemukan');
  await query('DELETE FROM orders WHERE id_order = ?', [current.id]); // order_items ikut terhapus (CASCADE)
  ok(res, null, current.saleId ? 'Pesanan dihapus. Catatan penjualannya tetap tersimpan.' : 'Pesanan dihapus');
};
