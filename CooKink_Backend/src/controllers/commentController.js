const Comment = require('../models/Comment');
const Recipe = require('../models/Recipe');
const User = require('../models/User');

const listRecipeComments = async (req, res) => {
  const { id } = req.params;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const skip = (page - 1) * limit;

  const recipe = await Recipe.findById(id);
  if (!recipe) return res.status(404).json({ message: 'Not found' });
  if (!recipe.isPublic && (!req.user || String(recipe.owner) != String(req.user.id))) {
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
  if (!recipe.isPublic && (!req.user || String(recipe.owner) != String(req.user.id))) {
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

module.exports = { listRecipeComments, createRecipeComment };
