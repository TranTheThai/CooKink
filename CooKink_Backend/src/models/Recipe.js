const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String },
    quantity: { type: String },
    unit: { type: String },
    note: { type: String },
  },
  { _id: false }
);

const stepSchema = new mongoose.Schema(
  {
    order: { type: Number },
    text: { type: String },
    imageUrl: { type: String },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String },
    coverImageUrl: { type: String },
    images: [{ type: String }],
    servings: { type: Number },
    prepTimeMin: { type: Number },
    cookTimeMin: { type: Number },
    ingredients: [ingredientSchema],
    steps: [stepSchema],
    tags: [{ type: String }],
    isPublic: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date, default: null },
    saveCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

recipeSchema.index({ isPublic: 1, publishedAt: -1 });
recipeSchema.index({ authorId: 1, isPublic: 1, updatedAt: -1 });

module.exports = mongoose.model('Recipe', recipeSchema);
