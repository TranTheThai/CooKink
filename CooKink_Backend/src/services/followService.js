const Follow = require('../models/Follow');
const User = require('../models/User');

const DEFAULT_RELATIONSHIP = {
  isOwnProfile: false,
  isFollowing: false,
  isFollowedBy: false,
  isFriend: false,
  canMessage: false,
};

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value);
};

const createDefaultRelationship = (isOwnProfile = false) => ({
  ...DEFAULT_RELATIONSHIP,
  isOwnProfile,
});

const getRelationshipBetweenUsers = async (currentUserId, targetUserId) => {
  const normalizedCurrentUserId = toIdString(currentUserId);
  const normalizedTargetUserId = toIdString(targetUserId);

  if (!normalizedTargetUserId) {
    return createDefaultRelationship(false);
  }

  if (!normalizedCurrentUserId) {
    return createDefaultRelationship(false);
  }

  if (normalizedCurrentUserId === normalizedTargetUserId) {
    return createDefaultRelationship(true);
  }

  const [isFollowing, isFollowedBy] = await Promise.all([
    Follow.exists({
      follower: normalizedCurrentUserId,
      following: normalizedTargetUserId,
      status: 'active',
    }),
    Follow.exists({
      follower: normalizedTargetUserId,
      following: normalizedCurrentUserId,
      status: 'active',
    }),
  ]);

  const isFriend = Boolean(isFollowing) && Boolean(isFollowedBy);

  return {
    isOwnProfile: false,
    isFollowing: Boolean(isFollowing),
    isFollowedBy: Boolean(isFollowedBy),
    isFriend,
    canMessage: isFriend,
  };
};

const canMessageUser = async (currentUserId, targetUserId) => {
  const relationship = await getRelationshipBetweenUsers(currentUserId, targetUserId);
  return relationship.isFriend;
};

const updateUserCounter = async (userId, field, delta) => {
  if (!userId || !field || !Number.isFinite(delta) || delta === 0) return null;

  if (delta > 0) {
    return User.updateOne(
      { _id: userId },
      { $inc: { [field]: delta } },
    );
  }

  const fieldRef = `$${field}`;
  return User.updateOne(
    { _id: userId },
    [
      {
        $set: {
          [field]: {
            $max: [
              0,
              {
                $add: [{ $ifNull: [fieldRef, 0] }, delta],
              },
            ],
          },
        },
      },
    ],
  );
};

module.exports = {
  DEFAULT_RELATIONSHIP,
  createDefaultRelationship,
  getRelationshipBetweenUsers,
  canMessageUser,
  updateUserCounter,
};
