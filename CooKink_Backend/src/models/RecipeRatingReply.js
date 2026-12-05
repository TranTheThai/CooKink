const mongoose = require('mongoose');

const recipeRatingReplySchema = new mongoose.Schema(
  {
    recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true, index: true },
    ratingId: { type: mongoose.Schema.Types.ObjectId, ref: 'RecipeRating', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

recipeRatingReplySchema.index({ ratingId: 1, createdAt: 1 });

module.exports = mongoose.model('RecipeRatingReply', recipeRatingReplySchema);
