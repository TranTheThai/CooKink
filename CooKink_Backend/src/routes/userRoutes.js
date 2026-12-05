const express = require('express');
const router = express.Router();
const { optionalAuth, requireAuth } = require('../middlewares/authMiddleware');
const {
  listUsers,
  getUserProfileById,
  getUserProfileByUsername,
  saveSearchHistory,
} = require('../controllers/userController');
const {
  getUserPublicCollectionsHandler,
} = require('../controllers/collectionController');

router.get('/', listUsers);
router.post('/search-history', requireAuth, saveSearchHistory);
router.get('/username/:username', optionalAuth, getUserProfileByUsername);
router.get('/:userId', optionalAuth, getUserProfileById);
router.get('/:userId/collections', optionalAuth, getUserPublicCollectionsHandler);

module.exports = router;
