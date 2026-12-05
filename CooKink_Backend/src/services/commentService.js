const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const User = require('../models/User');
const { withActiveOrLegacyContentStatus } = require('../utils/contentStatus');
const {
  toggleLikeWithOptionalSession,
  getLikedTargetIds,
  hasUserLikedTarget,
  deleteLikesByTarget,
} = require('./likeService');
const { canViewPost } = require('./postVisibilityService');
const {
  formatPageResponse,
  normalizePagePagination,
} = require('../utils/pagination');

const USER_SELECT = 'uid displayName name username avatarUrl email bio createdAt updatedAt premium';

const toObjectId = (value) => {
  if (!value || !mongoose.Types.ObjectId.isValid(value)) return null;
  return new mongoose.Types.ObjectId(value);
};

const attachUsersAndLikes = async (comments, currentUserId = null) => {
  if (!Array.isArray(comments) || comments.length === 0) return [];

  const userIds = [...new Set(comments.flatMap((item) => [String(item.userId || ''), String(item.replyToUserId || '')]).filter(Boolean))];
  const [users, likedSet] = await Promise.all([
    userIds.length > 0
      ? User.find({ _id: { $in: userIds } }).select(USER_SELECT).lean()
      : Promise.resolve([]),
    currentUserId
      ? getLikedTargetIds({
          targetType: 'comment',
          targetIds: comments.map((item) => item._id),
          userId: currentUserId,
        })
      : Promise.resolve(new Set()),
  ]);

  const userMap = new Map(users.map((user) => [String(user._id), user]));

  return comments.map((comment) => ({
    ...comment,
    user: userMap.get(String(comment.userId)) || null,
    replyToUserId: userMap.get(String(comment.replyToUserId)) || null,
    liked: likedSet.has(String(comment._id)),
  }));
};

const { notifyPostCommented, notifyCommentReplied } = require('./notification.service');

const createComment = async (postId, userId, content, parentCommentId = null) => {
  const post = await Post.findById(postId);
  if (!post || post.isDeleted || post.contentStatus === 'deleted' || !(await canViewPost(post, userId))) {
    throw new Error('Post not found');
  }

  let rootCommentId = null;
  let parent = null;
  let replyToUserId = null;

  if (parentCommentId) {
    parent = await Comment.findById(parentCommentId);
    if (!parent || parent.status === 'deleted' || String(parent.postId) !== String(postId)) {
      throw new Error('Parent comment not found');
    }

    rootCommentId = parent.rootCommentId ? parent.rootCommentId : parent._id;
    replyToUserId = parent.userId;

    await Comment.updateOne(
      { _id: parentCommentId },
      { $inc: { replyCount: 1 } }
    );
  }

  const comment = await Comment.create({
    postId,
    userId,
    content,
    parentCommentId: parentCommentId || null,
    rootCommentId,
    replyToUserId,
  });
  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

  const user = await User.findById(userId)
    .select(USER_SELECT)
    .lean();

  try {
    if (parentCommentId && parent) {
      await notifyCommentReplied({
        post,
        parentComment: parent,
        replyComment: comment,
        sender: { _id: userId },
      });
    } else {
      await notifyPostCommented({
        post,
        comment,
        sender: { _id: userId },
      });
    }
  } catch (notifError) {
    console.error('[Notification] Error sending comment notification:', notifError);
  }

  return {
    ...comment.toObject(),
    user,
    liked: false,
  };
};

const toggleLike = async (postId, commentId, userId) => {
  const postObjectId = toObjectId(postId);
  const commentObjectId = toObjectId(commentId);
  const userObjectId = toObjectId(userId);
  if (!postObjectId || !commentObjectId || !userObjectId) {
    throw new Error('Comment not found');
  }

  const comment = await Comment.findById(commentObjectId).select('_id postId status likeCount').lean();
  if (!comment || String(comment.postId) !== String(postObjectId)) {
    throw new Error('Comment not found');
  }
  if (comment.status === 'deleted') {
    throw new Error('Comment deleted');
  }

  const post = await Post.findById(postObjectId)
    .select('authorId isPublic visibility isDeleted contentStatus')
    .lean();
  if (!post || post.isDeleted || post.contentStatus === 'deleted' || !(await canViewPost(post, userId))) {
    throw new Error('Comment not found');
  }

  const result = await toggleLikeWithOptionalSession({
    targetType: 'comment',
    targetId: commentObjectId,
    userId: userObjectId,
  });

  if (!result.liked) {
    await Comment.updateOne({ _id: commentObjectId, likeCount: { $gt: 0 } }, { $inc: { likeCount: -1 } });
    const updated = await Comment.findById(commentObjectId).select('likeCount').lean();
    return {
      liked: false,
      likeCount: Number(updated?.likeCount || 0),
      commentId: String(commentObjectId),
    };
  }

  if (result.changed) {
    await Comment.updateOne({ _id: commentObjectId }, { $inc: { likeCount: 1 } });
  }

  const updated = await Comment.findById(commentObjectId).select('likeCount').lean();
  return {
    liked: true,
    likeCount: Number(updated?.likeCount || 0),
    commentId: String(commentObjectId),
  };
};

