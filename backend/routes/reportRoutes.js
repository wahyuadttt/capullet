const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const report = require('../controllers/reportController');

router.use(requireAuth);
router.get('/dashboard', asyncHandler(report.dashboard));
router.get('/reports/sales', asyncHandler(report.sales));
router.get('/reports/purchases', asyncHandler(report.purchases));
router.get('/reports/products', asyncHandler(report.products));

module.exports = router;
