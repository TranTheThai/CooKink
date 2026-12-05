const mongoose = require('mongoose');

const collectionItemSchema = new mongoose.Schema(
  {
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
      required: true,
      index: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: { type: String, enum: ['recipe', 'post'], required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  },
  { timestamps: true },
);

// Một collection không được chứa trùng cùng một recipe/post.
collectionItemSchema.index({ collectionId: 1, targetType: 1, targetId: 1 }, { unique: true });

// Lấy item trong một collection, mới nhất trước.
collectionItemSchema.index({ collectionId: 1, createdAt: -1 });

// Tìm target này đang nằm trong những collection nào của user.
collectionItemSchema.index({ userId: 1, targetType: 1, targetId: 1 });

// Lấy tất cả item user đã lưu theo loại, nếu cần.
collectionItemSchema.index({ userId: 1, targetType: 1, createdAt: -1 });

module.exports = mongoose.model('CollectionItem', collectionItemSchema);
