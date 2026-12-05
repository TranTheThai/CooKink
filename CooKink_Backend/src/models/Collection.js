const mongoose = require('mongoose');
const {
  COLLECTION_ICON_KEYS,
  COLLECTION_COLOR_KEYS,
  DEFAULT_COLLECTION_ICON_KEY,
  DEFAULT_COLLECTION_COLOR_KEY,
} = require('../constants/collectionAppearance');

const collectionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    nameKey: { type: String, trim: true, default: null },
    iconKey: {
      type: String,
      trim: true,
      enum: COLLECTION_ICON_KEYS,
      default: DEFAULT_COLLECTION_ICON_KEY,
    },
    colorKey: {
      type: String,
      trim: true,
      enum: COLLECTION_COLOR_KEYS,
      default: DEFAULT_COLLECTION_COLOR_KEY,
    },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    coverImageUrl: { type: String, default: '' },
    itemCount: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false },
    isSystem: { type: Boolean, default: false, index: true },
    isPublic: { type: Boolean, default: false, index: true },
    type: {
      type: String,
      enum: ['recipe', 'post'],
      required: true,
      default: 'recipe',
      index: true,
    },
  },
  { timestamps: true }
);

collectionSchema.index({ userId: 1, type: 1, name: 1 }, { unique: true });
collectionSchema.index({ userId: 1, type: 1, nameKey: 1 });
collectionSchema.index({ userId: 1, type: 1, createdAt: -1 });
collectionSchema.index({ type: 1, isPublic: 1, createdAt: -1 });
collectionSchema.index(
  { userId: 1, type: 1, isDefault: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } }
);

module.exports = mongoose.model('Collection', collectionSchema);
