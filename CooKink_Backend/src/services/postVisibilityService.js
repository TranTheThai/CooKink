const mongoose = require('mongoose');
const Follow = require('../models/Follow');

const POST_VISIBILITIES = ['public', 'friends', 'private'];
const POST_VISIBILITY_SET = new Set(POST_VISIBILITIES);

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value).trim();
};

const toMongoId = (value) => {
  const normalized = toIdString(value);
  return mongoose.isValidObjectId(normalized)
    ? new mongoose.Types.ObjectId(normalized)
    : normalized;
};

const normalizePostVisibility = (value, isPublic = true) => {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (POST_VISIBILITY_SET.has(normalized)) return normalized;
  }
  return isPublic === false ? 'private' : 'public';
};

const isPublicVisibilityFilter = () => ({
  $or: [
    {
      visibility: 'public',
      isPublic: { $ne: false },
    },
    {
      visibility: { $exists: false },
      isPublic: { $ne: false },
    },
  ],
});

const getMutualFriendIds = async (currentUserId) => {
  const normalizedUserId = toIdString(currentUserId);
  if (!normalizedUserId) return [];

  const [followingRows, followerRows] = await Promise.all([
    Follow.find({ follower: normalizedUserId, status: 'active' }).select('following').lean(),
    Follow.find({ following: normalizedUserId, status: 'active' }).select('follower').lean(),
  ]);

  const followerIds = new Set(followerRows.map((item) => toIdString(item.follower)).filter(Boolean));
  return followingRows
    .map((item) => toIdString(item.following))
    .filter((id) => id && followerIds.has(id));
};

const buildPostAccessFilter = async (currentUserId = null) => {
  const normalizedUserId = toIdString(currentUserId);
  if (!normalizedUserId) return isPublicVisibilityFilter();

  const mutualFriendIds = await getMutualFriendIds(normalizedUserId);
  const conditions = [
    { authorId: toMongoId(normalizedUserId) },
    isPublicVisibilityFilter(),
  ];

  if (mutualFriendIds.length > 0) {
    conditions.push({
      visibility: 'friends',
      authorId: { $in: mutualFriendIds.map((id) => toMongoId(id)) },
    });
  }

  return { $or: conditions };
};

const canViewPost = async (post, currentUserId = null) => {
  if (!post) return false;

  const ownerId = toIdString(post.authorId?._id || post.authorId);
  const viewerId = toIdString(currentUserId);
  if (ownerId && viewerId && ownerId === viewerId) return true;

  const visibility = normalizePostVisibility(post.visibility, post.isPublic);
  if (visibility === 'public') return post.isPublic !== false;
  if (visibility === 'private' || !viewerId || !ownerId) return false;

  const [viewerFollowsOwner, ownerFollowsViewer] = await Promise.all([
    Follow.exists({ follower: viewerId, following: ownerId, status: 'active' }),
    Follow.exists({ follower: ownerId, following: viewerId, status: 'active' }),
  ]);

  return Boolean(viewerFollowsOwner) && Boolean(ownerFollowsViewer);
};

module.exports = {
  POST_VISIBILITIES,
  buildPostAccessFilter,
  canViewPost,
  getMutualFriendIds,
  normalizePostVisibility,
};
