const mongoose = require('mongoose');

const recipeRatingSchema = new mongoose.Schema(
  {
    recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    content: { type: String },
  },
  { timestamps: true }
);

recipeRatingSchema.index({ recipeId: 1, userId: 1 }, { unique: true });
recipeRatingSchema.index({ recipeId: 1, createdAt: -1 });

module.exports = mongoose.model('RecipeRating', recipeRatingSchema);
