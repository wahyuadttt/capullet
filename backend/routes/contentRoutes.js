const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const content = require('../controllers/contentController');

// publik: pengaturan toko + FAQ + Tentang Kami
router.get('/', asyncHandler(content.get));

// admin
router.put('/', requireAuth, asyncHandler(content.update));

router.get('/faq', requireAuth, asyncHandler(content.listFaq));
router.post('/faq', requireAuth, asyncHandler(content.createFaq));
router.put('/faq/:id', requireAuth, asyncHandler(content.updateFaq));
router.delete('/faq/:id', requireAuth, asyncHandler(content.removeFaq));

router.get('/about', requireAuth, asyncHandler(content.listAbout));
router.post('/about', requireAuth, uploadImage('tentang'), asyncHandler(content.createAbout));
router.put('/about/:id', requireAuth, uploadImage('tentang'), asyncHandler(content.updateAbout));
router.delete('/about/:id', requireAuth, asyncHandler(content.removeAbout));

module.exports = router;
