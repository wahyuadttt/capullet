/**
 * RESTful API Capullet – Node.js + Express + MySQL
 * Semua endpoint berada di bawah /api, gambar upload di /uploads.
 * Format respons: { success, message, data } | error: { success: false, message, errors }
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { testConnection } = require('./config/db');
const { ensureDefaultAdmin } = require('./controllers/authController');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET belum diisi di .env – memakai nilai sementara (JANGAN dipakai di produksi).');
  process.env.JWT_SECRET = 'capullet-dev-secret';
}

// ---------- middleware global ----------
const origins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// ---------- routes ----------
app.get('/api', (req, res) => res.json({ success: true, message: 'Capullet API berjalan', data: { version: '1.0.0' } }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/sales', require('./routes/salesRoutes'));
app.use('/api/purchases', require('./routes/purchaseRoutes'));
app.use('/api/materials', require('./routes/materialRoutes'));
app.use('/api/contacts', require('./routes/contactRoutes'));
app.use('/api/activities', require('./routes/activityRoutes'));
app.use('/api/content', require('./routes/contentRoutes'));
app.use('/api', require('./routes/reportRoutes')); // /api/dashboard, /api/reports/*

// 404 endpoint API
app.use('/api', (req, res) => res.status(404).json({ success: false, message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` }));

// ---------- error handler ----------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, message: 'Format JSON tidak valid' });
  const status = err.status || 500;
  if (status >= 500) console.error('[error]', err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? 'Terjadi kesalahan pada server' : err.message,
    ...(err.errors && { errors: err.errors }),
  });
});

// ---------- start ----------
(async () => {
  try {
    await testConnection();
    if (await ensureDefaultAdmin()) {
      console.log(`👤 Admin default dibuat: ${process.env.ADMIN_USERNAME || 'admin'} / ${process.env.ADMIN_PASSWORD || 'admin123'} (segera ganti kata sandinya)`);
    }
    app.listen(PORT, () => console.log(`✅ Capullet API berjalan di http://localhost:${PORT}/api`));
  } catch (err) {
    console.error('❌ Gagal terhubung ke MySQL. Periksa DB_* di file .env dan pastikan capullet.sql + migrasi_website.sql sudah di-import.');
    console.error(err.message);
    process.exit(1);
  }
})();

module.exports = app;
