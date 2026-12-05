const mongoose = require('mongoose');
const Like = require('../models/Like');

const VALID_TARGET_TYPES = new Set(['post', 'comment', 'rating']);

const toObjectId = (value) => {
  if (!value || !mongoose.Types.ObjectId.isValid(value)) return null;
  return new mongoose.Types.ObjectId(value);
};

const buildSessionOptions = (session) => (session ? { session } : undefined);

const normalizeTargetType = (value) => {
  const targetType = String(value || '').trim().toLowerCase();
  return VALID_TARGET_TYPES.has(targetType) ? targetType : '';
};

const getLikeFilter = (targetType, targetId, userId = null) => {
  const normalizedTargetType = normalizeTargetType(targetType);
  const targetObjectId = toObjectId(targetId);
  const userObjectId = userId ? toObjectId(userId) : null;

  if (!normalizedTargetType || !targetObjectId) {
    return null;
  }

  const filter = {
    targetType: normalizedTargetType,
    targetId: targetObjectId,
  };

  if (userObjectId) {
    filter.userId = userObjectId;
  }

  return filter;
};

const toggleLikeWithOptionalSession = async ({ targetType, targetId, userId, session = null }) => {
  const filter = getLikeFilter(targetType, targetId, userId);
  if (!filter || !filter.userId) {
    throw new Error('Missing parameters');
  }

  const existingQuery = Like.findOne(filter);
  if (session) existingQuery.session(session);
  const existing = await existingQuery;

  if (existing) {
    const deleteQuery = Like.deleteOne({ _id: existing._id });
    if (session) deleteQuery.session(session);
    await deleteQuery;

    const countQuery = Like.countDocuments({
      targetType: filter.targetType,
      targetId: filter.targetId,
    });
    if (session) countQuery.session(session);
    const likeCount = await countQuery;
    return { liked: false, likeCount, changed: true };
  }

  try {
    const payload = {
      targetType: filter.targetType,
      targetId: filter.targetId,
      userId: filter.userId,
    };

    if (session) {
      await Like.create([payload], buildSessionOptions(session));
    } else {
      await Like.create(payload);
    }

    const countQuery = Like.countDocuments({
      targetType: filter.targetType,
      targetId: filter.targetId,
    });
    if (session) countQuery.session(session);
    const likeCount = await countQuery;
    return { liked: true, likeCount, changed: true };
  } catch (error) {
    if (Number(error?.code) === 11000) {
      const countQuery = Like.countDocuments({
        targetType: filter.targetType,
        targetId: filter.targetId,
      });
      if (session) countQuery.session(session);
      const likeCount = await countQuery;
      return { liked: true, likeCount, changed: false };
    }
    throw error;
  }
};

const countLikesByTargetIds = async ({ targetType, targetIds }) => {
  const normalizedTargetType = normalizeTargetType(targetType);
  const normalizedTargetIds = Array.isArray(targetIds)
    ? targetIds.map(toObjectId).filter(Boolean)
    : [];

  if (!normalizedTargetType || normalizedTargetIds.length === 0) {
    return new Map();
  }

  const rows = await Like.aggregate([
    {
      $match: {
        targetType: normalizedTargetType,
        targetId: { $in: normalizedTargetIds },
      },
    },
    {
      $group: {
        _id: '$targetId',
        count: { $sum: 1 },
      },
    },
  ]);

  return new Map(rows.map((row) => [String(row._id), Number(row.count || 0)]));
};

const getLikedTargetIds = async ({ targetType, targetIds, userId }) => {
  const normalizedTargetType = normalizeTargetType(targetType);
  const normalizedTargetIds = Array.isArray(targetIds)
    ? targetIds.map(toObjectId).filter(Boolean)
    : [];
  const userObjectId = toObjectId(userId);

  if (!normalizedTargetType || normalizedTargetIds.length === 0 || !userObjectId) {
    return new Set();
  }

  const rows = await Like.find({
    targetType: normalizedTargetType,
    targetId: { $in: normalizedTargetIds },
    userId: userObjectId,
  })
    .select('targetId')
    .lean();

  return new Set(rows.map((row) => String(row.targetId)));
};

const hasUserLikedTarget = async ({ targetType, targetId, userId }) => {
  const filter = getLikeFilter(targetType, targetId, userId);
  if (!filter || !filter.userId) return false;

  return Boolean(
    await Like.exists({
      targetType: filter.targetType,
      targetId: filter.targetId,
      userId: filter.userId,
    }),
  );
};

const deleteLikesByTarget = async ({ targetType, targetId, session = null }) => {
  const filter = getLikeFilter(targetType, targetId);
  if (!filter) return { deletedCount: 0 };

  const deleteQuery = Like.deleteMany(filter);
  if (session) deleteQuery.session(session);
  return deleteQuery;
};

module.exports = {
  toggleLikeWithOptionalSession,
  countLikesByTargetIds,
  getLikedTargetIds,
  hasUserLikedTarget,
  deleteLikesByTarget,
};
