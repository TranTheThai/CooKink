const mongoose = require('mongoose');

const recipeRatingSchema = new mongoose.Schema(
  {
    recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, min: 1, max: 5, default: null },
    content: { type: String },
    parentRatingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecipeRating',
      default: null,
      index: true,
    },
    rootRatingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecipeRating',
      default: null,
      index: true,
    },
    replyToUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    likeCount: { type: Number, default: 0 },
    replyCount: { type: Number, default: 0 },
    contentStatus: {
      type: String,
      enum: ['active', 'hidden', 'deleted'],
      default: 'active',
      index: true,
    },
    reportCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

recipeRatingSchema.index(
  { recipeId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { parentRatingId: null } }
);
recipeRatingSchema.index({ recipeId: 1, createdAt: -1 });
recipeRatingSchema.index({ recipeId: 1, createdAt: -1, _id: -1 });
recipeRatingSchema.index({ recipeId: 1, rating: 1, createdAt: -1, _id: -1 });
recipeRatingSchema.index({ recipeId: 1, rootRatingId: 1, createdAt: 1 });
recipeRatingSchema.index({ recipeId: 1, parentRatingId: 1, createdAt: -1 });

module.exports = mongoose.model('RecipeRating', recipeRatingSchema);
