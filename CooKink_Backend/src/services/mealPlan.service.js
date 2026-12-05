const MealPlan = require('../models/MealPlan');
const { parseDateKeyToUtcStart } = require('../utils/dateHelper');

// Helper: sorts and normalizes order fields, or deletes scheduled day if empty
const normalizePlanAndSave = async (plan) => {
  if (!plan) return null;
  if (plan.items.length === 0) {
    await MealPlan.deleteOne({ _id: plan._id });
    return null;
  }
  
  // Sort by existing order, fallback to addedAt
  plan.items.sort((a, b) => {
    if (a.order !== b.order) {
      return (a.order || 0) - (b.order || 0);
    }
    return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
  });

  // Re-assign orders from 1
  plan.items.forEach((item, index) => {
    item.order = index + 1;
  });

  return await plan.save();
};

/**
 * Searches if a recipe is in any meal plan for the user.
 * @param {string} userId 
 * @param {string} recipeId 
 * @returns {Promise<MealPlan|null>}
 */
const findPlanContainingRecipe = async (userId, recipeId) => {
  return await MealPlan.findOne({
    userId,
    'items.recipeId': recipeId
  });
};

/**
 * Pins/Adds a recipe directly to today's scheduled date.
 */
const pinRecipeToToday = async (userId, recipeId, todayDateKey) => {
  const todayUtc = parseDateKeyToUtcStart(todayDateKey);
  
  let plan = await MealPlan.findOne({ userId, scheduledDate: todayUtc });
  if (!plan) {
    plan = new MealPlan({ userId, scheduledDate: todayUtc, items: [] });
  }

  // Calculate new order
  const lastOrder = plan.items.reduce((max, item) => Math.max(max, item.order || 0), 0);
  plan.items.push({
    recipeId,
    order: lastOrder + 1,
    addedAt: new Date()
  });

  const saved = await normalizePlanAndSave(plan);
  return saved;
};

/**
 * Gets overview: scheduled plans between startDate (inclusive) and endDate (exclusive).
 */
const getOverviewPlans = async (userId, startDateUtc, endDateUtc) => {
  const days = await MealPlan.find({
    userId,
    scheduledDate: {
      $gte: startDateUtc,
      $lt: endDateUtc
    }
  }).populate({
    path: 'items.recipeId',
    populate: {
      path: 'authorId',
      select: 'displayName name username avatarUrl avatar premium'
    }
  });

  return days || [];
};

/**
 * Gets the meal plan for a specific date (today).
 */
const getPlanByDate = async (userId, dateUtc) => {
  return await MealPlan.findOne({ userId, scheduledDate: dateUtc })
    .populate({
      path: 'items.recipeId',
      populate: {
        path: 'authorId',
        select: 'displayName name username avatarUrl avatar premium'
      }
    });
};

/**
 * Reschedules a recipe item to targetDate.
 */
const rescheduleItem = async (userId, itemId, targetDateUtc) => {
  // Find source plan containing item
  const sourcePlan = await MealPlan.findOne({ userId, 'items._id': itemId });
  if (!sourcePlan) return null;

  // If reschedule is to the exact same date, return early
  if (sourcePlan.scheduledDate.getTime() === targetDateUtc.getTime()) {
    return sourcePlan;
  }

  const item = sourcePlan.items.id(itemId);
  const recipeId = item.recipeId;

  // Remove from source plan
  sourcePlan.items.pull(itemId);
  await normalizePlanAndSave(sourcePlan);

  // Find or create target plan
  let targetPlan = await MealPlan.findOne({ userId, scheduledDate: targetDateUtc });
  if (!targetPlan) {
    targetPlan = new MealPlan({ userId, scheduledDate: targetDateUtc, items: [] });
  }

  // Calculate new order
  const lastOrder = targetPlan.items.reduce((max, item) => Math.max(max, item.order || 0), 0);
  targetPlan.items.push({
    recipeId,
    order: lastOrder + 1,
    addedAt: item.addedAt || new Date()
  });

  const saved = await normalizePlanAndSave(targetPlan);
  return saved;
};

/**
 * Reorders items in a single plan.
 */
const reorderPlan = async (userId, planId, orderedItemIds) => {
  const plan = await MealPlan.findOne({ _id: planId, userId });
  if (!plan) return null;

  // Map to preserve all item fields but reorder
  const newItems = [];
  orderedItemIds.forEach((id, idx) => {
    const existing = plan.items.id(id);
    if (existing) {
      newItems.push({
        _id: existing._id,
        recipeId: existing.recipeId,
        addedAt: existing.addedAt,
        order: idx + 1
      });
    }
  });

  plan.items = newItems;
  const saved = await normalizePlanAndSave(plan);
  
  // Return fully populated plan
  return await MealPlan.findById(saved._id)
    .populate({
      path: 'items.recipeId',
      populate: {
        path: 'authorId',
        select: 'displayName name username avatarUrl avatar premium'
      }
    });
};

/**
 * Removes an item from the meal plan completely.
 */
const removeItem = async (userId, itemId) => {
  const plan = await MealPlan.findOne({ userId, 'items._id': itemId });
  if (!plan) return false;

  plan.items.pull(itemId);
  await normalizePlanAndSave(plan);
  return true;
};

module.exports = {
  findPlanContainingRecipe,
  pinRecipeToToday,
  getOverviewPlans,
  getPlanByDate,
  rescheduleItem,
  reorderPlan,
  removeItem
};
