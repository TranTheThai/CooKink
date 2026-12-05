const express = require('express');
const {
  listActiveCategories,
  listAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

const router = express.Router();

// Public route to list active categories
router.get('/categories', listActiveCategories);

// Admin routes for category management
router.get('/admin/categories', protect, adminOnly, listAdminCategories);
router.post('/admin/categories', protect, adminOnly, createCategory);
router.patch('/admin/categories/:id', protect, adminOnly, updateCategory);
router.delete('/admin/categories/:id', protect, adminOnly, deleteCategory);

module.exports = router;
