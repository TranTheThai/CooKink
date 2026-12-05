const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const RecipeRating = require('../models/RecipeRating');
const RecipeRatingReply = require('../models/RecipeRatingReply');
const User = require('../models/User');
const { withActiveOrLegacyContentStatus, withNotSoftDeleted } = require('../utils/contentStatus');
const {
  toggleLikeWithOptionalSession,
  countLikesByTargetIds,
  getLikedTargetIds,
  deleteLikesByTarget,
} = require('./likeService');
const {
  formatPageResponse,
  normalizePagePagination,
} = require('../utils/pagination');
const { notifyRecipeRated, notifyRatingReplied } = require('./notification.service');

const recalculateRecipeRatingStats = async (recipeId) => {
  const result = await RecipeRating.aggregate([
    {
      $match: {
        recipeId: new mongoose.Types.ObjectId(recipeId),
        parentRatingId: null,
        rating: { $ne: null },
        contentStatus: { $nin: ['deleted', 'hidden'] },
      },
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);

  const averageRating = result.length > 0 ? Number(result[0].averageRating) : 0;
  const ratingCount = result.length > 0 ? Number(result[0].ratingCount) : 0;

  await Recipe.updateOne({ _id: recipeId }, { averageRating, ratingCount });
  return { averageRating, ratingCount };
};

const upsertRecipeRating = async (userId, recipeId, rating, content) => {
  if (!userId || !recipeId) {
    throw new Error('Missing parameters');
  }

  const numericRating = Number(rating);
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new Error('Invalid rating');
  }

  if (!mongoose.isValidObjectId(recipeId)) {
    throw new Error('Invalid recipeId');
  }

  const recipe = await Recipe.findById(recipeId);
  if (!recipe || recipe.isDeleted || recipe.contentStatus === 'deleted') {
    throw new Error('Recipe not found');
  }
  if (!recipe.isPublic) {
    throw new Error('Recipe not public');
  }

  const existing = await RecipeRating.findOne({ userId, recipeId, parentRatingId: null });
  let isNewRating = false;
  let ratingDoc = existing;

  if (existing) {
    existing.rating = numericRating;
    existing.content = content;
    existing.contentStatus = 'active';
    await existing.save();
  } else {
    ratingDoc = await RecipeRating.create({
      userId,
      recipeId,
      rating: numericRating,
      content,
      parentRatingId: null,
      rootRatingId: null,
      replyToUserId: null,
    });
    isNewRating = true;
  }

  const { averageRating, ratingCount } = await recalculateRecipeRatingStats(recipeId);

  try {
    if (isNewRating && ratingDoc) {
      await notifyRecipeRated({
        recipe,
        rating: ratingDoc,
        sender: { _id: userId },
        isNewRating,
      });
    }
  } catch (notifError) {
    console.error('[Notification] Error sending notifyRecipeRated:', notifError);
  }

  return { rating: numericRating, averageRating, ratingCount };
};

const ensureRecipeExists = async (recipeId) => {
  const recipe = await Recipe.findOne(withNotSoftDeleted({ _id: recipeId })).select('_id').lean();
  if (!recipe) throw new Error('Recipe not found');
};

const deleteRecipeRating = async (userId, recipeId) => {
  if (!userId || !recipeId) {
    throw new Error('Missing parameters');
  }

  if (!mongoose.isValidObjectId(recipeId)) {
    throw new Error('Invalid recipeId');
  }

  const recipe = await Recipe.findById(recipeId);
  if (!recipe || recipe.isDeleted || recipe.contentStatus === 'deleted') {
    throw new Error('Recipe not found');
  }

  const existing = await RecipeRating.findOne({ userId, recipeId, parentRatingId: null });
  if (!existing || existing.contentStatus === 'deleted') {
    return { removed: false };
  }

  await RecipeRating.updateOne({ _id: existing._id }, { $set: { contentStatus: 'deleted', content: '' } });
  await deleteLikesByTarget({ targetType: 'rating', targetId: existing._id });

  const { averageRating, ratingCount } = await recalculateRecipeRatingStats(recipeId);

  return { removed: true, averageRating, ratingCount };
};

const listRecipeRatings = async (recipeId, { page = 1, limit = 20, sort = 'popular', currentUserId = null } = {}) => {
  if (!recipeId || !mongoose.isValidObjectId(recipeId)) {
    throw new Error('Invalid recipeId');
  }
  await ensureRecipeExists(recipeId);

  const { page: safePage, limit: safeLimit, skip } = normalizePagePagination({ page, limit });

  const ratingFilter = withActiveOrLegacyContentStatus({ recipeId, parentRatingId: null });

  let sortObj = { likeCount: -1, createdAt: -1 };
  if (sort === 'newest') {
    sortObj = { createdAt: -1, _id: -1 };
  } else if (sort === 'oldest') {
    sortObj = { createdAt: 1, _id: 1 };
  }

  const [total, items] = await Promise.all([
    RecipeRating.countDocuments(ratingFilter),
    RecipeRating.find(ratingFilter)
      .sort(sortObj)
      .skip(skip)
      .limit(safeLimit)
      .populate({ path: 'userId', select: 'uid displayName name username avatarUrl premium' })
      .lean(),
  ]);

  const ratingIds = items.map((item) => item._id);
  const [likesMap, repliesRaw, likedSet] = await Promise.all([
    countLikesByTargetIds({ targetType: 'rating', targetIds: ratingIds }),
    ratingIds.length > 0
      ? RecipeRating.find({ rootRatingId: { $in: ratingIds }, contentStatus: { $ne: 'deleted' } })
          .sort({ createdAt: 1 })
          .populate({ path: 'userId', select: 'uid displayName name username avatarUrl premium' })
          .populate({ path: 'replyToUserId', select: 'uid displayName name username avatarUrl' })
          .lean()
      : [],
    currentUserId && ratingIds.length > 0
      ? getLikedTargetIds({
          targetType: 'rating',
          targetIds: ratingIds,
          userId: currentUserId,
        })
      : Promise.resolve(new Set()),
  ]);

  const repliesByRating = new Map();
  repliesRaw.forEach((reply) => {
    const key = String(reply.rootRatingId || reply.ratingId);
    const list = repliesByRating.get(key) || [];
    list.push(reply);
    repliesByRating.set(key, list);
  });

  return formatPageResponse({
    items: items.map((item) => ({
      ...item,
      likeCount: likesMap.get(String(item._id)) || 0,
      liked: likedSet.has(String(item._id)),
      replies: repliesByRating.get(String(item._id)) || [],
    })),
    page: safePage,
    limit: safeLimit,
    total,
  });
};

const toggleRecipeRatingLike = async (userId, recipeId, ratingId) => {
  if (!userId || !recipeId || !ratingId) throw new Error('Missing parameters');
  if (!mongoose.isValidObjectId(recipeId) || !mongoose.isValidObjectId(ratingId)) {
    throw new Error('Invalid parameters');
  }
  await ensureRecipeExists(recipeId);

  const rating = await RecipeRating.findOne({ _id: ratingId, recipeId }).select('_id').lean();
  if (!rating) throw new Error('Rating not found');

  const result = await toggleLikeWithOptionalSession({
    targetType: 'rating',
    targetId: ratingId,
    userId,
  });

  if (result.changed) {
    if (result.liked) {
      await RecipeRating.updateOne({ _id: ratingId }, { $inc: { likeCount: 1 } });
    } else {
      await RecipeRating.updateOne({ _id: ratingId, likeCount: { $gt: 0 } }, { $inc: { likeCount: -1 } });
    }
  }

  return {
    liked: result.liked,
    likeCount: result.likeCount,
  };
};

const createRecipeRatingReply = async (userId, recipeId, ratingId, content) => {
  const normalized = String(content || '').trim();
  if (!userId || !recipeId || !ratingId || !normalized) throw new Error('Missing parameters');
  if (!mongoose.isValidObjectId(recipeId) || !mongoose.isValidObjectId(ratingId)) {
    throw new Error('Invalid parameters');
  }
  await ensureRecipeExists(recipeId);
  const rating = await RecipeRating.findOne({ _id: ratingId, recipeId }).select('_id userId parentRatingId rootRatingId').lean();
  if (!rating) throw new Error('Rating not found');

  const recipe = await Recipe.findById(recipeId).select('title authorId').lean();
  if (!recipe) throw new Error('Recipe not found');

  let rootRatingUserId = rating.userId;
  if (rating.rootRatingId) {
    const rootRating = await RecipeRating.findById(rating.rootRatingId).select('userId').lean();
    if (rootRating) {
      rootRatingUserId = rootRating.userId;
    }
  }

  if (String(userId) !== String(recipe.authorId) && String(userId) !== String(rootRatingUserId)) {
    throw new Error('Not authorized to reply in this thread');
  }

  const rootRatingId = rating.rootRatingId || rating._id;
  const replyToUserId = rating.userId;

  const created = await RecipeRating.create({
    userId,
    recipeId,
    rating: null,
    content: normalized,
    parentRatingId: rating._id,
    rootRatingId,
    replyToUserId,
  });

  await RecipeRating.updateOne({ _id: rating._id }, { $inc: { replyCount: 1 } });
  if (String(rating._id) !== String(rootRatingId)) {
    await RecipeRating.updateOne({ _id: rootRatingId }, { $inc: { replyCount: 1 } });
  }

  const user = await User.findById(userId).select('uid displayName name username avatarUrl').lean();

  try {
    const recipe = await Recipe.findById(recipeId).select('title authorId').lean();
    if (recipe) {
      await notifyRatingReplied({
        recipe,
        rating,
        reply: created,
        sender: { _id: userId },
      });
    }
  } catch (notifError) {
    console.error('[Notification] Error sending notifyRatingReplied:', notifError);
  }

  return {
    ...created.toObject(),
    userId: user,
  };
};

const deleteRecipeRatingReply = async (userId, recipeId, ratingId, replyId) => {
  if (!userId || !recipeId || !ratingId || !replyId) throw new Error('Missing parameters');
  if (!mongoose.isValidObjectId(recipeId) || !mongoose.isValidObjectId(ratingId) || !mongoose.isValidObjectId(replyId)) {
    throw new Error('Invalid parameters');
  }
  await ensureRecipeExists(recipeId);

  const existing = await RecipeRating.findOne({ _id: replyId, recipeId, userId, parentRatingId: ratingId });
  if (!existing || existing.contentStatus === 'deleted') {
    return { removed: false };
  }

  await RecipeRating.updateOne({ _id: replyId }, { $set: { contentStatus: 'deleted', content: '' } });
  await deleteLikesByTarget({ targetType: 'rating', targetId: replyId });

  await RecipeRating.updateOne({ _id: ratingId, replyCount: { $gt: 0 } }, { $inc: { replyCount: -1 } });
  if (existing.rootRatingId && String(existing.rootRatingId) !== String(ratingId)) {
    await RecipeRating.updateOne({ _id: existing.rootRatingId, replyCount: { $gt: 0 } }, { $inc: { replyCount: -1 } });
  }

  return { removed: true };
};

const updateRecipeRatingReply = async (userId, recipeId, ratingId, replyId, content) => {
  const normalized = String(content || '').trim();
  if (!userId || !recipeId || !ratingId || !replyId || !normalized) throw new Error('Missing parameters');
  if (!mongoose.isValidObjectId(recipeId) || !mongoose.isValidObjectId(ratingId) || !mongoose.isValidObjectId(replyId)) {
    throw new Error('Invalid parameters');
  }
  await ensureRecipeExists(recipeId);

  const existing = await RecipeRating.findOne({ _id: replyId, recipeId, userId, parentRatingId: ratingId });
  if (!existing) {
    throw new Error('Reply not found or not authorized');
  }

  existing.content = normalized;
  await existing.save();

  const user = await User.findById(userId).select('uid displayName name username avatarUrl').lean();
  return {
    ...existing.toObject(),
    userId: user,
  };
};

module.exports = {
  upsertRecipeRating,
  deleteRecipeRating,
  listRecipeRatings,
  toggleRecipeRatingLike,
  createRecipeRatingReply,
  deleteRecipeRatingReply,
  updateRecipeRatingReply,
};
