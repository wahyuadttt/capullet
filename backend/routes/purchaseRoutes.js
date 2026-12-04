const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const purchase = require('../controllers/purchaseController');

router.use(requireAuth);
router.get('/', asyncHandler(purchase.list));
router.post('/', asyncHandler(purchase.create));
router.put('/:id', asyncHandler(purchase.update));
router.delete('/:id', asyncHandler(purchase.remove));

module.exports = router;
