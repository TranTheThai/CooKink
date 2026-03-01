const Comment = require('../models/RecipeComment');
const Recipe = require('../models/Recipe');
const User = require('../models/User');
const commentService = require('../services/commentService');

const listRecipeComments = async (req, res) => {
  const { id } = req.params;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const skip = (page - 1) * limit;

  const recipe = await Recipe.findById(id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (
    !recipe.isPublic &&
    (!req.user || String(recipe.authorId) != String(req.user.id))
  ) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const [total, comments] = await Promise.all([
    Comment.countDocuments({ recipe: id }),
    Comment.find({ recipe: id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  const userIds = [...new Set(comments.map((item) => String(item.user)).filter(Boolean))];
  const users = await User.find({ _id: { $in: userIds } })
    .select('name avatarUrl')
    .lean();
  const userMap = new Map(users.map((user) => [String(user._id), user]));

  const data = comments.map((comment) => ({
    ...comment,
    user: userMap.get(String(comment.user)) || null,
  }));

  res.status(200).json({
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

const createRecipeComment = async (req, res) => {
  const { id } = req.params;
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Missing text' });

  const recipe = await Recipe.findById(id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (
    !recipe.isPublic &&
    (!req.user || String(recipe.authorId) != String(req.user.id))
  ) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const comment = await Comment.create({
    recipe: id,
    user: req.user.id,
    text,
  });

  const user = await User.findById(req.user.id)
    .select('name avatarUrl')
    .lean();

  res.status(201).json({
    ...comment.toObject(),
    user,
  });
};

const createComment = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.body.postId;
    const content = String(req.body.content || '').trim();
    const parentCommentId = req.body.parentCommentId || null;

    if (!postId) return res.status(400).json({ message: 'Missing postId' });
    if (!content) return res.status(400).json({ message: 'Missing content' });

    const comment = await commentService.createComment(
      postId,
      req.user.id,
      content,
      parentCommentId
    );

    res.status(201).json(comment);
  } catch (error) {
    if (error.message === 'Parent comment not found') {
      return res.status(404).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const toggleLike = async (req, res) => {
  try {
    const commentId = req.params.commentId || req.params.id || req.body.commentId;
    if (!commentId) return res.status(400).json({ message: 'Missing commentId' });

    const result = await commentService.toggleLike(commentId, req.user.id);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getPostComments = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.query.postId;
    if (!postId) return res.status(400).json({ message: 'Missing postId' });

    const data = await commentService.getPostComments(
      postId,
      req.query.page,
      req.query.limit,
      req.user?.id || null
    );
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getThread = async (req, res) => {
  try {
    const rootCommentId = req.params.rootCommentId || req.params.id || req.query.rootCommentId;
    if (!rootCommentId) return res.status(400).json({ message: 'Missing rootCommentId' });

    const comments = await commentService.getThread(rootCommentId, req.user?.id || null);
    res.status(200).json({ data: comments });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  listRecipeComments,
  createRecipeComment,
  createComment,
  toggleLike,
  getPostComments,
  getThread,
};