const deleteComment = async (postId, commentId, userId) => {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new Error('Comment not found');
  if (postId && String(comment.postId) !== String(postId)) throw new Error('Comment not found');
  if (String(comment.userId) !== String(userId)) throw new Error('Forbidden');
  if (comment.status === 'deleted') throw new Error('Comment already deleted');

  const hasReplies = Boolean(await Comment.exists({ parentCommentId: comment._id }));

  if (hasReplies) {
    await Comment.updateOne(
      { _id: comment._id },
      {
        $set: {
          status: 'deleted',
          content: '',
          likeCount: 0,
        },
      },
    );
    await deleteLikesByTarget({ targetType: 'comment', targetId: comment._id });
  } else {
    await Comment.deleteOne({ _id: comment._id });
    await deleteLikesByTarget({ targetType: 'comment', targetId: comment._id });
  }

  if (comment.parentCommentId) {
    await Comment.updateOne(
      { _id: comment.parentCommentId, replyCount: { $gt: 0 } },
      { $inc: { replyCount: -1 } },
    );
  }

  await Post.updateOne(
    { _id: comment.postId, commentCount: { $gt: 0 } },
    { $inc: { commentCount: -1 } },
  );

  return {
    deleted: true,
    mode: hasReplies ? 'soft' : 'hard',
    commentId: String(comment._id),
  };
};

const updateComment = async (postId, commentId, userId, content) => {
  const normalized = String(content || '').trim();
  if (!normalized) throw new Error('Missing content');

  const comment = await Comment.findById(commentId);
  if (!comment) throw new Error('Comment not found');
  if (postId && String(comment.postId) !== String(postId)) throw new Error('Comment not found');
  if (String(comment.userId) !== String(userId)) throw new Error('Forbidden');
  if (comment.status === 'deleted') throw new Error('Comment deleted');

  comment.content = normalized;
  await comment.save();

  const user = await User.findById(comment.userId).select(USER_SELECT).lean();
  const liked = await hasUserLikedTarget({
    targetType: 'comment',
    targetId: comment._id,
    userId,
  });

  return {
    ...comment.toObject(),
    user,
    liked,
  };
};

const getPostComments = async (postId, page = 1, limit = 20, currentUserId = null) => {
  const { page: safePage, limit: safeLimit, skip } = normalizePagePagination({ page, limit });
  const postObjectId = toObjectId(postId);
  if (!postObjectId) {
    return formatPageResponse({
      items: [],
      page: safePage,
      limit: safeLimit,
      total: 0,
    });
  }

  const post = await Post.findById(postObjectId)
    .select('authorId isPublic visibility isDeleted contentStatus')
    .lean();
  if (!post || post.isDeleted || post.contentStatus === 'deleted' || !(await canViewPost(post, currentUserId))) {
    throw new Error('Post not found');
  }

  const topLevelFilter = withActiveOrLegacyContentStatus({
    postId: postObjectId,
    parentCommentId: null,
  });

  const [total, topLevelComments] = await Promise.all([
    Comment.countDocuments(topLevelFilter),
    Comment.find(topLevelFilter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
  ]);

  const topLevelIds = topLevelComments.map((item) => item._id).filter(Boolean);
  const replies =
    topLevelIds.length > 0
      ? await Comment.find({
          ...withActiveOrLegacyContentStatus({
            postId: postObjectId,
            rootCommentId: { $in: topLevelIds },
            parentCommentId: { $ne: null },
          }),
        })
          .sort({ createdAt: 1, _id: 1 })
          .lean()
      : [];

  const comments = await attachUsersAndLikes([...topLevelComments, ...replies], currentUserId);

  return formatPageResponse({
    items: comments,
    page: safePage,
    limit: safeLimit,
    total,
  });
};

const getThread = async (rootCommentId, currentUserId = null) => {
  const rootObjectId = new mongoose.Types.ObjectId(rootCommentId);
  const userObjectId =
    currentUserId && mongoose.Types.ObjectId.isValid(currentUserId)
      ? new mongoose.Types.ObjectId(currentUserId)
      : null;

  const comments = await Comment.aggregate([
    { $match: { rootCommentId: rootObjectId } },
    { $sort: { createdAt: 1 } },
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $addFields: { user: { $arrayElemAt: ['$user', 0] } } },
    {
      $lookup: {
        from: 'users',
        localField: 'replyToUserId',
        foreignField: '_id',
        as: 'replyToUserRaw',
      },
    },
    { $addFields: { replyToUserId: { $arrayElemAt: ['$replyToUserRaw', 0] } } },
    ...(userObjectId
      ? [
          {
            $lookup: {
              from: 'likes',
              let: { commentId: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$targetType', 'comment'] },
                        { $eq: ['$targetId', '$$commentId'] },
                        { $eq: ['$userId', userObjectId] },
                      ],
                    },
                  },
                },
                { $limit: 1 },
              ],
              as: 'likedByMe',
            },
          },
          { $addFields: { liked: { $gt: [{ $size: '$likedByMe' }, 0] } } },
        ]
      : [{ $addFields: { liked: false } }]),
    {
      $project: {
        likedByMe: 0,
        __v: 0,
        user: {
          uid: 1,
          displayName: 1,
          _id: 1,
          name: 1,
          username: 1,
          avatarUrl: 1,
          email: 1,
          bio: 1,
          createdAt: 1,
          updatedAt: 1,
        },
        postId: 1,
        userId: 1,
        content: 1,
        status: 1,
        parentCommentId: 1,
        rootCommentId: 1,
        replyToUserId: {
          uid: 1,
          displayName: 1,
          _id: 1,
          name: 1,
          username: 1,
          avatarUrl: 1,
        },
        likeCount: 1,
        replyCount: 1,
        createdAt: 1,
        updatedAt: 1,
        liked: 1,
      },
    },
  ]);

  return comments;
};

module.exports = {
  createComment,
  toggleLike,
  deleteComment,
  updateComment,
  getPostComments,
  getThread,
};
