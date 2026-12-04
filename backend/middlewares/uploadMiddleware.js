/**
 * Upload gambar dengan Multer. File disimpan di backend/uploads/images/
 * (di database ditulis "images/<nama-file>", sama seperti data awal capullet.sql)
 * dan dapat diakses publik lewat URL /uploads/images/<nama-file>.
 * Nama field form: "image".
 */
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { HttpError, UPLOAD_ROOT, IMAGE_DIR } = require('../config/helpers');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

/** @param {string} prefix awalan nama file, mis. 'produk' → images/produk-1712345678-123.jpg */
function uploadImage(prefix = 'img') {
  const dir = path.join(UPLOAD_ROOT, IMAGE_DIR);
  fs.mkdirSync(dir, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      filename: (req, file, cb) => cb(null, `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e6)}${EXT[file.mimetype] || '.jpg'}`),
    }),
    limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 2) * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (ALLOWED.includes(file.mimetype)) return cb(null, true);
      return cb(new HttpError(422, 'Format gambar harus JPG, PNG, WEBP, atau GIF', { image: 'Format gambar tidak didukung' }));
    },
  }).single('image');

  return (req, res, next) =>
    upload(req, res, (err) => {
      if (!err) return next();
      if (err instanceof HttpError) return next(err);
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new HttpError(422, `Ukuran gambar maksimal ${Number(process.env.UPLOAD_MAX_MB) || 2} MB`, { image: 'Ukuran gambar terlalu besar' }));
      }
      return next(new HttpError(422, 'Upload gambar gagal', { image: err.message }));
    });
}

module.exports = { uploadImage };
