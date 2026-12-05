const Recipe = require('../models/Recipe');
const User = require('../models/User');
const MealPlan = require('../models/MealPlan');
const mealPlanService = require('../services/mealPlan.service');
const {
  parseDateKeyToUtcStart,
  formatUtcDateToDateKey,
  getWeekRange,
  getMonthRange,
  getTodayDateKeyInHoChiMinh
} = require('../utils/dateHelper');

// Helper to normalize the populated meal plan item into the requested frontend format
const normalizeMealPlanItem = (item) => {
  const recipe = item.recipeId;
  if (!recipe || (!recipe._id && !recipe.id)) return null;

  const author = recipe.authorId;
  const mappedAuthor = author ? {
    _id: author._id || author.id,
    name: author.displayName || author.name || 'Đầu bếp CooKink',
    avatar: author.avatarUrl || author.avatar || ''
  } : null;

  return {
    _id: item._id,
    recipe: {
      _id: recipe._id || recipe.id,
      shortId: recipe.shortId || '',
      title: recipe.title || recipe.name || 'Công thức không tên',
      coverImage: recipe.coverImageUrl || (recipe.images && recipe.images[0]) || '',
      description: recipe.description || '',
      cookingTime: recipe.cookTimeMin || recipe.cookTime || 0,
      servings: recipe.servings ? {
        rawText: recipe.servings.rawText || '',
        amount: recipe.servings.amount || 0,
        unit: recipe.servings.unit || 'phần'
      } : { rawText: '', amount: 0, unit: 'phần' },
      likeCount: recipe.saveCount || 0,
      author: mappedAuthor
    },
    order: item.order || 1,
    addedAt: item.addedAt
  };
};

const normalizeMealPlanDoc = (doc) => {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;

  const items = (obj.items || [])
    .map(normalizeMealPlanItem)
    .filter(Boolean)
    .sort((a, b) => a.order - b.order);

  return {
    _id: obj._id,
    scheduledDate: obj.scheduledDate ? formatUtcDateToDateKey(obj.scheduledDate) : null,
    items
  };
};

// POST /api/meal-plans/pin (Adds to today's plan)
const pinRecipe = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { recipeId } = req.body;

    if (!recipeId) {
      return res.status(400).json({ message: 'Thiếu mã công thức (recipeId).' });
    }

    // Validate recipe exists
    const recipeExists = await Recipe.exists({ _id: recipeId });
    if (!recipeExists) {
      return res.status(404).json({ message: 'Công thức nấu ăn không tồn tại.' });
    }

    // Calculate today key
    const todayDateKey = getTodayDateKeyInHoChiMinh();

    // Check duplicate in TODAY's plan only
    const todayUtc = parseDateKeyToUtcStart(todayDateKey);
    const existingTodayPlan = await MealPlan.findOne({
      userId,
      scheduledDate: todayUtc,
      'items.recipeId': recipeId
    });

    if (existingTodayPlan) {
      return res.status(400).json({
        code: 'ALREADY_IN_TODAY_PLAN',
        scheduledDate: todayDateKey,
        message: 'Món ăn này đã có trong kế hoạch hôm nay.'
      });
    }

    const updatedPlan = await mealPlanService.pinRecipeToToday(userId, recipeId, todayDateKey);
    
    // Fully populate and return normalized
    const populated = await MealPlan.findById(updatedPlan._id).populate({
      path: 'items.recipeId',
      populate: {
        path: 'authorId',
        select: 'displayName name username avatarUrl avatar premium'
      }
    });

    res.status(200).json({
      success: true,
      message: 'Đã thêm vào kế hoạch hôm nay',
      plan: normalizeMealPlanDoc(populated)
    });
  } catch (error) {
    console.error('[mealPlan:pinRecipe] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi ghim công thức.' });
  }
};

