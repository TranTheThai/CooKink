const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const {
  listRecipes,
  getRecipe,
  createRecipe,
  updateRecipe,
  deleteRecipe,
} = require('../controllers/recipeController');
const { trackRecipeViewHandler } = require('../controllers/viewController');
const {
  upsertRecipeRatingHandler,
  deleteRecipeRatingHandler,
  listRecipeRatingsHandler,
  toggleRecipeRatingLikeHandler,
  createRecipeRatingReplyHandler,
  deleteRecipeRatingReplyHandler,
  updateRecipeRatingReplyHandler,
} = require('../controllers/recipeRatingController');

router.get('/', optionalAuth, listRecipes);
router.post('/:id/view', optionalAuth, trackRecipeViewHandler);
router.get('/:id/ratings', optionalAuth, listRecipeRatingsHandler);
router.post('/:id/rating', requireAuth, upsertRecipeRatingHandler);
router.delete('/:id/rating', requireAuth, deleteRecipeRatingHandler);
router.post('/:id/ratings/:ratingId/like', requireAuth, toggleRecipeRatingLikeHandler);
router.post('/:id/ratings/:ratingId/replies', requireAuth, createRecipeRatingReplyHandler);
router.delete('/:id/ratings/:ratingId/replies/:replyId', requireAuth, deleteRecipeRatingReplyHandler);
router.put('/:id/ratings/:ratingId/replies/:replyId', requireAuth, updateRecipeRatingReplyHandler);
router.get('/:id', optionalAuth, getRecipe);
router.post('/', requireAuth, createRecipe);
router.put('/:id', requireAuth, updateRecipe);
router.delete('/:id', requireAuth, deleteRecipe);

module.exports = router;
