const mongoose = require('mongoose');
const Post = require('../models/Post');
const Recipe = require('../models/Recipe');
const ViewEvent = require('../models/ViewEvent');
const { withNotSoftDeleted } = require('../utils/contentStatus');
const { canViewPost } = require('./postVisibilityService');

const VALID_TARGET_TYPES = ['post', 'recipe'];
const VIEW_COOLDOWN_MS = 1 * 60 * 1000;

const resolveClientIp = (ip) => {
  if (!ip) return '';
  return String(ip).split(',')[0].trim();
};

const buildViewerKey = ({ userId, ip, userAgent }) => {
  if (userId) return `user:${String(userId)}`;
  const safeIp = resolveClientIp(ip) || 'unknown-ip';
  const safeUa =
    String(userAgent || '')
      .trim()
      .toLowerCase()
      .slice(0, 120) || 'unknown-ua';
  return `guest:${safeIp}:${safeUa}`;
};

const getTargetModel = (targetType) => {
  if (targetType === 'post') return Post;
  if (targetType === 'recipe') return Recipe;
  return null;
};

const trackView = async ({ targetType, targetId, userId, ip, userAgent }) => {
  if (!VALID_TARGET_TYPES.includes(targetType)) {
    throw new Error('Invalid targetType');
  }
  if (!targetId || !mongoose.isValidObjectId(targetId)) {
    throw new Error('Invalid targetId');
  }

  const Model = getTargetModel(targetType);
  const target = await Model.findOne(withNotSoftDeleted({ _id: targetId })).select('_id authorId viewCount isPublic visibility');
  if (!target) {
    throw new Error('Target not found');
  }
  if (targetType === 'post' && !(await canViewPost(target, userId))) {
    throw new Error('Forbidden');
  }
  if (targetType === 'recipe' && !target.isPublic) {
    if (!userId || String(target.authorId) !== String(userId)) {
      throw new Error('Forbidden');
    }
  }

  const viewerKey = buildViewerKey({ userId, ip, userAgent });
  const now = new Date();
  const expiresAt = new Date(now.getTime() + VIEW_COOLDOWN_MS);

  const existing = await ViewEvent.findOne({
    targetType,
    targetId,
    viewerKey,
    expiresAt: { $gt: now },
  }).select('_id');

  if (existing) {
    return { counted: false, viewCount: Number(target.viewCount || 0) };
  }

  await ViewEvent.findOneAndUpdate(
    { targetType, targetId, viewerKey },
    { $set: { expiresAt } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const updated = await Model.findByIdAndUpdate(
    targetId,
    { $inc: { viewCount: 1 } },
    { new: true },
  ).select('viewCount');
  return { counted: true, viewCount: Number(updated?.viewCount || 0) };
};

module.exports = { trackView };
