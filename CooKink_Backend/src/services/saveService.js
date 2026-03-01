const mongoose = require('mongoose');
const Save = require('../models/Save');
const Post = require('../models/Post');
const Recipe = require('../models/Recipe');

const toggleSave = async (userId, targetType, targetId) => {
  if (!userId || !targetId) {
    throw new Error('Missing parameters');
  }

  if (!['post', 'recipe'].includes(targetType)) {
    throw new Error('Invalid targetType');
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const Model = targetType === 'post' ? Post : Recipe;
    const target = await Model.findById(targetId).session(session);
    if (!target) {
      throw new Error('Target not found');
    }

    const existing = await Save.findOne({ userId, targetType, targetId }).session(session);
    if (existing) {
      await Save.deleteOne({ _id: existing._id }).session(session);
      await Model.updateOne({ _id: targetId }, { $inc: { saveCount: -1 } }).session(session);
      await session.commitTransaction();
      return { saved: false };
    }

    await Save.create([{ userId, targetType, targetId }], { session });
    await Model.updateOne({ _id: targetId }, { $inc: { saveCount: 1 } }).session(session);
    await session.commitTransaction();
    return { saved: true };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = { toggleSave };
