const Post = require('../models/Post');
const Recipe = require('../models/Recipe');
const User = require('../models/User');
const Comment = require('../models/Comment');
const RecipeRating = require('../models/RecipeRating');
const Report = require('../models/Report');
const { getReportTargetModel } = require('../utils/reportTarget');
const { withNotSoftDeleted } = require('../utils/contentStatus');
const { notifySystem } = require('../services/notification.service');

const BLOCKED_USER_WARNING_THRESHOLD = 3;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

const toSafeInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizePagination = (page, limit) => {
  const safePage = Math.max(toSafeInteger(page, 1), 1);
  const safeLimit = Math.min(Math.max(toSafeInteger(limit, DEFAULT_LIMIT), 1), MAX_LIMIT);
  return { safePage, safeLimit, skip: (safePage - 1) * safeLimit };
};

const formatDateTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleString('vi-VN');
};

const getDisplayName = (user) =>
  user?.displayName || user?.name || user?.username || user?.email || 'Không rõ';

const getUserStatus = (user) => {
  if (!user) return 'active';
  return user.status === 'blocked' ? 'blocked' : 'active';
};

const getContentStatus = (item) => {
  if (!item) return 'approved';
  if (item.isDeleted) return 'deleted';
  if (item.contentStatus === 'deleted') return 'deleted';
  if (item.contentStatus === 'hidden') return 'hidden';
  if (Number(item.reportCount || 0) > 0) return 'reported';
  if (item.visibility === 'friends' || item.visibility === 'private') return 'approved';
  if (item.isPublic === false) return 'pending';
  return 'approved';
};

const getContentPreview = (item, fallback = 'Nội dung') => {
  if (!item) return fallback;

  if (typeof item.title === 'string' && item.title.trim()) {
    return item.title.trim();
  }

  if (typeof item.content === 'string' && item.content.trim()) {
    const content = item.content.trim();
    return content.length > 72 ? `${content.slice(0, 72)}...` : content;
  }

  if (typeof item.description === 'string' && item.description.trim()) {
    const description = item.description.trim();
    return description.length > 72 ? `${description.slice(0, 72)}...` : description;
  }

  return fallback;
};

const getTargetPreviewLabel = async (report) => {
  const TargetModel = getReportTargetModel(report.reportTargetType);
  if (!TargetModel) {
    return `${report.reportTargetType} #${String(report.reportTargetId).slice(-6)}`;
  }

  const target = await TargetModel.findById(report.reportTargetId).lean();
  if (!target) {
    return `${report.reportTargetType} #${String(report.reportTargetId).slice(-6)}`;
  }

  return getContentPreview(target, `${report.reportTargetType} #${String(report.reportTargetId).slice(-6)}`);
};

