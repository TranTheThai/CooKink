const Post = require('../models/Post');
const Recipe = require('../models/Recipe');
const Comment = require('../models/Comment');
const RecipeRating = require('../models/RecipeRating');
const User = require('../models/User');

const reportTargetModelMap = {
  post: Post,
  recipe: Recipe,
  comment: Comment,
  rating: RecipeRating,
  user: User,
};

const getReportTargetModel = (reportTargetType) => {
  return reportTargetModelMap[reportTargetType] || null;
};

const getTargetOwnerId = (reportTargetType, target) => {
  if (!target) return null;

  if (reportTargetType === 'rating' || reportTargetType === 'comment') {
    return target.userId;
  }
  
  if (reportTargetType === 'user') {
    return target._id;
  }

  return target.authorId;
};

module.exports = {
  reportTargetModelMap,
  getReportTargetModel,
  getTargetOwnerId,
};
