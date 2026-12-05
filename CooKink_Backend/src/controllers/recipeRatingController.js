const {
  upsertRecipeRating,
  deleteRecipeRating,
  listRecipeRatings,
  toggleRecipeRatingLike,
  createRecipeRatingReply,
  deleteRecipeRatingReply,
  updateRecipeRatingReply,
} = require('../services/recipeRatingService');
const { resolveRecipeObjectIdByIdentifier } = require('../utils/recipeIdentity');

const resolveRecipeIdForRequest = async (recipeIdentifier) => {
  const recipeId = await resolveRecipeObjectIdByIdentifier(recipeIdentifier);
  if (!recipeId) {
    throw new Error('Recipe not found');
  }
  return recipeId;
};

const upsertRecipeRatingHandler = async (req, res) => {
  try {
    const recipeIdentifier = req.body.recipeId || req.params.recipeId || req.params.id;
    const rating = req.body.rating;
    const content = req.body.content;

    if (!recipeIdentifier || rating === undefined) {
      return res.status(400).json({ message: 'Missing parameters' });
    }

    const recipeId = await resolveRecipeIdForRequest(recipeIdentifier);
    const result = await upsertRecipeRating(req.user.id, recipeId, rating, content);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Recipe not public') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Invalid rating' || error.message === 'Missing parameters' || error.message === 'Invalid recipeId') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteRecipeRatingHandler = async (req, res) => {
  try {
    const recipeIdentifier = req.body.recipeId || req.params.recipeId || req.params.id;
    if (!recipeIdentifier) {
      return res.status(400).json({ message: 'Missing recipeId' });
    }

    const recipeId = await resolveRecipeIdForRequest(recipeIdentifier);
    const result = await deleteRecipeRating(req.user.id, recipeId);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters' || error.message === 'Invalid recipeId') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const listRecipeRatingsHandler = async (req, res) => {
  try {
    const recipeIdentifier = req.params.recipeId || req.params.id;
    const recipeId = await resolveRecipeIdForRequest(recipeIdentifier);
    const result = await listRecipeRatings(recipeId, {
      page: req.query.page,
      limit: req.query.limit,
      sort: req.query.sort,
      currentUserId: req.user ? req.user.id : null,
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Invalid recipeId') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const toggleRecipeRatingLikeHandler = async (req, res) => {
  try {
    const recipeId = await resolveRecipeIdForRequest(req.params.id);
    const ratingId = req.params.ratingId;
    const result = await toggleRecipeRatingLike(req.user.id, recipeId, ratingId);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters' || error.message === 'Invalid parameters') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Rating not found') {
      return res.status(404).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const createRecipeRatingReplyHandler = async (req, res) => {
  try {
    const recipeId = await resolveRecipeIdForRequest(req.params.id);
    const ratingId = req.params.ratingId;
    const content = req.body.content;
    const result = await createRecipeRatingReply(req.user.id, recipeId, ratingId, content);
    res.status(201).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters' || error.message === 'Invalid parameters') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Rating not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Not authorized to reply in this thread') {
      return res.status(403).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteRecipeRatingReplyHandler = async (req, res) => {
  try {
    const recipeId = await resolveRecipeIdForRequest(req.params.id);
    const ratingId = req.params.ratingId;
    const replyId = req.params.replyId;
    const result = await deleteRecipeRatingReply(req.user.id, recipeId, ratingId, replyId);
    if (!result.removed) {
      return res.status(404).json({ message: 'Reply not found or not authorized' });
    }
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters' || error.message === 'Invalid parameters') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updateRecipeRatingReplyHandler = async (req, res) => {
  try {
    const recipeId = await resolveRecipeIdForRequest(req.params.id);
    const ratingId = req.params.ratingId;
    const replyId = req.params.replyId;
    const content = req.body.content;
    const result = await updateRecipeRatingReply(req.user.id, recipeId, ratingId, replyId, content);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Recipe not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters' || error.message === 'Invalid parameters') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Reply not found or not authorized') {
      return res.status(404).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  upsertRecipeRatingHandler,
  deleteRecipeRatingHandler,
  listRecipeRatingsHandler,
  toggleRecipeRatingLikeHandler,
  createRecipeRatingReplyHandler,
  deleteRecipeRatingReplyHandler,
  updateRecipeRatingReplyHandler,
};