const getDashboard = async (_req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    const [
      totalUsers,
      activeUsers,
      newUsersToday,
      totalPosts,
      reportedPosts,
      hiddenPosts,
      totalRecipes,
      pendingRecipes,
      hiddenRecipes,
      openReports,
      openReportsToday,
      hiddenComments,
      hiddenRatings,
      recentHandledReports,
      recentPendingReports,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ warningCount: { $lt: BLOCKED_USER_WARNING_THRESHOLD } }),
      User.countDocuments({ createdAt: { $gte: startOfDay } }),
      Post.countDocuments(withNotSoftDeleted({})),
      Post.countDocuments(withNotSoftDeleted({ reportCount: { $gt: 0 } })),
      Post.countDocuments(withNotSoftDeleted({ contentStatus: 'hidden' })),
      Recipe.countDocuments(withNotSoftDeleted({})),
      Recipe.countDocuments(withNotSoftDeleted({ $or: [{ isPublic: false }, { contentStatus: 'hidden' }] })),
      Recipe.countDocuments(withNotSoftDeleted({ contentStatus: 'hidden' })),
      Report.countDocuments({ reportStatus: 'pending' }),
      Report.countDocuments({ reportStatus: 'pending', createdAt: { $gte: startOfDay } }),
      Comment.countDocuments({ contentStatus: 'hidden' }),
      RecipeRating.countDocuments({ contentStatus: 'hidden' }),
      Report.find({ reportStatus: { $in: ['resolved', 'rejected'] } })
        .sort({ handledAt: -1, createdAt: -1 })
        .limit(5)
        .populate('handledBy', 'username name displayName avatarUrl')
        .populate('reporter', 'username name displayName avatarUrl')
        .populate('reportedUser', 'username name displayName avatarUrl warningCount')
        .lean(),
      Report.find({ reportStatus: 'pending' })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('reporter', 'username name displayName avatarUrl')
        .populate('reportedUser', 'username name displayName avatarUrl warningCount')
        .lean(),
    ]);

    const hiddenModerationItems = hiddenPosts + hiddenRecipes + hiddenComments + hiddenRatings;

    const recentActivity = await Promise.all(
      recentHandledReports.map(async (report) => ({
        actor: getDisplayName(report.handledBy),
        action: report.adminAction === 'hide' ? 'Ẩn nội dung' : report.adminAction === 'delete' ? 'Xoá nội dung' : 'Bỏ qua báo cáo',
        target: await getTargetPreviewLabel(report),
        status: report.reportStatus,
        time: formatDateTime(report.handledAt || report.updatedAt || report.createdAt),
      })),
    );

    const incomingReports = await Promise.all(
      recentPendingReports.map(async (report) => ({
        actor: getDisplayName(report.reporter),
        action: report.reportReason,
        target: await getTargetPreviewLabel(report),
        status: report.reportStatus,
        time: formatDateTime(report.createdAt),
      })),
    );

    return res.json({
      stats: {
        activeUsers,
        totalUsers,
        totalPosts,
        reportedPosts,
        totalRecipes,
        pendingRecipes,
        openReports,
        moderationTasks: openReports + hiddenModerationItems,
      },
      trends: {
        activeUsers: `${newUsersToday} người dùng mới hôm nay`,
        pendingRecipes: `${pendingRecipes} công thức chờ xử lý`,
        openReports: `${openReportsToday} báo cáo mới hôm nay`,
        moderationTasks: `${hiddenModerationItems} mục đang bị ẩn`,
      },
      recentActivity,
      incomingReports,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Không thể tải dashboard admin.', error: error.message });
  }
};

const listUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', role = '' } = req.query;
    const { safePage, safeLimit, skip } = normalizePagination(page, limit);
    const query = String(search || '').trim();

    const filter = {};
    if (role && ['user', 'admin'].includes(role)) {
      filter.role = role;
    }

    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { username: { $regex: escapedQuery, $options: 'i' } },
        { displayName: { $regex: escapedQuery, $options: 'i' } },
        { name: { $regex: escapedQuery, $options: 'i' } },
        { email: { $regex: escapedQuery, $options: 'i' } },
      ];
    }

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
    ]);

    const items = users.map((user) => ({
      _id: String(user._id),
      name: getDisplayName(user),
      username: user.username || '',
      email: user.email,
      role: user.role === 'admin' ? 'admin' : 'user',
      status: getUserStatus(user),
      warningCount: Number(user.warningCount || 0),
      avatarUrl: user.avatarUrl || '',
      joinedAt: user.createdAt || null,
      updatedAt: user.updatedAt || null,
    }));

    return res.json({
      items,
      total,
      page: safePage,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Không thể tải danh sách người dùng.', error: error.message });
  }
};

