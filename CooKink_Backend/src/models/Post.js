const mongoose = require('mongoose');

const RECIPE_LAYOUTS = ['horizontal-grid', 'image-grid', 'featured', 'stack'];
const POST_VISIBILITIES = ['public', 'friends', 'private'];

const postSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true },
    recipeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' }],
    recipeLayout: {
      type: String,
      enum: RECIPE_LAYOUTS,
      default: 'horizontal-grid',
    },
    visibility: {
      type: String,
      enum: POST_VISIBILITIES,
      default: 'public',
      index: true,
    },
    tags: { type: [String], default: [], index: true },
    isPublic: { type: Boolean, default: true, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    likeCount: { type: Number, default: 0 },
    saveCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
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

postSchema.index({ isPublic: 1, createdAt: -1 });
postSchema.index({ visibility: 1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ authorId: 1, createdAt: -1, _id: -1 });

module.exports = mongoose.model('Post', postSchema);
