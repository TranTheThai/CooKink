const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middlewares/authMiddleware');
const {
  pinRecipe,
  getOverview,
  getTodayPlan,
  scheduleItem,
  unpinItem,
  reorderPlan,
  removeItem,
  getRecipeStatus
} = require('../controllers/mealPlan.controller');

// All meal plan endpoints require authentication
router.post('/pin', requireAuth, pinRecipe);
router.get('/overview', requireAuth, getOverview);
router.get('/today', requireAuth, getTodayPlan);
router.patch('/items/:itemId/schedule', requireAuth, scheduleItem);
router.patch('/items/:itemId/unpin', requireAuth, unpinItem);
router.patch('/:planId/reorder', requireAuth, reorderPlan);
router.delete('/items/:itemId', requireAuth, removeItem);
router.get('/recipes/:recipeId/status', requireAuth, getRecipeStatus);

module.exports = router;
