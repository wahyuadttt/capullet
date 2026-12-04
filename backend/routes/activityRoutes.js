const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const activity = require('../controllers/activityController');

router.get('/', optionalAuth, asyncHandler(activity.list));
router.get('/:id', optionalAuth, asyncHandler(activity.detail));
router.post('/', requireAuth, uploadImage('kegiatan'), asyncHandler(activity.create));
router.put('/:id', requireAuth, uploadImage('kegiatan'), asyncHandler(activity.update));
router.delete('/:id', requireAuth, asyncHandler(activity.remove));

module.exports = router;
