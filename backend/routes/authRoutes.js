const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const auth = require('../controllers/authController');

router.post('/login', asyncHandler(auth.login));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.put('/password', requireAuth, asyncHandler(auth.changePassword));
router.post('/logout', asyncHandler(auth.logout));

module.exports = router;
