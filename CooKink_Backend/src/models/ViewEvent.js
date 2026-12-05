const mongoose = require('mongoose');

const viewEventSchema = new mongoose.Schema(
  {
    targetType: { type: String, enum: ['post', 'recipe'], required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    viewerKey: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

viewEventSchema.index({ targetType: 1, targetId: 1, viewerKey: 1 }, { unique: true });
viewEventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('ViewEvent', viewEventSchema);
