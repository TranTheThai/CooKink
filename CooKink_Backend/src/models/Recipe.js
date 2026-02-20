const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    servings: { type: String },
    cookTime: { type: String },
    ingredients: [{ type: mongoose.Schema.Types.Mixed }],
    steps: [{ type: mongoose.Schema.Types.Mixed }],
    imageUrl: { type: String },
    gallery: [{ type: String }],
    tags: [{ type: String }],
    notes: { type: String },
    likes: { type: Number, default: 0 },
    cooksnaps: { type: Number, default: 0 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recipe', recipeSchema);
