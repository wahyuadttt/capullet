/**
 * Koneksi MySQL (pool) menggunakan mysql2/promise.
 * Semua waktu (DATETIME) disimpan dalam UTC; konversi ke WITA dilakukan di helpers.
 */
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'capullet',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // DATE/DATETIME dikembalikan sebagai string apa adanya
  timezone: 'Z',
  charset: 'utf8mb4',
});

// Pastikan sesi MySQL memakai UTC (untuk DEFAULT CURRENT_TIMESTAMP)
pool.pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

/** Jalankan query dan kembalikan baris (SELECT) atau hasil (INSERT/UPDATE/DELETE). */
async function query(sql, params = [], conn = pool) {
  const [rows] = await conn.query(sql, params);
  return rows;
}

/** Jalankan beberapa query dalam satu transaksi. fn menerima koneksi khusus transaksi. */
async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function testConnection() {
  await pool.query('SELECT 1');
}

module.exports = { pool, query, withTransaction, testConnection };
