const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reportTargetType: {
      type: String,
      enum: ['post', 'recipe', 'comment', 'rating'],
      required: true,
      index: true,
    },
    reportTargetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reportReason: {
      type: String,
      enum: [
        'spam',
        'sensitive_content',
        'harassment',
        'violence_or_hate',
        'false_information',
        'dangerous_food_info',
        'intellectual_property',
        'other',
      ],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    reportStatus: {
      type: String,
      enum: ['pending', 'resolved', 'rejected'],
      default: 'pending',
      index: true,
    },
    adminAction: {
      type: String,
      enum: ['none', 'hide', 'delete'],
      default: 'none',
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    handledAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

reportSchema.index({ reportTargetType: 1, reportTargetId: 1, reporter: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);
