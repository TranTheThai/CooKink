const Recipe = require('../models/Recipe');

const listRecipes = async (req, res) => {
  const { owner, author, status } = req.query;
  const filter = {};
  const ownerParam = owner || author;

  if (ownerParam === 'me') {
    if (!req.user) return res.status(401).json({ message: 'Missing token' });
    filter.authorId = req.user.id;
    if (status === 'public') {
      filter.isPublic = true;
    } else if (status === 'private') {
      filter.isPublic = false;
    }
  } else {
    filter.isPublic = true;
  }

  const items = await Recipe.find(filter).sort({ createdAt: -1 });
  res.status(200).json(items);
};

const getRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (
    !recipe.isPublic &&
    (!req.user || String(recipe.authorId) != String(req.user.id))
  ) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  res.status(200).json(recipe);
};

const createRecipe = async (req, res) => {
  const payload = { ...req.body, authorId: req.user.id };
  if (typeof payload.isPublic !== 'boolean') payload.isPublic = false;
  payload.publishedAt = payload.isPublic ? new Date() : null;
  const recipe = await Recipe.create(payload);
  res.status(201).json(recipe);
};

const updateRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (String(recipe.authorId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const allowedFields = [
    'title',
    'description',
    'ingredients',
    'steps',
    'coverImageUrl',
    'images',
    'servings',
    'prepTimeMin',
    'cookTimeMin',
    'tags',
    'isPublic',
  ];

  allowedFields.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      recipe[field] = req.body[field];
    }
  });

  if (Object.prototype.hasOwnProperty.call(req.body, 'isPublic')) {
    if (recipe.isPublic) {
      recipe.publishedAt = recipe.publishedAt || new Date();
    } else {
      recipe.publishedAt = null;
    }
  }
  await recipe.save();
  res.status(200).json(recipe);
};

const deleteRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (String(recipe.authorId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  await recipe.deleteOne();
  res.status(204).send();
};

module.exports = { listRecipes, getRecipe, createRecipe, updateRecipe, deleteRecipe };
