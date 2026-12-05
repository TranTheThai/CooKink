const Follow = require('../models/Follow');
const User = require('../models/User');
const {
  getRelationshipBetweenUsers,
  updateUserCounter,
} = require('../services/followService');

const FOLLOWER_POPULATE_SELECT =
  'uid displayName name username avatarUrl bio stats.followersCount stats.followingCount stats.friendsCount stats.postsCount stats.recipesCount';

const toSafeInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizePagination = (page, limit) => {
  const safePage = Math.max(toSafeInteger(page, 1), 1);
  const safeLimit = Math.min(Math.max(toSafeInteger(limit, 20), 1), 50);
  return { safePage, safeLimit, skip: (safePage - 1) * safeLimit };
};

const toPublicUser = (userLike) => {
  if (!userLike) return null;

  const uid = String(userLike.uid || userLike._id || userLike.id || '').trim();
  const displayName = String(userLike.displayName || userLike.name || '').trim();
  const username = String(userLike.username || '').trim().replace(/^@+/, '').toLowerCase();
  const avatarUrl = String(userLike.avatarUrl || '').trim();
  const bio = String(userLike.bio || '').trim();
  const stats = userLike.stats && typeof userLike.stats === 'object' ? userLike.stats : {};

  return {
    _id: String(userLike._id || userLike.id || uid),
    id: uid,
    uid,
    displayName,
    name: displayName,
    username,
    avatarUrl,
    avatar: avatarUrl,
    bio,
    stats: {
      postsCount: Math.max(Number(stats.postsCount || 0), 0),
      recipesCount: Math.max(Number(stats.recipesCount || 0), 0),
      followersCount: Math.max(Number(stats.followersCount || 0), 0),
      followingCount: Math.max(Number(stats.followingCount || 0), 0),
      friendsCount: Math.max(Number(stats.friendsCount || 0), 0),
    },
    createdAt: userLike.createdAt || null,
    updatedAt: userLike.updatedAt || null,
  };
};

const followUser = async (req, res) => {
  try {
    const currentUserId = req.user?.id;
    const targetUserId = req.params.userId;

    if (!currentUserId) {
      return res.status(401).json({ success: false, message: 'Missing token' });
    }

    if (String(currentUserId) === String(targetUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể follow chính mình.',
      });
    }

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const existingFollow = await Follow.findOne({
      follower: currentUserId,
      following: targetUserId,
    });

    if (existingFollow?.status === 'active') {
      const relationship = await getRelationshipBetweenUsers(currentUserId, targetUserId);
      return res.status(200).json({
        success: true,
        message: 'Bạn đã follow người dùng này.',
        relationship,
      });
    }

    let isNewFollow = false;
    let followDoc = existingFollow;

    if (existingFollow) {
      existingFollow.status = 'active';
      await existingFollow.save();
      isNewFollow = true;
    } else {
      followDoc = await Follow.create({
        follower: currentUserId,
        following: targetUserId,
        status: 'active',
      });
      isNewFollow = true;
    }

    await Promise.all([
      updateUserCounter(currentUserId, 'stats.followingCount', 1),
      updateUserCounter(targetUserId, 'stats.followersCount', 1),
    ]);

    const isFollowedBy = await Follow.exists({
      follower: targetUserId,
      following: currentUserId,
      status: 'active',
    });

    if (isFollowedBy) {
      await Promise.all([
        updateUserCounter(currentUserId, 'stats.friendsCount', 1),
        updateUserCounter(targetUserId, 'stats.friendsCount', 1),
      ]);
    }

    try {
      if (isNewFollow && followDoc) {
        const { notifyUserFollowed } = require('../services/notification.service');
        await notifyUserFollowed({
          followedUserId: targetUserId,
          follow: followDoc,
          sender: { _id: currentUserId }
        });
      }
    } catch (notifError) {
      console.error('[Notification] Error sending notifyUserFollowed:', notifError);
    }

    return res.status(201).json({
      success: true,
      message: isFollowedBy ? 'Hai bạn đã trở thành bạn bè.' : 'Đã follow người dùng.',
      relationship: {
        isOwnProfile: false,
        isFollowing: true,
        isFollowedBy: Boolean(isFollowedBy),
        isFriend: Boolean(isFollowedBy),
        canMessage: Boolean(isFollowedBy),
      },
    });
  } catch (error) {
    if (error?.code === 11000) {
      const currentUserId = req.user?.id;
      const targetUserId = req.params.userId;
      const relationship = await getRelationshipBetweenUsers(currentUserId, targetUserId);
      return res.status(200).json({
        success: true,
        message: 'Bạn đã follow người dùng này.',
        relationship,
      });
    }

    console.error('followUser failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể follow người dùng.',
    });
  }
};

