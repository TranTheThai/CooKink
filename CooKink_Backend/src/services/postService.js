const mongoose = require('mongoose');
const Post = require('../models/Post');
const Recipe = require('../models/Recipe');

const createPost = async (authorId, content, recipeIds = []) => {
  if (!authorId || !content) {
    throw new Error('Missing parameters');
  }

  const cleanRecipeIds = Array.isArray(recipeIds)
    ? recipeIds.filter(Boolean)
    : [];

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    if (cleanRecipeIds.length > 0) {
      const recipes = await Recipe.find({
        _id: { $in: cleanRecipeIds },
        authorId,
      }).session(session);

      if (recipes.length !== cleanRecipeIds.length) {
        throw new Error('Recipe ownership mismatch');
      }

      await Recipe.updateMany(
        { _id: { $in: cleanRecipeIds } },
        {
          $set: { isPublic: true },
          $setOnInsert: { publishedAt: new Date() },
        },
        { session }
      );

      await Recipe.updateMany(
        { _id: { $in: cleanRecipeIds }, publishedAt: null },
        { $set: { publishedAt: new Date() } },
        { session }
      );
    }

    const post = await Post.create(
      [
        {
          authorId,
          content,
          recipeIds: cleanRecipeIds,
          isPublic: true,
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return post[0];
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = { createPost };