// GET /api/meal-plans/overview
const getOverview = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { scope, date } = req.query;

    if (!scope || !['week', 'month'].includes(scope)) {
      return res.status(400).json({ message: 'Phạm vi (scope) phải là "week" hoặc "month".' });
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Định dạng ngày (date) không hợp lệ. Yêu cầu YYYY-MM-DD.' });
    }

    // Premium validation
    const user = await User.findById(userId).select('premium');
    const isPremium = Boolean(user?.premium?.isActive);

    if (scope === 'month' && !isPremium) {
      return res.status(403).json({ message: 'Tính năng xem kế hoạch tháng chỉ dành cho tài khoản CooKink Premium.' });
    }

    let startDateUtc, endDateUtc, rangeStart, rangeEnd;
    if (scope === 'week') {
      const range = getWeekRange(date);
      rangeStart = range.startDate;
      rangeEnd = range.endDate;
      startDateUtc = parseDateKeyToUtcStart(range.startDate);
      // Next week Monday
      endDateUtc = new Date(startDateUtc);
      endDateUtc.setUTCDate(startDateUtc.getUTCDate() + 7);
    } else {
      const range = getMonthRange(date);
      rangeStart = range.startDate;
      rangeEnd = range.endDate;
      startDateUtc = parseDateKeyToUtcStart(range.startDate);
      // Next month 1st
      endDateUtc = new Date(startDateUtc);
      endDateUtc.setUTCMonth(startDateUtc.getUTCMonth() + 1);
    }

    const days = await mealPlanService.getOverviewPlans(userId, startDateUtc, endDateUtc);

    res.status(200).json({
      range: {
        scope,
        startDate: rangeStart,
        endDate: rangeEnd
      },
      days: days.map(normalizeMealPlanDoc)
    });
  } catch (error) {
    console.error('[mealPlan:getOverview] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi tải tổng quan kế hoạch.' });
  }
};

// GET /api/meal-plans/today
const getTodayPlan = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    // Resolve today key using Ho_Chi_Minh timezone
    const todayDateKey = getTodayDateKeyInHoChiMinh();
    const dateUtc = parseDateKeyToUtcStart(todayDateKey);

    const plan = await mealPlanService.getPlanByDate(userId, dateUtc);
    
    if (!plan) {
      return res.status(200).json({
        scheduledDate: todayDateKey,
        items: []
      });
    }

    res.status(200).json(normalizeMealPlanDoc(plan));
  } catch (error) {
    console.error('[mealPlan:getTodayPlan] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi tải kế hoạch hôm nay.' });
  }
};

// PATCH /api/meal-plans/items/:itemId/schedule (Reschedule)
const scheduleItem = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { itemId } = req.params;
    const { targetDate } = req.body;

    if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      return res.status(400).json({ message: 'Định dạng ngày đích không hợp lệ. Yêu cầu YYYY-MM-DD.' });
    }

    // Subdocument lookup for ownership validation
    const sourcePlan = await MealPlan.findOne({ userId, 'items._id': itemId });
    if (!sourcePlan) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn trong kế hoạch của bạn.' });
    }

    // Free user backend enforcement: targetDate must be in current week of today
    const user = await User.findById(userId).select('premium');
    const isPremium = Boolean(user?.premium?.isActive);
    if (!isPremium) {
      const todayDateKey = getTodayDateKeyInHoChiMinh();
      const currentWeek = getWeekRange(todayDateKey);
      if (targetDate < currentWeek.startDate || targetDate > currentWeek.endDate) {
        return res.status(403).json({
          message: 'Tài khoản thường chỉ có thể lên lịch trong tuần hiện tại. Nâng cấp Premium để lên lịch không giới hạn.'
        });
      }
    }

    const item = sourcePlan.items.id(itemId);
    const targetDateUtc = parseDateKeyToUtcStart(targetDate);

    // Prevent duplicate recipe on target date
    const targetPlan = await MealPlan.findOne({ userId, scheduledDate: targetDateUtc });
    if (targetPlan && sourcePlan.scheduledDate.getTime() !== targetDateUtc.getTime()) {
      const isDuplicate = targetPlan.items.some(i => i.recipeId.toString() === item.recipeId.toString());
      if (isDuplicate) {
        return res.status(400).json({ message: 'Món ăn này đã có trong kế hoạch ngày đích.' });
      }
    }

    await mealPlanService.rescheduleItem(userId, itemId, targetDateUtc);
    res.status(200).json({ success: true, message: 'Đã cập nhật ngày lên lịch món ăn.' });
  } catch (error) {
    console.error('[mealPlan:scheduleItem] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi lên lịch món ăn.' });
  }
};

