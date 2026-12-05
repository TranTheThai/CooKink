const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');

const toRecipeIdentifier = (value) => (typeof value === 'string' ? value.trim() : '');

const applyQuery = (query, configureQuery) =>
  typeof configureQuery === 'function' ? configureQuery(query) : query;

const findRecipeByIdentifier = async (identifier, configureQuery) => {
  const normalized = toRecipeIdentifier(identifier);
  if (!normalized) return null;

  const recipeByShortId = await applyQuery(Recipe.findOne({ shortId: normalized }), configureQuery);
  if (recipeByShortId) return recipeByShortId;

  if (!mongoose.isValidObjectId(normalized)) return null;
  return applyQuery(Recipe.findById(normalized), configureQuery);
};

const resolveRecipeObjectIdByIdentifier = async (identifier) => {
  const recipe = await findRecipeByIdentifier(identifier, (query) => query.select('_id').lean());
  return recipe?._id ? String(recipe._id) : '';
};

module.exports = {
  findRecipeByIdentifier,
  resolveRecipeObjectIdByIdentifier,
};
