const Notification = require("../models/Notification");
const User = require("../models/User");
const { sendToUser } = require("../sockets");
const mongoose = require("mongoose");
const { Expo } = require("expo-server-sdk");

let expo = new Expo();

/**
 * Hàm lõi để tạo thông báo và emit qua Socket.
 * Không gọi trực tiếp Notification.create từ bên ngoài.
 */
const createNotification = async (payload) => {
  try {
    // Prevent self-notification (except SYSTEM which might have sender = null)
    if (payload.sender && String(payload.recipient) === String(payload.sender)) {
      return null;
    }

    const notification = new Notification(payload);
    await notification.save();

    // Populate sender info for real-time emit
    const populatedNotification = await Notification.findById(notification._id)
      .populate("sender", "displayName name avatar avatarUrl username")
      .lean();

    // Emit over socket
    if (populatedNotification) {
      sendToUser(payload.recipient, "new_notification", populatedNotification);
      
      // Dispatch Expo Push Notification
      try {
        const recipientUser = await User.findById(payload.recipient).select("expoPushTokens notificationSettings");
        
        // Check pushEnabled
        const isPushEnabled = recipientUser?.notificationSettings?.pushEnabled !== false;

        if (isPushEnabled && recipientUser && recipientUser.expoPushTokens && recipientUser.expoPushTokens.length > 0) {
          let messages = [];
          
          let title = "Thông báo mới";
          let body = "Bạn có một thông báo mới trên CooKink.";
          
          const senderName = populatedNotification.sender?.displayName || populatedNotification.sender?.name || "Một người dùng";
          
          if (payload.type === "LIKE_POST") body = `${senderName} đã thích bài viết của bạn.`;
          else if (payload.type === "COMMENT_POST") body = `${senderName} đã bình luận: "${payload.metadata?.excerpt || ""}"`;
          else if (payload.type === "REPLY_COMMENT") body = `${senderName} đã trả lời bình luận của bạn.`;
          else if (payload.type === "FOLLOW_USER") body = `${senderName} đã bắt đầu theo dõi bạn.`;
          else if (payload.type === "RATING_RECIPE") body = `${senderName} đã đánh giá công thức của bạn ${payload.metadata?.ratingValue} sao.`;
          else if (payload.type === "REPLY_RATING") body = `${senderName} đã phản hồi đánh giá của bạn.`;
          else if (payload.type === "SYSTEM") {
            title = payload.metadata?.systemTitle || title;
            body = payload.metadata?.systemMessage || body;
          }

          for (let pushToken of recipientUser.expoPushTokens) {
            if (!Expo.isExpoPushToken(pushToken)) {
              console.error(`Push token ${pushToken} is not a valid Expo push token`);
              continue;
            }

            messages.push({
              to: pushToken,
              sound: "default",
              title,
              body,
              data: {
                notificationId: populatedNotification._id,
                type: populatedNotification.type,
                targetType: populatedNotification.targetType,
                targetId: populatedNotification.targetId,
              },
            });
          }

          if (messages.length > 0) {
            let chunks = expo.chunkPushNotifications(messages);
            (async () => {
              for (let chunk of chunks) {
                try {
                  await expo.sendPushNotificationsAsync(chunk);
                } catch (error) {
                  console.error("Error sending chunk of push notifications:", error);
                }
              }
            })();
          }
        }
      } catch (pushErr) {
        console.error("Error setting up push notifications:", pushErr);
      }
    }

    return populatedNotification;
  } catch (error) {
    console.error("Error creating notification:", error);
    return null;
  }
};

const notifyPostLiked = async ({ post, like, sender }) => {
  // Deduplication check
  const exists = await Notification.exists({
    recipient: post.authorId,
    sender: sender._id,
    type: "LIKE_POST",
    targetType: "post",
    targetId: post._id,
  });

  if (exists) return null;

  return createNotification({
    recipient: post.authorId,
    sender: sender._id,
    type: "LIKE_POST",
    targetType: "post",
    targetId: post._id,
    entityType: "like",
    entityId: like?._id || null,
    metadata: {},
  });
};

const notifyPostCommented = async ({ post, comment, sender }) => {
  // Excerpt snapshot max 120 chars, plain text (assumes comment.content is plain or stripped)
  const excerpt = comment.content?.substring(0, 120) || "";

  return createNotification({
    recipient: post.authorId,
    sender: sender._id,
    type: "COMMENT_POST",
    targetType: "post",
    targetId: post._id,
    entityType: "comment",
    entityId: comment._id,
    metadata: {
      excerpt,
    },
  });
};

const notifyCommentReplied = async ({ post, parentComment, replyComment, sender }) => {
  const excerpt = replyComment.content?.substring(0, 120) || "";

  return createNotification({
    recipient: parentComment.userId || parentComment.authorId,
    sender: sender._id,
    type: "REPLY_COMMENT",
    targetType: "post",
    targetId: post._id,
    entityType: "comment",
    entityId: replyComment._id,
    parentEntityType: "comment",
    parentEntityId: parentComment._id,
    metadata: {
      excerpt,
    },
  });
};

const notifyRecipeRated = async ({ recipe, rating, sender, isNewRating }) => {
  // Only notify on first rating
  if (!isNewRating) return null;

  return createNotification({
    recipient: recipe.authorId,
    sender: sender._id,
    type: "RATING_RECIPE",
    targetType: "recipe",
    targetId: recipe._id,
    entityType: "rating",
    entityId: rating._id,
    metadata: {
      recipeTitle: recipe.title,
      ratingValue: rating.value || rating.rating,
    },
  });
};

const notifyRatingReplied = async ({ recipe, rating, reply, sender }) => {
  const excerpt = reply.content?.substring(0, 120) || "";

  return createNotification({
    recipient: reply.replyToUserId || rating.userId || rating.authorId,
    sender: sender._id,
    type: "REPLY_RATING",
    targetType: "recipe",
    targetId: recipe._id,
    entityType: reply._id && String(reply._id) !== String(rating._id) ? "rating_reply" : "rating",
    entityId: reply._id || rating._id,
    parentEntityType: "rating",
    parentEntityId: rating._id,
    metadata: {
      recipeTitle: recipe.title,
      excerpt,
    },
  });
};

const notifyUserFollowed = async ({ followedUserId, follow, sender }) => {
  // Deduplication check
  const exists = await Notification.exists({
    recipient: followedUserId,
    sender: sender._id,
    type: "FOLLOW_USER",
  });

  if (exists) return null;

  return createNotification({
    recipient: followedUserId,
    sender: sender._id,
    type: "FOLLOW_USER",
    targetType: "user",
    targetId: sender._id, // Trỏ về trang cá nhân của người vừa follow
    entityType: "follow",
    entityId: follow?._id || null,
    metadata: {},
  });
};

const notifySystem = async ({ recipient, title, message, targetType = "system", targetId = null }) => {
  return createNotification({
    recipient,
    sender: null,
    type: "SYSTEM",
    targetType,
    targetId,
    entityType: "system",
    metadata: {
      systemTitle: title,
      systemMessage: message,
    },
  });
};

module.exports = {
  createNotification,
  notifyPostLiked,
  notifyPostCommented,
  notifyCommentReplied,
  notifyRecipeRated,
  notifyRatingReplied,
  notifyUserFollowed,
  notifySystem,
};
