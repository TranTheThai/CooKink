const express = require('express');
const { adminOnly, protect } = require('../middlewares/authMiddleware');
const { 
  getDashboard, 
  listUsers, 
  listPosts, 
  listRecipes,
  handleUserAction,
  handleRecipeAction,
  handlePostAction
} = require('../controllers/adminController');

const router = express.Router();

router.get('/admin/dashboard', protect, adminOnly, getDashboard);
router.get('/admin/users', protect, adminOnly, listUsers);
router.get('/admin/posts', protect, adminOnly, listPosts);
router.get('/admin/recipes', protect, adminOnly, listRecipes);

router.patch('/admin/users/:userId/action', protect, adminOnly, handleUserAction);
router.patch('/admin/recipes/:recipeId/action', protect, adminOnly, handleRecipeAction);
router.patch('/admin/posts/:postId/action', protect, adminOnly, handlePostAction);

module.exports = router;
