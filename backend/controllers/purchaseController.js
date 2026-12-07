/**
 * Use case: Kelola Belanja (tabel belanja & detail_belanja, mengikuti buku kas UMKM).
 * Setiap baris belanja berisi nama barang + subtotal. Jumlah & satuan boleh kosong.
 * id_produk diisi bila barang jelas untuk satu produk (NULL = belanja umum).
 */
const { query, withTransaction } = require('../config/db');
const { ok, fail, assertValid, trim, toNumber, isDateKey, todayKey, toIso } = require('../config/helpers');

const mapPurchase = (b, items = []) => ({
  id: b.id_belanja,
  date: String(b.tanggal_belanja).slice(0, 10),
  total: Number(b.total),
  note: b.catatan || '',
  adminName: b.admin_username || null,
  items: items.map((d) => ({
    id: d.id_detail_belanja,
    name: d.nama_barang,
    qty: d.jumlah === null || d.jumlah === undefined ? null : Number(d.jumlah),
    unit: d.satuan || '',
    productId: d.id_produk || null,
    productName: d.nama_produk || null,
    subtotal: Number(d.subtotal),
  })),
  createdAt: toIso(b.created_at),
});

async function loadPurchases(whereSql = '', params = [], conn = undefined) {
  const rows = await query(
    `SELECT be.*, a.username AS admin_username FROM belanja be LEFT JOIN admin a ON a.id_admin = be.id_admin
     ${whereSql} ORDER BY be.tanggal_belanja DESC, be.id_belanja DESC`,
    params,
    conn,
  );
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id_belanja);
  const items = await query(
    `SELECT d.*, p.nama_produk FROM detail_belanja d LEFT JOIN produk p ON p.id_produk = d.id_produk
     WHERE d.id_belanja IN (${ids.map(() => '?').join(',')}) ORDER BY d.id_detail_belanja`,
    ids,
    conn,
  );
  return rows.map((r) => mapPurchase(r, items.filter((d) => d.id_belanja === r.id_belanja)));
}
exports.loadPurchases = loadPurchases;
const findPurchase = async (id, conn) => (await loadPurchases('WHERE be.id_belanja = ?', [id], conn))[0];

const readBody = async (b = {}) => {
  const errors = {};
  if (!isDateKey(b.date)) errors.date = 'Tanggal belanja wajib diisi';
  else if (b.date > todayKey()) errors.date = 'Tanggal tidak boleh melebihi hari ini';
  if (trim(b.note).length > 500) errors.note = 'Catatan maksimal 500 karakter';
  const items = Array.isArray(b.items) ? b.items : [];
  if (!items.length) errors.items = 'Tambahkan minimal 1 barang';
  const productIds = [...new Set(items.map((it) => Number(it.productId)).filter(Boolean))];
  const products = productIds.length
    ? await query(`SELECT id_produk FROM produk WHERE id_produk IN (${productIds.map(() => '?').join(',')})`, productIds)
    : [];
  const lines = items.map((it) => {
    const name = trim(it.name);
    const hasQty = !(it.qty === '' || it.qty === null || it.qty === undefined);
    const qty = hasQty ? toNumber(it.qty) : null;
    const unit = trim(it.unit);
    const subtotal = toNumber(it.subtotal);
    const productId = Number(it.productId) || null;
    if (!name) errors.items = 'Isi nama barang di setiap baris';
    else if (name.length > 150) errors.items = 'Nama barang maksimal 150 karakter';
    else if (hasQty && !(qty > 0)) errors.items = 'Jumlah harus lebih dari 0, atau kosongkan saja';
    else if (unit.length > 20) errors.items = 'Satuan maksimal 20 karakter';
    else if (!(subtotal >= 0)) errors.items = 'Isi harga di setiap baris';
    else if (productId && !products.some((p) => p.id_produk === productId)) errors.items = 'Produk yang dipilih tidak ditemukan';
    return {
      name,
      qty: qty === null ? null : Math.round(qty * 100) / 100,
      unit: unit || null,
      productId,
      subtotal: Math.round(subtotal),
    };
  });
  assertValid(errors, 'Data belanja belum lengkap');
  return { date: b.date, note: trim(b.note), items: lines, total: lines.reduce((s, l) => s + l.subtotal, 0) };
};

async function insertDetails(conn, purchaseId, items) {
  for (const it of items) {
    await query(
      'INSERT INTO detail_belanja (id_belanja, id_produk, nama_barang, jumlah, satuan, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
      [purchaseId, it.productId, it.name, it.qty, it.unit, it.subtotal],
      conn,
    );
  }
}

// GET /api/purchases?search=&start=&end=&productId=
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (isDateKey(q.start)) {
    where.push('be.tanggal_belanja >= ?');
    params.push(q.start);
  }
  if (isDateKey(q.end)) {
    where.push('be.tanggal_belanja <= ?');
    params.push(q.end);
  }
  if (Number(q.productId)) {
    where.push('EXISTS (SELECT 1 FROM detail_belanja d WHERE d.id_belanja = be.id_belanja AND d.id_produk = ?)');
    params.push(Number(q.productId));
  }
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push(`(LOWER(COALESCE(be.catatan, '')) LIKE ? OR EXISTS (SELECT 1 FROM detail_belanja d
      WHERE d.id_belanja = be.id_belanja AND LOWER(d.nama_barang) LIKE ?))`);
    params.push(`%${search}%`, `%${search}%`);
  }
  ok(res, await loadPurchases(where.length ? `WHERE ${where.join(' AND ')}` : '', params));
};

// GET /api/purchases/items – nama barang yang pernah dibeli (saran isian formulir)
exports.itemNames = async (req, res) => {
  const rows = await query(
    `SELECT nama_barang, MAX(satuan) AS satuan, COUNT(*) AS kali
     FROM detail_belanja GROUP BY nama_barang ORDER BY kali DESC, nama_barang`,
  );
  ok(res, rows.map((r) => ({ name: r.nama_barang, unit: r.satuan || '', count: Number(r.kali) })));
};

// POST /api/purchases  { date, note, items: [{ name, qty?, unit?, productId?, subtotal }] }
exports.create = async (req, res) => {
  const d = await readBody(req.body);
  const purchase = await withTransaction(async (conn) => {
    const result = await query('INSERT INTO belanja (tanggal_belanja, total, catatan, id_admin) VALUES (?, ?, ?, ?)', [d.date, d.total, d.note || null, req.admin.id], conn);
    await insertDetails(conn, result.insertId, d.items);
    return findPurchase(result.insertId, conn);
  });
  ok(res, purchase, 'Belanja dicatat', 201);
};

// PUT /api/purchases/:id
exports.update = async (req, res) => {
  const d = await readBody(req.body);
  const purchase = await withTransaction(async (conn) => {
    const current = await findPurchase(req.params.id, conn);
    if (!current) fail(404, 'Data belanja tidak ditemukan');
    await query('UPDATE belanja SET tanggal_belanja = ?, total = ?, catatan = ? WHERE id_belanja = ?', [d.date, d.total, d.note || null, current.id], conn);
    await query('DELETE FROM detail_belanja WHERE id_belanja = ?', [current.id], conn);
    await insertDetails(conn, current.id, d.items);
    return findPurchase(current.id, conn);
  });
  ok(res, purchase, 'Belanja diperbarui');
};

// DELETE /api/purchases/:id  (detail ikut terhapus – CASCADE)
exports.remove = async (req, res) => {
  const result = await query('DELETE FROM belanja WHERE id_belanja = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'Data belanja tidak ditemukan');
  ok(res, null, 'Belanja dihapus');
};
