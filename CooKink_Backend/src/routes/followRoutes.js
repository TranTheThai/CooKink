const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const {
  followUser,
  unfollowUser,
  getRelationshipStatus,
  getFollowers,
  getFollowing,
} = require('../controllers/followController');

router.post('/:userId', requireAuth, followUser);
router.delete('/:userId', requireAuth, unfollowUser);
router.get('/:userId/status', requireAuth, getRelationshipStatus);
router.get('/:userId/followers', optionalAuth, getFollowers);
router.get('/:userId/following', optionalAuth, getFollowing);

module.exports = router;
