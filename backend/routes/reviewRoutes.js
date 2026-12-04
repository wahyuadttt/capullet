const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const review = require('../controllers/reviewController');

// publik
router.get('/latest', asyncHandler(review.latest)); // "Kata Mereka" di beranda
router.post('/', asyncHandler(review.create)); // testimoni umum (produk opsional)

// ulasan & sentimen – admin
router.get('/', requireAuth, asyncHandler(review.list));
router.post('/analyze', requireAuth, asyncHandler(review.analyze));
router.patch('/:id', requireAuth, asyncHandler(review.setActive));
router.delete('/:id', requireAuth, asyncHandler(review.remove));

module.exports = router;
