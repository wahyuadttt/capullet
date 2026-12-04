const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const category = require('../controllers/categoryController');

router.get('/', optionalAuth, asyncHandler(category.list)); // publik: kategori aktif; admin: semua
router.post('/', requireAuth, uploadImage('kategori'), asyncHandler(category.create));
router.put('/:id', requireAuth, uploadImage('kategori'), asyncHandler(category.update));
router.delete('/:id', requireAuth, asyncHandler(category.remove));

module.exports = router;
