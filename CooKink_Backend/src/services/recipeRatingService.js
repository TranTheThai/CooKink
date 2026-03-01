const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const RecipeRating = require('../models/RecipeRating');

const upsertRecipeRating = async (userId, recipeId, rating, content) => {
  if (!userId || !recipeId) {
    throw new Error('Missing parameters');
  }

  const numericRating = Number(rating);
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new Error('Invalid rating');
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const recipe = await Recipe.findById(recipeId).session(session);
    if (!recipe) {
      throw new Error('Recipe not found');
    }
    if (!recipe.isPublic) {
      throw new Error('Recipe not public');
    }

    const existing = await RecipeRating.findOne({ userId, recipeId }).session(session);
    const currentCount = Number(recipe.ratingCount || 0);
    const currentAvg = Number(recipe.averageRating || 0);
    let newCount = currentCount;
    let newAvg = currentAvg;

    if (existing) {
      const prevRating = Number(existing.rating || 0);
      existing.rating = numericRating;
      existing.content = content;
      await existing.save({ session });

      if (prevRating !== numericRating && currentCount > 0) {
        newAvg = (currentAvg * currentCount - prevRating + numericRating) / currentCount;
      }
    } else {
      await RecipeRating.create(
        [
          {
            userId,
            recipeId,
            rating: numericRating,
            content,
          },
        ],
        { session }
      );
      newCount = currentCount + 1;
      newAvg = newCount === 0 ? 0 : (currentAvg * currentCount + numericRating) / newCount;
    }

    recipe.ratingCount = newCount;
    recipe.averageRating = newAvg;
    await recipe.save({ session });

    await session.commitTransaction();
    return { rating: numericRating, averageRating: newAvg, ratingCount: newCount };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

const deleteRecipeRating = async (userId, recipeId) => {
  if (!userId || !recipeId) {
    throw new Error('Missing parameters');
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const recipe = await Recipe.findById(recipeId).session(session);
    if (!recipe) {
      throw new Error('Recipe not found');
    }

    const existing = await RecipeRating.findOne({ userId, recipeId }).session(session);
    if (!existing) {
      await session.commitTransaction();
      return { removed: false };
    }

    const currentCount = Number(recipe.ratingCount || 0);
    const currentAvg = Number(recipe.averageRating || 0);
    const newCount = Math.max(currentCount - 1, 0);
    const newAvg =
      newCount === 0 ? 0 : (currentAvg * currentCount - Number(existing.rating || 0)) / newCount;

    await RecipeRating.deleteOne({ _id: existing._id }).session(session);
    recipe.ratingCount = newCount;
    recipe.averageRating = newAvg;
    await recipe.save({ session });

    await session.commitTransaction();
    return { removed: true, averageRating: newAvg, ratingCount: newCount };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = { upsertRecipeRating, deleteRecipeRating };
