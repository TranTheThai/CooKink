const mongoose = require('mongoose');
const Save = require('../models/Save');
const Post = require('../models/Post');
const Recipe = require('../models/Recipe');
const { attachDifficultyToRecipe } = require('../utils/recipeDifficulty');
const { NOT_SOFT_DELETED_FILTER, withNotSoftDeleted } = require('../utils/contentStatus');
const { buildPostAccessFilter, canViewPost } = require('./postVisibilityService');
const {
  addTargetToDefaultCollection,
  ensureSavedItemLimit,
  removeTargetFromDefaultCollection,
} = require('./collectionService');

const VALID_TARGET_TYPES = ['post', 'recipe'];

const toSafeInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizePagination = (page, limit) => {
  const safePage = Math.max(toSafeInteger(page, 1), 1);
  const safeLimit = Math.min(Math.max(toSafeInteger(limit, 20), 1), 50);
  return { safePage, safeLimit, skip: (safePage - 1) * safeLimit };
};

const isTransactionNotSupportedError = (error) => {
  const message = String(error?.message || '').toLowerCase();
  return (
    message.includes('transaction numbers are only allowed on a replica set member or mongos') ||
    message.includes('replica set') ||
    message.includes('mongos')
  );
};

const withSession = (query, session) => {
  if (session) query.session(session);
  return query;
};

const createDocument = async (Model, payload, session) => {
  if (session) {
    const [created] = await Model.create([payload], { session });
    return created;
  }
  return Model.create(payload);
};

const runWithOptionalTransaction = async (operation) => {
  const session = await mongoose.startSession();
  let hasTransaction = false;

  try {
    session.startTransaction();
    hasTransaction = true;

    const result = await operation(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    if (hasTransaction) {
      try {
        await session.abortTransaction();
      } catch (_abortError) {
        // Preserve the original error.
      }
    }

    if (isTransactionNotSupportedError(error)) {
      return operation(null);
    }

    throw error;
  } finally {
    session.endSession();
  }
};

const validateTarget = async ({ userId, targetType, targetId, session = null }) => {
  if (!userId || !targetId) {
    throw new Error('Missing parameters');
  }
  if (!VALID_TARGET_TYPES.includes(targetType)) {
    throw new Error('Invalid targetType');
  }
  if (!mongoose.isValidObjectId(targetId)) {
    throw new Error('Invalid targetId');
  }
  const Model = targetType === 'post' ? Post : Recipe;
  const target = await withSession(Model.findOne(withNotSoftDeleted({ _id: targetId })), session);
  if (!target) {
    throw new Error('Target not found');
  }

  const ownerId = String(target.authorId?._id || target.authorId || '');
  if (targetType === 'post') {
    if (!(await canViewPost(target, userId))) {
      throw new Error('Target not public');
    }
  } else if (!target.isPublic && ownerId !== String(userId)) {
    throw new Error('Target not public');
  }

  return { Model, target };
};

const updateTargetSaveCount = async ({ Model, targetId, delta, session = null }) => {
  const filter = delta < 0 ? { _id: targetId, saveCount: { $gt: 0 } } : { _id: targetId };
  await withSession(Model.updateOne(filter, { $inc: { saveCount: delta } }), session);
};

const toggleSaveWithOptionalSession = async ({ userId, targetType, targetId, session = null }) => {
  const { Model } = await validateTarget({ userId, targetType, targetId, session });

  const existing = await withSession(Save.findOne({ userId, targetType, targetId }), session);
  if (existing) {
    const result = await removeTargetFromDefaultCollection({ userId, targetType, targetId, session });
    return { saved: result.saved };
  }

  let saveCreated = false;
  try {
    await ensureSavedItemLimit({ userId, session });
    await createDocument(Save, { userId, targetType, targetId }, session);
    saveCreated = true;
  } catch (error) {
    // Có thể click nhanh tạo duplicate key do unique index (userId, targetType, targetId)
    if (error?.code === 11000) {
      saveCreated = false;
    } else {
      throw error;
    }
  }

  if (saveCreated) {
    await updateTargetSaveCount({ Model, targetId, delta: 1, session });
  }

  await addTargetToDefaultCollection({ userId, targetType, targetId, session });
  return { saved: true };
};

const toggleSave = async (userId, targetType, targetId) => {
  if (!userId || !targetId) {
    throw new Error('Missing parameters');
  }

  return runWithOptionalTransaction((session) =>
    toggleSaveWithOptionalSession({ userId, targetType, targetId, session })
  );
};

const listSaves = async ({ userId, targetType, page, limit }) => {
  if (!userId) {
    throw new Error('Missing auth');
  }
  if (targetType && !VALID_TARGET_TYPES.includes(targetType)) {
    throw new Error('Invalid targetType');
  }

  const { safePage, safeLimit, skip } = normalizePagination(page, limit);
  const filter = { userId };
  if (targetType) filter.targetType = targetType;

  const [total, saves] = await Promise.all([
    Save.countDocuments(filter),
    Save.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
  ]);

  const recipeIds = saves
    .filter((item) => item.targetType === 'recipe')
    .map((item) => item.targetId);
  const postIds = saves
    .filter((item) => item.targetType === 'post')
    .map((item) => item.targetId);

  const [recipes, posts] = await Promise.all([
    recipeIds.length > 0
      ? Recipe.find(withNotSoftDeleted({ _id: { $in: recipeIds } }))
          .select('-prepTimeMin')
          .populate({ path: 'authorId', select: 'uid displayName name username avatarUrl email bio createdAt updatedAt premium' })
          .lean()
      : [],
    postIds.length > 0
      ? Post.find({
          $and: [
            withNotSoftDeleted({ _id: { $in: postIds } }),
            await buildPostAccessFilter(userId),
          ],
        })
          .populate({ path: 'authorId', select: 'uid displayName name username avatarUrl email bio createdAt updatedAt premium' })
          .populate({ path: 'recipeIds', match: NOT_SOFT_DELETED_FILTER, select: 'title coverImageUrl isPublic authorId' })
          .lean()
      : [],
  ]);

  const recipeMap = new Map(recipes.map((item) => [String(item._id), item]));
  const postMap = new Map(posts.map((item) => [String(item._id), item]));

  const data = saves
    .map((item) => {
      const key = String(item.targetId);
      const target = item.targetType === 'recipe' ? recipeMap.get(key) : postMap.get(key);
      if (!target) return null;
      const normalizedTarget = item.targetType === 'recipe' ? attachDifficultyToRecipe(target) : target;
      return {
        ...item,
        target: normalizedTarget,
      };
    })
    .filter(Boolean);

  return {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

module.exports = { toggleSave, listSaves };
