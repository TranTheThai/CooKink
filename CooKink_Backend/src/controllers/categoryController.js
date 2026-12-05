const Category = require('../models/Category');

// Public: List active categories
const listActiveCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true, deletedAt: null })
      .select('-__v')
      .sort({ createdAt: -1 });
    res.status(200).json(categories);
  } catch (error) {
    console.error('[categories:listActiveCategories] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Admin: List all categories (including inactive/deleted)
const listAdminCategories = async (req, res) => {
  try {
    const categories = await Category.find({})
      .select('-__v')
      .sort({ createdAt: -1 });
    res.status(200).json(categories);
  } catch (error) {
    console.error('[categories:listAdminCategories] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Admin: Create category
const createCategory = async (req, res) => {
  try {
    const { name, slug, description, imageUrl, isActive } = req.body;

    if (!name || !slug) {
      return res.status(400).json({ message: 'Name and slug are required' });
    }

    const existingCategory = await Category.findOne({ slug });
    if (existingCategory) {
      return res.status(400).json({ message: 'Category slug already exists' });
    }

    const category = new Category({
      name,
      slug,
      description: description || '',
      imageUrl: imageUrl || '',
      isActive: typeof isActive === 'boolean' ? isActive : true,
    });

    await category.save();
    res.status(201).json(category);
  } catch (error) {
    console.error('[categories:createCategory] error', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Category slug already exists' });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Admin: Update category
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, description, imageUrl, isActive } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (slug && slug !== category.slug) {
      const existingCategory = await Category.findOne({ slug, _id: { $ne: id } });
      if (existingCategory) {
        return res.status(400).json({ message: 'Category slug already exists' });
      }
      category.slug = slug;
    }

    if (name) category.name = name;
    if (description !== undefined) category.description = description;
    if (imageUrl !== undefined) category.imageUrl = imageUrl;
    if (typeof isActive === 'boolean') {
      category.isActive = isActive;
      if (!isActive && !category.deletedAt) {
        category.deletedAt = new Date(); // Though soft delete has its own route, we can support toggling active state
      } else if (isActive) {
        category.deletedAt = null;
      }
    }

    await category.save();
    res.status(200).json(category);
  } catch (error) {
    console.error('[categories:updateCategory] error', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Category slug already exists' });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Admin: Soft delete category
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    category.isActive = false;
    category.deletedAt = new Date();
    await category.save();

    res.status(200).json({ message: 'Category soft deleted', categoryId: id });
  } catch (error) {
    console.error('[categories:deleteCategory] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  listActiveCategories,
  listAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
