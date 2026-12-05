const Follow = require('../models/Follow');

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value);
};

const isMutualFollow = async (userAId, userBId) => {
  const normalizedUserAId = toIdString(userAId);
  const normalizedUserBId = toIdString(userBId);

  if (!normalizedUserAId || !normalizedUserBId) return false;
  if (normalizedUserAId === normalizedUserBId) return false;

  const [aFollowsB, bFollowsA] = await Promise.all([
    Follow.exists({
      follower: normalizedUserAId,
      following: normalizedUserBId,
      status: 'active',
    }),
    Follow.exists({
      follower: normalizedUserBId,
      following: normalizedUserAId,
      status: 'active',
    }),
  ]);

  return Boolean(aFollowsB) && Boolean(bFollowsA);
};

module.exports = {
  isMutualFollow,
};