// PATCH /api/meal-plans/items/:itemId/unpin (Deprecated)
const unpinItem = async (req, res) => {
  return res.status(410).json({
    success: false,
    message: 'Unscheduled waiting list is no longer supported'
  });
};

// PATCH /api/meal-plans/:planId/reorder
const reorderPlan = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { planId } = req.params;
    const { orderedItemIds } = req.body;

    if (!orderedItemIds || !Array.isArray(orderedItemIds)) {
      return res.status(400).json({ message: 'Danh sách orderedItemIds không hợp lệ.' });
    }

    // Validate plan belongs to user
    const plan = await MealPlan.findOne({ _id: planId, userId });
    if (!plan) {
      return res.status(404).json({ message: 'Không tìm thấy kế hoạch để sắp xếp.' });
    }

    // Validate all item IDs belong to that plan
    const planItemIds = plan.items.map(i => i._id.toString());
    const allValid = orderedItemIds.every(id => planItemIds.includes(id));
    if (!allValid || planItemIds.length !== orderedItemIds.length) {
      return res.status(400).json({ message: 'Danh sách ID không khớp với các món ăn trong kế hoạch.' });
    }

    const updated = await mealPlanService.reorderPlan(userId, planId, orderedItemIds);
    res.status(200).json(normalizeMealPlanDoc(updated));
  } catch (error) {
    console.error('[mealPlan:reorderPlan] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi sắp xếp kế hoạch.' });
  }
};

// DELETE /api/meal-plans/items/:itemId
const removeItem = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { itemId } = req.params;

    const success = await mealPlanService.removeItem(userId, itemId);
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn cần xóa.' });
    }

    res.status(200).json({ success: true, message: 'Đã xóa món ăn khỏi kế hoạch.' });
  } catch (error) {
    console.error('[mealPlan:removeItem] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi xóa món ăn.' });
  }
};

// GET /api/meal-plans/recipes/:recipeId/status
const getRecipeStatus = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { recipeId } = req.params;

    const plan = await mealPlanService.findPlanContainingRecipe(userId, recipeId);
    
    // Also explicitly check today's plan
    const todayDateKey = getTodayDateKeyInHoChiMinh();
    const todayUtc = parseDateKeyToUtcStart(todayDateKey);
    const todayPlan = await MealPlan.findOne({
      userId,
      scheduledDate: todayUtc,
      'items.recipeId': recipeId
    });

    if (!plan && !todayPlan) {
      return res.status(200).json({
        status: 'NONE',
        scheduledDate: null,
        isPinnedToday: false,
        todayItemId: null
      });
    }

    let todayItemId = null;
    if (todayPlan) {
      const item = todayPlan.items.find(i => i.recipeId.toString() === recipeId.toString());
      if (item) todayItemId = item._id;
    }

    let scheduledItemId = null;
    if (plan) {
      const item = plan.items.find(i => i.recipeId.toString() === recipeId.toString());
      if (item) scheduledItemId = item._id;
    }

    return res.status(200).json({
      status: 'SCHEDULED',
      scheduledDate: plan ? formatUtcDateToDateKey(plan.scheduledDate) : todayDateKey,
      isPinnedToday: !!todayPlan,
      todayItemId,
      scheduledItemId: scheduledItemId || todayItemId
    });
  } catch (error) {
    console.error('[mealPlan:getRecipeStatus] error', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi kiểm tra trạng thái ghim.' });
  }
};

module.exports = {
  pinRecipe,
  getOverview,
  getTodayPlan,
  scheduleItem,
  unpinItem,
  reorderPlan,
  removeItem,
  getRecipeStatus
};
