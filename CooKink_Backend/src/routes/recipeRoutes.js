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
const {
  listRecipeComments,
  createRecipeComment,
} = require('../controllers/commentController');

router.get('/', optionalAuth, listRecipes);
router.get('/:id/comments', optionalAuth, listRecipeComments);
router.post('/:id/comments', requireAuth, createRecipeComment);
router.get('/:id', optionalAuth, getRecipe);
router.post('/', requireAuth, createRecipe);
router.put('/:id', requireAuth, updateRecipe);
router.delete('/:id', requireAuth, deleteRecipe);

module.exports = router;