const unfollowUser = async (req, res) => {
  try {
    const currentUserId = req.user?.id;
    const targetUserId = req.params.userId;

    if (!currentUserId) {
      return res.status(401).json({ success: false, message: 'Missing token' });
    }

    if (String(currentUserId) === String(targetUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể unfollow chính mình.',
      });
    }

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const existingFollowBack = await Follow.exists({
      follower: targetUserId,
      following: currentUserId,
      status: 'active',
    });

    const deletedFollow = await Follow.findOneAndDelete({
      follower: currentUserId,
      following: targetUserId,
      status: 'active',
    });

    if (!deletedFollow) {
      return res.status(200).json({
        success: true,
        message: 'Bạn chưa follow người dùng này.',
        relationship: {
          isOwnProfile: false,
          isFollowing: false,
          isFollowedBy: Boolean(existingFollowBack),
          isFriend: false,
          canMessage: false,
        },
      });
    }

    await Promise.all([
      updateUserCounter(currentUserId, 'stats.followingCount', -1),
      updateUserCounter(targetUserId, 'stats.followersCount', -1),
    ]);

    try {
      const Notification = require('../models/Notification');
      await Notification.deleteMany({
        recipient: targetUserId,
        sender: currentUserId,
        type: 'FOLLOW_USER'
      });
    } catch (notifErr) {
      console.error('[Notification] Error deleting follow notification:', notifErr);
    }

    if (existingFollowBack) {
      await Promise.all([
        updateUserCounter(currentUserId, 'stats.friendsCount', -1),
        updateUserCounter(targetUserId, 'stats.friendsCount', -1),
      ]);
    }

    return res.status(200).json({
      success: true,
      message: 'Đã bỏ follow.',
      relationship: {
        isOwnProfile: false,
        isFollowing: false,
        isFollowedBy: Boolean(existingFollowBack),
        isFriend: false,
        canMessage: false,
      },
    });
  } catch (error) {
    console.error('unfollowUser failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể bỏ follow người dùng.',
    });
  }
};

const getRelationshipStatus = async (req, res) => {
  try {
    const currentUserId = req.user?.id;
    const targetUserId = req.params.userId;

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const relationship = await getRelationshipBetweenUsers(currentUserId, targetUserId);

    return res.status(200).json({
      success: true,
      relationship,
    });
  } catch (error) {
    console.error('getRelationshipStatus failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy trạng thái quan hệ.',
    });
  }
};

const getFollowers = async (req, res) => {
  try {
    const currentUserId = req.user?.id || null;
    const targetUserId = req.params.userId;
    const { safePage, safeLimit, skip } = normalizePagination(req.query.page, req.query.limit);

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const [items, total] = await Promise.all([
      Follow.find({
        following: targetUserId,
        status: 'active',
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate('follower', FOLLOWER_POPULATE_SELECT),
      Follow.countDocuments({
        following: targetUserId,
        status: 'active',
      }),
    ]);

    const users = (
      await Promise.all(
        items.map(async (item) => {
          if (!item?.follower) return null;
          const profile = toPublicUser(item.follower);
          if (!profile) return null;

          const relationship = currentUserId
            ? await getRelationshipBetweenUsers(currentUserId, profile._id)
            : null;

          return {
            user: profile,
            relationship,
            followedAt: item.createdAt,
          };
        }),
      )
    ).filter(Boolean);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    });
  } catch (error) {
    console.error('getFollowers failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách followers.',
    });
  }
};

const getFollowing = async (req, res) => {
  try {
    const currentUserId = req.user?.id || null;
    const targetUserId = req.params.userId;
    const { safePage, safeLimit, skip } = normalizePagination(req.query.page, req.query.limit);

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const [items, total] = await Promise.all([
      Follow.find({
        follower: targetUserId,
        status: 'active',
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate('following', FOLLOWER_POPULATE_SELECT),
      Follow.countDocuments({
        follower: targetUserId,
        status: 'active',
      }),
    ]);

    const users = (
      await Promise.all(
        items.map(async (item) => {
          if (!item?.following) return null;
          const profile = toPublicUser(item.following);
          if (!profile) return null;

          const relationship = currentUserId
            ? await getRelationshipBetweenUsers(currentUserId, profile._id)
            : null;

          return {
            user: profile,
            relationship,
            followedAt: item.createdAt,
          };
        }),
      )
    ).filter(Boolean);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    });
  } catch (error) {
    console.error('getFollowing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách following.',
    });
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getRelationshipStatus,
  getFollowers,
  getFollowing,
};
