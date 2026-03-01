const {
  upsertRecipeRating,
  deleteRecipeRating,
} = require('../services/recipeRatingService');

const upsertRecipeRatingHandler = async (req, res) => {
  try {
    const recipeId = req.body.recipeId || req.params.recipeId || req.params.id;
    const rating = req.body.rating;
    const content = req.body.content;

    if (!recipeId || rating === undefined) {
      return res.status(400).json({ message: 'Missing parameters' });
    }

    const result = await upsertRecipeRating(req.user.id, recipeId, rating, content);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Recipe not public') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Invalid rating' || error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteRecipeRatingHandler = async (req, res) => {
  try {
    const recipeId = req.body.recipeId || req.params.recipeId || req.params.id;
    if (!recipeId) {
      return res.status(400).json({ message: 'Missing recipeId' });
    }

    const result = await deleteRecipeRating(req.user.id, recipeId);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { upsertRecipeRatingHandler, deleteRecipeRatingHandler };
