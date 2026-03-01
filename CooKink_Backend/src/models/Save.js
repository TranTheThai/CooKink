const mongoose = require('mongoose');

const saveSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: { type: String, enum: ['post', 'recipe'], required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  },
  { timestamps: true }
);

saveSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
saveSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Save', saveSchema);
