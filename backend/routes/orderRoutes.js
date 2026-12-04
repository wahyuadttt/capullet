const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const order = require('../controllers/orderController');

// Pelanggan membuat pesanan (checkout → WhatsApp)
router.post('/', asyncHandler(order.create));

// Pesanan website – admin (status "selesai" otomatis dicatat sebagai penjualan)
router.get('/', requireAuth, asyncHandler(order.list));
router.put('/:id', requireAuth, asyncHandler(order.update));
router.patch('/:id/status', requireAuth, asyncHandler(order.updateStatus));
router.delete('/:id', requireAuth, asyncHandler(order.remove));

module.exports = router;
