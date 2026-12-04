/** Use case: Kelola Belanja Bahan Baku (tabel belanja & detail_belanja, per bahan baku) */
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
    materialId: d.id_bahan,
    materialName: d.nama_bahan,
    unit: d.satuan,
    qty: Number(d.jumlah),
    unitPrice: Number(d.harga_satuan),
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
    `SELECT d.*, bb.nama_bahan, bb.satuan FROM detail_belanja d JOIN bahan_baku bb ON bb.id_bahan = d.id_bahan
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
  if (trim(b.note).length > 1000) errors.note = 'Catatan terlalu panjang';
  const items = Array.isArray(b.items) ? b.items : [];
  if (!items.length) errors.items = 'Tambahkan minimal 1 bahan';
  const ids = [...new Set(items.map((it) => Number(it.materialId)).filter(Boolean))];
  const materials = ids.length ? await query(`SELECT id_bahan FROM bahan_baku WHERE id_bahan IN (${ids.map(() => '?').join(',')})`, ids) : [];
  const lines = items.map((it) => {
    const qty = toNumber(it.qty);
    const unitPrice = toNumber(it.unitPrice);
    if (!materials.some((m) => m.id_bahan === Number(it.materialId))) errors.items = 'Pilih bahan baku untuk setiap baris';
    else if (!(qty > 0)) errors.items = 'Jumlah bahan harus lebih dari 0';
    else if (!(unitPrice >= 0)) errors.items = 'Harga satuan tidak valid';
    return { materialId: Number(it.materialId), qty: Math.round(qty * 100) / 100, unitPrice, subtotal: Math.round(qty * unitPrice) };
  });
  assertValid(errors, 'Data belanja belum valid');
  return { date: b.date, note: trim(b.note), items: lines, total: lines.reduce((s, l) => s + l.subtotal, 0) };
};

async function insertDetails(conn, purchaseId, items) {
  for (const it of items) {
    await query('INSERT INTO detail_belanja (id_belanja, id_bahan, jumlah, harga_satuan, subtotal) VALUES (?, ?, ?, ?, ?)', [purchaseId, it.materialId, it.qty, it.unitPrice, it.subtotal], conn);
  }
}

// GET /api/purchases?search=&start=&end=&materialId=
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
  if (Number(q.materialId)) {
    where.push('EXISTS (SELECT 1 FROM detail_belanja d WHERE d.id_belanja = be.id_belanja AND d.id_bahan = ?)');
    params.push(Number(q.materialId));
  }
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push(`(LOWER(COALESCE(be.catatan, '')) LIKE ? OR EXISTS (SELECT 1 FROM detail_belanja d JOIN bahan_baku bb ON bb.id_bahan = d.id_bahan
      WHERE d.id_belanja = be.id_belanja AND LOWER(bb.nama_bahan) LIKE ?))`);
    params.push(`%${search}%`, `%${search}%`);
  }
  ok(res, await loadPurchases(where.length ? `WHERE ${where.join(' AND ')}` : '', params));
};

// POST /api/purchases  { date, note, items: [{ materialId, qty, unitPrice }] }
exports.create = async (req, res) => {
  const d = await readBody(req.body);
  const purchase = await withTransaction(async (conn) => {
    const result = await query('INSERT INTO belanja (tanggal_belanja, total, catatan, id_admin) VALUES (?, ?, ?, ?)', [d.date, d.total, d.note || null, req.admin.id], conn);
    await insertDetails(conn, result.insertId, d.items);
    return findPurchase(result.insertId, conn);
  });
  ok(res, purchase, 'Belanja bahan baku dicatat', 201);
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
  ok(res, purchase, 'Data belanja diperbarui');
};

// DELETE /api/purchases/:id  (detail ikut terhapus – CASCADE)
exports.remove = async (req, res) => {
  const result = await query('DELETE FROM belanja WHERE id_belanja = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'Data belanja tidak ditemukan');
  ok(res, null, 'Data belanja dihapus');
};
