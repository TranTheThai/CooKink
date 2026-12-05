const mongoose = require('mongoose');

const viewHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['post', 'recipe'],
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    viewedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

viewHistorySchema.index(
  { userId: 1, targetType: 1, targetId: 1 },
  { unique: true }
);

viewHistorySchema.index({
  userId: 1,
  targetType: 1,
  viewedAt: -1,
  _id: -1,
});

viewHistorySchema.index({
  userId: 1,
  viewedAt: -1,
  _id: -1,
});

module.exports = mongoose.model('ViewHistory', viewHistorySchema);
