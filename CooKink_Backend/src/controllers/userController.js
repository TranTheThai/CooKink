const Post = require('../models/Post');
const Recipe = require('../models/Recipe');
const User = require('../models/User');
const mongoose = require('mongoose');
const { normalizeUsername, toPublicUser } = require('../services/userService');
const { createDefaultRelationship, getRelationshipBetweenUsers } = require('../services/followService');
const { withNotSoftDeleted } = require('../utils/contentStatus');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const enrichProfileStats = async (user) => {
  const baseUser = toPublicUser(user);
  if (!baseUser) return null;

  const [postsCount, recipesCount] = await Promise.all([
    Post.countDocuments(withNotSoftDeleted({ authorId: user._id })),
    Recipe.countDocuments(withNotSoftDeleted({ authorId: user._id })),
  ]);

  return {
    ...baseUser,
    stats: {
      ...baseUser.stats,
      postsCount: Math.max(Number(baseUser.stats?.postsCount || 0), postsCount),
      recipesCount: Math.max(Number(baseUser.stats?.recipesCount || 0), recipesCount),
    },
  };
};

const getRelationshipPayload = async (currentUserId, targetUserId) => {
  if (!currentUserId) return createDefaultRelationship(false);
  return getRelationshipBetweenUsers(currentUserId, targetUserId);
};

const findUserByIdOrUid = async (identifier) => {
  const safeIdentifier = String(identifier || '').trim();
  if (!safeIdentifier) return null;

  if (mongoose.Types.ObjectId.isValid(safeIdentifier)) {
    const userById = await User.findById(safeIdentifier).lean();
    if (userById) return userById;
  }

  return User.findOne({ uid: safeIdentifier }).lean();
};

const getUserProfileById = async (req, res) => {
  try {
    const userId = req.params.userId;
    const user = await findUserByIdOrUid(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const [profile, relationship] = await Promise.all([
      enrichProfileStats(user),
      getRelationshipPayload(req.user?.id || null, user._id),
    ]);

    if (user.privacySettings?.profileVisibility === 'private') {
      const isOwner = req.user && (String(req.user.id) === String(user._id) || String(req.user._id) === String(user._id));
      const isAdmin = req.user && req.user.role === 'admin';
      const isFollowerOrMutual = relationship.isFollowing || relationship.isFollowedBy;
      
      if (!isOwner && !isAdmin && !isFollowerOrMutual) {
        return res.status(403).json({
          success: false,
          isPrivate: true,
          message: 'Hồ sơ này đang ở chế độ riêng tư.',
        });
      }
    }

    return res.status(200).json({
      success: true,
      user: profile,
      relationship,
    });
  } catch (error) {
    console.error('getUserProfileById failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy thông tin người dùng.',
    });
  }
};

const getUserProfileByUsername = async (req, res) => {
  try {
    const username = normalizeUsername(req.params.username);
    if (!username) {
      return res.status(400).json({
        success: false,
        message: 'Username không hợp lệ.',
      });
    }

    const user = await User.findOne({ username }).lean();
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const [profile, relationship] = await Promise.all([
      enrichProfileStats(user),
      getRelationshipPayload(req.user?.id || null, user._id),
    ]);

    if (user.privacySettings?.profileVisibility === 'private') {
      const isOwner = req.user && (String(req.user.id) === String(user._id) || String(req.user._id) === String(user._id));
      const isAdmin = req.user && req.user.role === 'admin';
      const isFollowerOrMutual = relationship.isFollowing || relationship.isFollowedBy;
      
      if (!isOwner && !isAdmin && !isFollowerOrMutual) {
        return res.status(403).json({
          success: false,
          isPrivate: true,
          message: 'Hồ sơ này đang ở chế độ riêng tư.',
        });
      }
    }

    return res.status(200).json({
      success: true,
      user: profile,
      relationship,
    });
  } catch (error) {
    console.error('getUserProfileByUsername failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy thông tin người dùng.',
    });
  }
};

const listUsers = async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = {};

    if (search) {
      const escapedSearch = escapeRegex(search);
      filter.$or = [
        { displayName: { $regex: escapedSearch, $options: 'i' } },
        { name: { $regex: escapedSearch, $options: 'i' } },
        { username: { $regex: escapedSearch, $options: 'i' } },
      ];
    }

    // Limit to 50 results to prevent massive payloads
    const users = await User.find(filter).limit(50).lean();
    
    // Map to safe public payload using existing toPublicUser
    const publicUsers = users.map(user => toPublicUser(user));

    return res.status(200).json(publicUsers);
  } catch (error) {
    console.error('listUsers failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách người dùng.',
    });
  }
};

const saveSearchHistory = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    let { keyword } = req.body;

    // 1. Trim keyword
    keyword = String(keyword || '').trim();

    // 2. Nếu keyword < 2 ký tự → không lưu
    if (keyword.length < 2) {
      return res.status(200).json({ success: true, message: 'Keyword too short, not saved.' });
    }

    // Limit keyword to 100 characters max before proceeding
    if (keyword.length > 100) {
      keyword = keyword.substring(0, 100);
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Khởi tạo nếu chưa có
    if (!user.searchHistory) {
      user.searchHistory = [];
    }

    // 3. Xóa keyword cũ nếu đã tồn tại trong mảng
    user.searchHistory = user.searchHistory.filter(
      (item) => item.keyword.toLowerCase() !== keyword.toLowerCase()
    );

    // 4. Thêm keyword mới lên đầu
    user.searchHistory.unshift({ keyword, searchedAt: new Date() });

    // 5. Chỉ giữ 5 item đầu tiên
    if (user.searchHistory.length > 5) {
      user.searchHistory = user.searchHistory.slice(0, 5);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      searchHistory: user.searchHistory,
    });
  } catch (error) {
    console.error('saveSearchHistory failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lưu lịch sử tìm kiếm.',
    });
  }
};

module.exports = {
  listUsers,
  getUserProfileById,
  getUserProfileByUsername,
  saveSearchHistory,
};
