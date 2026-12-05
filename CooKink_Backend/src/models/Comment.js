const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: { type: String, required: true },
    status: {
      type: String,
      enum: ['active', 'deleted'],
      default: 'active',
    },
    parentCommentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',
      default: null,
      index: true,
    },
    rootCommentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',
      default: null,
      index: true,
    },
    replyToUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    likeCount: { type: Number, default: 0 },
    replyCount: { type: Number, default: 0 },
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

commentSchema.index({ postId: 1, parentCommentId: 1, createdAt: -1 });
commentSchema.index({ rootCommentId: 1, createdAt: 1 });
commentSchema.index({ postId: 1, parentCommentId: 1, createdAt: -1, _id: -1 });

module.exports = mongoose.model('Comment', commentSchema);
