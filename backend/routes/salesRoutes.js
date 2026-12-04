const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const sales = require('../controllers/salesController');

// Kelola Penjualan – admin
router.use(requireAuth);
router.get('/', asyncHandler(sales.list));
router.post('/', asyncHandler(sales.create));
router.put('/:id', asyncHandler(sales.update));
router.delete('/:id', asyncHandler(sales.remove));

module.exports = router;
