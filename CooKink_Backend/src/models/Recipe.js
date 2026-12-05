const mongoose = require('mongoose');

const ingredientItemSchema = new mongoose.Schema(
  {
    id: { type: String },
    type: { type: String, enum: ['section', 'ingredient'], required: true },
    title: { type: String },
    rawText: { type: String },
    amount: { type: Number, default: null },
    amountText: { type: String },
    unit: { type: String },
    ingredientName: { type: String },
    parsed: { type: Boolean, default: false },
    order: { type: Number },
  },
  { _id: false }
);

const stepSchema = new mongoose.Schema(
  {
    order: { type: Number },
    text: { type: String },
    stepImages: [{ type: String }],
  },
  { _id: false }
);

const removeLegacyPrepTime = (_doc, ret) => {
  delete ret.prepTimeMin;
  return ret;
};

const recipeSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String },
    coverImageUrl: { type: String },
    images: [{ type: String }],
    servings: {
      type: new mongoose.Schema(
        {
          rawText: { type: String },
          amount: { type: Number },
          unit: { type: String },
        },
        { _id: false }
      ),
      default: null,
    },
    cookTimeMin: { type: Number },
    ingredientItems: [ingredientItemSchema],
    steps: [stepSchema],
    tags: [{ type: String }],
    isPublic: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date },
    saveCount: { type: Number },
    averageRating: { type: Number },
    ratingCount: { type: Number },
    viewCount: { type: Number, default: 0 },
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
    shortId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        index: true,
      },
    ],
    categorySource: {
      type: String,
      enum: ['user', 'ai', 'none'],
      default: 'none',
    },
    categoryAutoClassifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: removeLegacyPrepTime },
    toObject: { transform: removeLegacyPrepTime },
  }
);

recipeSchema.index({ isPublic: 1, publishedAt: -1 });
recipeSchema.index({ authorId: 1, isPublic: 1, updatedAt: -1 });
recipeSchema.index({ createdAt: -1, _id: -1 });
recipeSchema.index({ authorId: 1, createdAt: -1, _id: -1 });

module.exports = mongoose.model('Recipe', recipeSchema);
