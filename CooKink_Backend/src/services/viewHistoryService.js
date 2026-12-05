const ViewHistory = require('../models/ViewHistory');
const Recipe = require('../models/Recipe');
const Post = require('../models/Post');
const { withNotSoftDeleted } = require('../utils/contentStatus');

const cleanupUserViewHistory = async (userId, maxItems = 100) => {
  const oldItems = await ViewHistory.find({ userId })
    .sort({ viewedAt: -1, _id: -1 })
    .skip(maxItems)
    .select('_id')
    .lean();

  if (oldItems.length > 0) {
    await ViewHistory.deleteMany({
      _id: { $in: oldItems.map((item) => item._id) },
    });
  }
};

const recordViewHistory = async ({ userId, targetType, targetId }) => {
  await ViewHistory.findOneAndUpdate(
    { userId, targetType, targetId },
    { $set: { viewedAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await cleanupUserViewHistory(userId);
};

const getViewHistory = async (userId, queryType = 'all', limit = 10) => {
  const query = { userId };
  if (queryType === 'recipe' || queryType === 'post') {
    query.targetType = queryType;
  }

  const historyRecords = await ViewHistory.find(query)
    .sort({ viewedAt: -1, _id: -1 })
    .limit(limit)
    .lean();

  if (!historyRecords.length) {
    return [];
  }

  // Split target ids
  const recipeIds = [];
  const postIds = [];

  historyRecords.forEach(record => {
    if (record.targetType === 'recipe') recipeIds.push(record.targetId);
    if (record.targetType === 'post') postIds.push(record.targetId);
  });

  const [recipes, posts] = await Promise.all([
    recipeIds.length > 0 ? Recipe.find(withNotSoftDeleted({ _id: { $in: recipeIds } }))
      .select('-prepTimeMin')
      .populate('authorId', 'name displayName username avatarUrl role premium.isActive')
      .lean() : Promise.resolve([]),
    postIds.length > 0 ? Post.find(withNotSoftDeleted({ _id: { $in: postIds } }))
      .populate('authorId', 'name displayName username avatarUrl role premium.isActive')
      .lean() : Promise.resolve([])
  ]);

  const recipeMap = new Map(recipes.map(r => [r._id.toString(), r]));
  const postMap = new Map(posts.map(p => [p._id.toString(), p]));

  // Reconstruct in original order
  const results = historyRecords.map(record => {
    let target = null;
    if (record.targetType === 'recipe') {
      target = recipeMap.get(record.targetId.toString());
    } else if (record.targetType === 'post') {
      target = postMap.get(record.targetId.toString());
    }

    if (!target) return null; // In case the item was soft deleted or removed

    return {
      historyId: record._id,
      viewedAt: record.viewedAt,
      targetType: record.targetType,
      targetId: record.targetId,
      target
    };
  }).filter(item => item !== null);

  return results;
};

const clearViewHistory = async (userId) => {
  await ViewHistory.deleteMany({ userId });
};

const removeViewHistoryItem = async (userId, targetType, targetId) => {
  await ViewHistory.deleteOne({ userId, targetType, targetId });
};

module.exports = {
  recordViewHistory,
  getViewHistory,
  clearViewHistory,
  removeViewHistoryItem
};