const listPosts = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const { safePage, safeLimit, skip } = normalizePagination(page, limit);
    const query = String(search || '').trim();

    const filter = {};
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matchingUsers = await User.find({
        $or: [
          { username: { $regex: escapedQuery, $options: 'i' } },
          { displayName: { $regex: escapedQuery, $options: 'i' } },
          { name: { $regex: escapedQuery, $options: 'i' } },
          { email: { $regex: escapedQuery, $options: 'i' } },
        ],
      })
        .select('_id')
        .lean();

      const matchingAuthorIds = matchingUsers.map((user) => user._id);
      filter.$or = [
        { content: { $regex: escapedQuery, $options: 'i' } },
      ];

      if (matchingAuthorIds.length > 0) {
        filter.$or.push({ authorId: { $in: matchingAuthorIds } });
      }
    }

    const [total, posts] = await Promise.all([
      Post.countDocuments(withNotSoftDeleted(filter)),
      Post.find(withNotSoftDeleted(filter))
        .sort({ reportCount: -1, updatedAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate('authorId', 'uid displayName name username avatarUrl email warningCount role')
        .lean(),
    ]);

    const items = posts.map((post) => {
      const author = post.authorId || {};
      const content = typeof post.content === 'string' ? post.content.trim() : '';
      return {
        _id: String(post._id),
        caption: content.length > 96 ? `${content.slice(0, 96)}...` : content,
        content,
        author: `@${author.username || author.displayName || author.name || 'unknown'}`,
        authorName: getDisplayName(author),
        authorId: author._id ? String(author._id) : '',
        interactions: `${Number(post.likeCount || 0).toLocaleString('vi-VN')} lượt thích`,
        status: getContentStatus(post),
        reportedAt: post.updatedAt || post.createdAt || null,
        updatedAt: post.updatedAt || null,
        createdAt: post.createdAt || null,
        reportCount: Number(post.reportCount || 0),
        likeCount: Number(post.likeCount || 0),
        commentCount: Number(post.commentCount || 0),
        viewCount: Number(post.viewCount || 0),
      };
    });

    return res.json({
      items,
      total,
      page: safePage,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Không thể tải danh sách bài đăng.', error: error.message });
  }
};

const listRecipes = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', visibility = '', status = '', sort = 'updated_desc' } = req.query;
    const { safePage, safeLimit, skip } = normalizePagination(page, limit);
    const query = String(search || '').trim();

    const filter = {};
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matchingUsers = await User.find({
        $or: [
          { username: { $regex: escapedQuery, $options: 'i' } },
          { displayName: { $regex: escapedQuery, $options: 'i' } },
          { name: { $regex: escapedQuery, $options: 'i' } },
          { email: { $regex: escapedQuery, $options: 'i' } },
        ],
      })
        .select('_id')
        .lean();

      const matchingAuthorIds = matchingUsers.map((user) => user._id);
      filter.$or = [
        { title: { $regex: escapedQuery, $options: 'i' } },
        { description: { $regex: escapedQuery, $options: 'i' } },
      ];

      if (matchingAuthorIds.length > 0) {
        filter.$or.push({ authorId: { $in: matchingAuthorIds } });
      }
    }

    if (visibility === 'public') {
      filter.isPublic = true;
    } else if (visibility === 'private') {
      filter.isPublic = false;
    }

    if (status === 'approved') {
      filter.contentStatus = 'active';
      filter.isPublic = true;
      filter.reportCount = { $in: [0, null] };
    } else if (status === 'pending') {
      filter.contentStatus = 'active';
      filter.isPublic = false;
    } else if (status === 'reported') {
      filter.reportCount = { $gt: 0 };
    } else if (status === 'hidden') {
      filter.contentStatus = 'hidden';
    }

    let sortObj = { updatedAt: -1 };
    switch (sort) {
      case 'updated_asc':
        sortObj = { updatedAt: 1 };
        break;
      case 'updated_desc':
        sortObj = { updatedAt: -1 };
        break;
      case 'views_desc':
        sortObj = { viewCount: -1 };
        break;
      case 'views_asc':
        sortObj = { viewCount: 1 };
        break;
      case 'rating_desc':
        sortObj = { averageRating: -1, ratingCount: -1 };
        break;
      case 'rating_asc':
        sortObj = { averageRating: 1, ratingCount: -1 };
        break;
      case 'reports_desc':
        sortObj = { reportCount: -1, updatedAt: -1 };
        break;
      default:
        sortObj = { updatedAt: -1 };
    }

    const [total, recipes] = await Promise.all([
      Recipe.countDocuments(withNotSoftDeleted(filter)),
      Recipe.find(withNotSoftDeleted(filter))
        .sort(sortObj)
        .skip(skip)
        .limit(safeLimit)
        .populate('authorId', 'uid displayName name username avatarUrl email warningCount role')
        .lean(),
    ]);

    const items = recipes.map((recipe) => {
      const author = recipe.authorId || {};
      return {
        _id: String(recipe._id),
        title: recipe.title || 'Không có tiêu đề',
        description: recipe.description || '',
        author: `@${author.username || author.displayName || author.name || 'unknown'}`,
        authorName: getDisplayName(author),
        authorId: author._id ? String(author._id) : '',
        views: Number(recipe.viewCount || 0),
        status: getContentStatus(recipe),
        updatedAt: recipe.updatedAt || recipe.createdAt || null,
        createdAt: recipe.createdAt || null,
        reportCount: Number(recipe.reportCount || 0),
        ratingCount: Number(recipe.ratingCount || 0),
        averageRating: Number(recipe.averageRating || 0),
        isPublic: Boolean(recipe.isPublic),
        publishedAt: recipe.publishedAt || null,
      };
    });

    return res.json({
      items,
      total,
      page: safePage,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Không thể tải danh sách công thức.', error: error.message });
  }
};

const handleUserAction = async (req, res) => {
  try {
    const { userId } = req.params;
    const { action } = req.body;
    
    if (!['block', 'unblock'].includes(action)) {
      return res.status(400).json({ message: 'Action không hợp lệ.' });
    }

    const userToAction = await User.findById(userId);
    if (!userToAction) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
    }

    const adminId = String(req.user.id || req.user._id);
    if (String(userToAction._id) === adminId) {
      return res.status(400).json({ message: 'Bạn không thể tự khóa/mở khóa chính mình.' });
    }

    if (userToAction.role === 'admin') {
      return res.status(403).json({ message: 'Không thể thao tác trên tài khoản Admin khác.' });
    }

    if (action === 'block') {
      userToAction.status = 'blocked';
    } else {
      userToAction.status = 'active';
    }

    await userToAction.save();

    return res.json({ message: `Tài khoản đã được ${action === 'block' ? 'khóa' : 'mở khóa'} thành công.` });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server.', error: error.message });
  }
};

