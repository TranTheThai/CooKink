const mongoose = require('mongoose');
const Post = require('../models/Post');
const {
  toggleLikeWithOptionalSession,
} = require('./likeService');
const { canViewPost } = require('./postVisibilityService');

const isTransactionNotSupportedError = (error) => {
  const message = String(error?.message || '').toLowerCase();
  return (
    message.includes('transaction numbers are only allowed on a replica set member or mongos') ||
    message.includes('replica set') ||
    message.includes('mongos')
  );
};

const togglePostLikeWithOptionalSession = async ({ userId, postId, session = null }) => {
  const postQuery = Post.findById(postId);
  if (session) postQuery.session(session);
  const post = await postQuery;
  if (!post || post.isDeleted || post.contentStatus === 'deleted' || !(await canViewPost(post, userId))) {
    throw new Error('Post not found');
  }

  const result = await toggleLikeWithOptionalSession({
    targetType: 'post',
    targetId: postId,
    userId,
    session,
  });

  const likeDelta = result.changed ? (result.liked ? 1 : -1) : 0;
  if (likeDelta !== 0) {
    const updateFilter = result.liked ? { _id: postId } : { _id: postId, likeCount: { $gt: 0 } };
    const incLikeQuery = Post.updateOne(updateFilter, { $inc: { likeCount: likeDelta } });
    if (session) incLikeQuery.session(session);
    await incLikeQuery;
  }

  const updatedQuery = Post.findById(postId).select('likeCount');
  if (session) updatedQuery.session(session);
  const updated = await updatedQuery;
  return {
    liked: result.liked,
    likeCount: Number(updated?.likeCount || result.likeCount || 0),
  };
};

const { notifyPostLiked } = require('./notification.service');

const togglePostLike = async (userId, postId) => {
  if (!userId || !postId) {
    throw new Error('Missing parameters');
  }

  const session = await mongoose.startSession();
  let hasTransaction = false;
  let result;

  try {
    session.startTransaction();
    hasTransaction = true;

    result = await togglePostLikeWithOptionalSession({ userId, postId, session });
    await session.commitTransaction();
  } catch (error) {
    if (hasTransaction) {
      try {
        await session.abortTransaction();
      } catch (_abortError) {
        // Ignore abort error to preserve original error handling.
      }
    }

    if (isTransactionNotSupportedError(error)) {
      result = await togglePostLikeWithOptionalSession({ userId, postId, session: null });
    } else {
      throw error;
    }
  } finally {
    session.endSession();
  }

  // Send notification if it was a NEW like
  if (result && result.liked) {
    try {
      // Need post and sender info
      const post = await Post.findById(postId).select('authorId isPublic visibility isDeleted contentStatus').lean();
      if (post && !post.isDeleted && post.contentStatus !== 'deleted') {
        await notifyPostLiked({
          post,
          like: null, // entityId = null as requested if no like._id available here
          sender: { _id: userId }
        });
      }
    } catch (notifError) {
      console.error('[Notification] Error sending notifyPostLiked:', notifError);
    }
  }

  return result;
};

module.exports = { togglePostLike };
