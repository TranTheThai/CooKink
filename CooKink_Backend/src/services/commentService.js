const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const CommentLike = require('../models/CommentLike');
const User = require('../models/User');

const createComment = async (postId, userId, content, parentCommentId = null) => {
  let rootCommentId = null;

  if (parentCommentId) {
    const parent = await Comment.findById(parentCommentId);
    if (!parent) {
      throw new Error('Parent comment not found');
    }

    rootCommentId = parent.rootCommentId ? parent.rootCommentId : parent._id;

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
  });

  const user = await User.findById(userId)
    .select('name avatarUrl')
    .lean();

  return {
    ...comment.toObject(),
    user,
    liked: false,
  };
};

const toggleLike = async (commentId, userId) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const existing = await CommentLike.findOne({ commentId, userId }).session(session);

    if (existing) {
      await CommentLike.deleteOne({ _id: existing._id }).session(session);
      await Comment.updateOne({ _id: commentId }, { $inc: { likeCount: -1 } }).session(session);
      await session.commitTransaction();
      return { liked: false };
    }

    await CommentLike.create([{ commentId, userId }], { session });
    await Comment.updateOne({ _id: commentId }, { $inc: { likeCount: 1 } }).session(session);
    await session.commitTransaction();
    return { liked: true };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

const getPostComments = async (postId, page = 1, limit = 20, currentUserId = null) => {
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);
  const skip = (safePage - 1) * safeLimit;
  const postObjectId = new mongoose.Types.ObjectId(postId);
  const userObjectId =
    currentUserId && mongoose.Types.ObjectId.isValid(currentUserId)
      ? new mongoose.Types.ObjectId(currentUserId)
      : null;

  const [total, comments] = await Promise.all([
    Comment.countDocuments({ postId: postObjectId, parentCommentId: null }),
    Comment.aggregate([
      { $match: { postId: postObjectId, parentCommentId: null } },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: safeLimit },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $addFields: { user: { $arrayElemAt: ['$user', 0] } } },
      ...(userObjectId
        ? [
            {
              $lookup: {
                from: 'commentlikes',
                let: { commentId: '$_id' },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $and: [
                          { $eq: ['$commentId', '$$commentId'] },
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
            _id: 1,
            name: 1,
            avatarUrl: 1,
          },
          postId: 1,
          userId: 1,
          content: 1,
          status: 1,
          parentCommentId: 1,
          rootCommentId: 1,
          likeCount: 1,
          replyCount: 1,
          createdAt: 1,
          updatedAt: 1,
          liked: 1,
        },
      },
    ]),
  ]);

  return {
    data: comments,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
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
    ...(userObjectId
      ? [
          {
            $lookup: {
              from: 'commentlikes',
              let: { commentId: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$commentId', '$$commentId'] },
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
          _id: 1,
          name: 1,
          avatarUrl: 1,
        },
        postId: 1,
        userId: 1,
        content: 1,
        status: 1,
        parentCommentId: 1,
        rootCommentId: 1,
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
  getPostComments,
  getThread,
};
