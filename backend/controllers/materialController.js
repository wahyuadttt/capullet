/** Master bahan baku (tabel bahan_baku) – dipakai oleh Belanja Bahan Baku & komposisi produk */
const { query } = require('../config/db');
const { ok, fail, assertValid, trim, toBool, toIso } = require('../config/helpers');

const SELECT = `
  SELECT b.*, h.harga_rata_rata, v.total_dibeli, v.total_belanja,
    (SELECT COUNT(*) FROM komposisi_produk kp WHERE kp.id_bahan = b.id_bahan) AS dipakai_produk,
    (SELECT COUNT(*) FROM detail_belanja db WHERE db.id_bahan = b.id_bahan) AS jumlah_transaksi
  FROM bahan_baku b
  LEFT JOIN v_harga_rata_bahan h ON h.id_bahan = b.id_bahan
  LEFT JOIN v_belanja_per_bahan v ON v.id_bahan = b.id_bahan`;

const mapMaterial = (r) => ({
  id: r.id_bahan,
  name: r.nama_bahan,
  unit: r.satuan,
  isActive: Boolean(Number(r.is_aktif)),
  avgPrice: r.harga_rata_rata === null || r.harga_rata_rata === undefined ? null : Math.round(Number(r.harga_rata_rata)),
  totalQty: Number(r.total_dibeli || 0),
  totalSpending: Number(r.total_belanja || 0),
  usedByProducts: Number(r.dipakai_produk || 0),
  purchaseCount: Number(r.jumlah_transaksi || 0),
  createdAt: toIso(r.created_at),
});

const find = async (id) => (await query(`${SELECT} WHERE b.id_bahan = ?`, [id]))[0];

const readBody = async (b = {}, exceptId = 0) => {
  const errors = {};
  const data = { name: trim(b.name), unit: trim(b.unit).toLowerCase(), isActive: toBool(b.isActive, true) };
  if (!data.name) errors.name = 'Nama bahan wajib diisi';
  else if (data.name.length > 150) errors.name = 'Maksimal 150 karakter';
  if (!data.unit) errors.unit = 'Satuan wajib diisi';
  else if (data.unit.length > 20) errors.unit = 'Maksimal 20 karakter';
  if (data.name) {
    const dup = await query('SELECT id_bahan FROM bahan_baku WHERE LOWER(nama_bahan) = ? AND id_bahan <> ?', [data.name.toLowerCase(), exceptId]);
    if (dup.length) errors.name = 'Bahan dengan nama ini sudah ada';
  }
  assertValid(errors, 'Data bahan baku belum valid');
  return data;
};

// GET /api/materials?search=&status=active|inactive
exports.list = async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.status === 'active') where.push('b.is_aktif = 1');
  if (req.query.status === 'inactive') where.push('b.is_aktif = 0');
  const search = trim(req.query.search).toLowerCase();
  if (search) {
    where.push('LOWER(b.nama_bahan) LIKE ?');
    params.push(`%${search}%`);
  }
  const rows = await query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY b.nama_bahan`, params);
  ok(res, rows.map(mapMaterial));
};

// POST /api/materials
exports.create = async (req, res) => {
  const d = await readBody(req.body);
  const result = await query('INSERT INTO bahan_baku (nama_bahan, satuan, is_aktif) VALUES (?, ?, ?)', [d.name, d.unit, d.isActive ? 1 : 0]);
  ok(res, mapMaterial(await find(result.insertId)), 'Bahan baku ditambahkan', 201);
};

// PUT /api/materials/:id
exports.update = async (req, res) => {
  const current = await find(req.params.id);
  if (!current) fail(404, 'Bahan baku tidak ditemukan');
  const d = await readBody(req.body, current.id_bahan);
  await query('UPDATE bahan_baku SET nama_bahan = ?, satuan = ?, is_aktif = ? WHERE id_bahan = ?', [d.name, d.unit, d.isActive ? 1 : 0, current.id_bahan]);
  ok(res, mapMaterial(await find(current.id_bahan)), 'Bahan baku diperbarui');
};

// DELETE /api/materials/:id  (ditolak bila sudah dipakai – FK RESTRICT)
exports.remove = async (req, res) => {
  const current = await find(req.params.id);
  if (!current) fail(404, 'Bahan baku tidak ditemukan');
  if (Number(current.jumlah_transaksi) || Number(current.dipakai_produk)) {
    fail(409, 'Bahan ini sudah dipakai di catatan belanja atau komposisi produk. Nonaktifkan saja agar tidak muncul di pilihan.');
  }
  await query('DELETE FROM bahan_baku WHERE id_bahan = ?', [current.id_bahan]);
  ok(res, null, 'Bahan baku dihapus');
};
