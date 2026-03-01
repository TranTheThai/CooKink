const mongoose = require('mongoose');
const PostLike = require('../models/PostLike');
const Post = require('../models/Post');

const togglePostLike = async (userId, postId) => {
  if (!userId || !postId) {
    throw new Error('Missing parameters');
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const post = await Post.findById(postId).session(session);
    if (!post) {
      throw new Error('Post not found');
    }

    const existing = await PostLike.findOne({ userId, postId }).session(session);
    if (existing) {
      await PostLike.deleteOne({ _id: existing._id }).session(session);
      await Post.updateOne({ _id: postId }, { $inc: { likeCount: -1 } }).session(session);
      await session.commitTransaction();
      return { liked: false };
    }

    await PostLike.create([{ userId, postId }], { session });
    await Post.updateOne({ _id: postId }, { $inc: { likeCount: 1 } }).session(session);
    await session.commitTransaction();
    return { liked: true };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = { togglePostLike };
