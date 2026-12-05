const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    type: {
      type: String,
      enum: [
        "LIKE_POST",
        "COMMENT_POST",
        "RATING_RECIPE",
        "REPLY_COMMENT",
        "REPLY_RATING",
        "FOLLOW_USER",
        "NEW_MESSAGE",
        "SYSTEM",
      ],
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ["recipe", "post", "comment", "rating", "user", "system", "message"],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    entityType: {
      type: String,
      enum: ["like", "comment", "rating", "rating_reply", "follow", "recipe", "post", "user", "system", "message"],
      default: null,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    parentEntityType: {
      type: String,
      enum: ["comment", "rating", null],
      default: null,
    },
    parentEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    metadata: {
      recipeTitle: String,
      postTitle: String,
      ratingValue: Number,
      systemTitle: String,
      systemMessage: String,
      excerpt: String,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
