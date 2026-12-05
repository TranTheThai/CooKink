const express = require('express');
const router = express.Router();
const { optionalAuth, requireAuth } = require('../middlewares/authMiddleware');
const {
  listPostsHandler,
  getPostHandler,
  createPostHandler,
  updatePostHandler,
  deletePostHandler,
} = require('../controllers/postController');
const { getPostComments, createComment, updateComment, deleteComment, toggleLike } = require('../controllers/commentController');
const { togglePostLikeHandler } = require('../controllers/postLikeController');
const { trackPostViewHandler } = require('../controllers/viewController');

router.get('/', optionalAuth, listPostsHandler);
router.get('/:id', optionalAuth, getPostHandler);
router.post('/:id/view', optionalAuth, trackPostViewHandler);
router.post('/', requireAuth, createPostHandler);
router.patch('/:id', requireAuth, updatePostHandler);
router.put('/:id', requireAuth, updatePostHandler);
router.delete('/:id', requireAuth, deletePostHandler);
router.get('/:id/comments', optionalAuth, getPostComments);
router.post('/:id/comments', requireAuth, createComment);
router.patch('/:id/comments/:commentId', requireAuth, updateComment);
router.delete('/:id/comments/:commentId', requireAuth, deleteComment);
router.post('/:id/comments/:commentId/like', requireAuth, toggleLike);
router.post('/:id/like', requireAuth, togglePostLikeHandler);

module.exports = router;
