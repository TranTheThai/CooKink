const Recipe = require('../models/Recipe');

const listRecipes = async (_req, res) => {
  const items = await Recipe.find({ isPublic: true }).sort({ createdAt: -1 });
  res.status(200).json(items);
};

const getRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (!recipe.isPublic && (!req.user || String(recipe.owner) != String(req.user.id))) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  res.status(200).json(recipe);
};

const createRecipe = async (req, res) => {
  const payload = { ...req.body, owner: req.user.id, isPublic: false };
  const recipe = await Recipe.create(payload);
  res.status(201).json(recipe);
};

const updateRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (String(recipe.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  Object.assign(recipe, req.body);
  await recipe.save();
  res.status(200).json(recipe);
};

const deleteRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (String(recipe.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  await recipe.deleteOne();
  res.status(204).send();
};

module.exports = { listRecipes, getRecipe, createRecipe, updateRecipe, deleteRecipe };
