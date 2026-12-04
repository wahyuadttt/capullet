const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const product = require('../controllers/productController');
const review = require('../controllers/reviewController');

// Lihat produk (+ filter, search, sort) – publik; admin dapat melihat produk nonaktif
router.get('/', optionalAuth, asyncHandler(product.list));
router.get('/:id', optionalAuth, asyncHandler(product.detail));

// Manajemen produk – admin
router.post('/', requireAuth, uploadImage('produk'), asyncHandler(product.create));
router.put('/:id', requireAuth, uploadImage('produk'), asyncHandler(product.update));
router.delete('/:id', requireAuth, asyncHandler(product.remove));

// Ulasan per produk – publik
router.get('/:id/reviews', asyncHandler(review.listByProduct));
router.post('/:id/reviews', asyncHandler(review.create));

module.exports = router;
