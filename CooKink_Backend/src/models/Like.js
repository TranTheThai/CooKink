const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ['post', 'comment', 'rating'],
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

likeSchema.index({ targetType: 1, targetId: 1, userId: 1 }, { unique: true });
likeSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });
likeSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Like', likeSchema);
