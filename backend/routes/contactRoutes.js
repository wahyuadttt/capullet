const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const contact = require('../controllers/contactController');

router.post('/', asyncHandler(contact.create)); // formulir Kontak (publik)
router.get('/', requireAuth, asyncHandler(contact.list));
router.patch('/:id', requireAuth, asyncHandler(contact.updateStatus));
router.delete('/:id', requireAuth, asyncHandler(contact.remove));

module.exports = router;
