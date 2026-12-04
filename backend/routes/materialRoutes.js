const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const material = require('../controllers/materialController');

// Master bahan baku – admin
router.use(requireAuth);
router.get('/', asyncHandler(material.list));
router.post('/', asyncHandler(material.create));
router.put('/:id', asyncHandler(material.update));
router.delete('/:id', asyncHandler(material.remove));

module.exports = router;