const handleRecipeAction = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const { action } = req.body;

    if (!['hide', 'restore', 'delete'].includes(action)) {
      return res.status(400).json({ message: 'Action không hợp lệ.' });
    }

    const recipe = await Recipe.findById(recipeId);
    if (!recipe) {
      return res.status(404).json({ message: 'Không tìm thấy công thức.' });
    }

    if (action === 'hide') {
      recipe.contentStatus = 'hidden';
    } else if (action === 'restore') {
      recipe.contentStatus = 'active';
      recipe.isDeleted = false;
      recipe.isPublic = true;
    } else if (action === 'delete') {
      recipe.contentStatus = 'deleted';
      recipe.isDeleted = true;
      recipe.isPublic = false;
    }

    await recipe.save();

    try {
      if ((action === 'hide' || action === 'delete') && recipe.authorId) {
        await notifySystem({
          recipient: recipe.authorId,
          title: 'Cảnh báo hệ thống',
          message: `Công thức của bạn đã bị ${action === 'hide' ? 'ẩn' : 'xóa'} khỏi hệ thống do vi phạm chính sách của CooKink.`,
          targetType: 'recipe',
          targetId: recipe._id,
        });
      }
    } catch (err) {
      console.error('Lỗi gửi notification (admin recipe action):', err);
    }

    return res.json({ message: 'Thao tác thành công.' });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server.', error: error.message });
  }
};

const handlePostAction = async (req, res) => {
  try {
    const { postId } = req.params;
    const { action } = req.body;

    if (!['hide', 'restore', 'delete'].includes(action)) {
      return res.status(400).json({ message: 'Action không hợp lệ.' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Không tìm thấy bài đăng.' });
    }

    if (action === 'hide') {
      post.contentStatus = 'hidden';
    } else if (action === 'restore') {
      post.contentStatus = 'active';
      post.isDeleted = false;
      post.isPublic = true;
    } else if (action === 'delete') {
      post.contentStatus = 'deleted';
      post.isDeleted = true;
      post.isPublic = false;
    }

    await post.save();

    try {
      if ((action === 'hide' || action === 'delete') && post.authorId) {
        await notifySystem({
          recipient: post.authorId,
          title: 'Cảnh báo hệ thống',
          message: `Bài viết của bạn đã bị ${action === 'hide' ? 'ẩn' : 'xóa'} khỏi hệ thống do vi phạm chính sách của CooKink.`,
          targetType: 'post',
          targetId: post._id,
        });
      }
    } catch (err) {
      console.error('Lỗi gửi notification (admin post action):', err);
    }

    return res.json({ message: 'Thao tác thành công.' });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server.', error: error.message });
  }
};

module.exports = {
  getDashboard,
  listUsers,
  listPosts,
  listRecipes,
  handleUserAction,
  handleRecipeAction,
  handlePostAction,
};
