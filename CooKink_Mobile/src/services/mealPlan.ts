import { apiRequest } from './api';

/**
 * Returns the current date in YYYY-MM-DD format based on the local timezone.
 * Avoids UTC shifting issues common with toISOString().
 */
export const getLocalYYYYMMDD = (date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export interface MealPlanRecipe {
  _id: string;
  shortId?: string;
  title: string;
  coverImage: string;
  description: string;
  cookingTime: number;
  servings: {
    rawText: string;
    amount: number;
    unit: string;
  };
  likeCount: number;
  author: {
    _id: string;
    name: string;
    avatar: string;
  } | null;
}

export interface MealPlanItem {
  _id: string;
  recipe: MealPlanRecipe;
  order: number;
  addedAt: string;
}

export interface MealPlanDay {
  _id: string;
  scheduledDate: string; // YYYY-MM-DD
  items: MealPlanItem[];
}

export interface MealPlanOverviewResponse {
  range: {
    scope: 'week' | 'month';
    startDate: string;
    endDate: string;
  };
  days: MealPlanDay[];
}

export interface MealPlanStatusResponse {
  status: 'NONE' | 'SCHEDULED';
  scheduledDate: string | null;
}

export interface PinRecipeToPlanPayload {
  recipeId: string;
}

export interface ReschedulePlanItemPayload {
  targetDate: string; // YYYY-MM-DD
}

export interface ReorderPlanItemsPayload {
  orderedItemIds: string[];
}

// API Functions

export const pinRecipeToToday = async (recipeId: string, token: string): Promise<MealPlanDay> => {
  const res = await apiRequest<{ success: boolean; message: string; plan: MealPlanDay }>('/meal-plans/pin', {
    method: 'POST',
    body: { recipeId },
    token,
  });
  return res.plan;
};

export const getTodayMealPlan = async (token: string): Promise<MealPlanDay> => {
  const res = await apiRequest<MealPlanDay>('/meal-plans/today', {
    method: 'GET',
    token,
  });
  return res;
};

export const getMealPlanOverview = async (
  scope: 'week' | 'month',
  date: string,
  token: string
): Promise<MealPlanOverviewResponse> => {
  const res = await apiRequest<MealPlanOverviewResponse>('/meal-plans/overview', {
    method: 'GET',
    query: { scope, date },
    token,
  });
  return res;
};

export const rescheduleMealPlanItem = async (
  itemId: string,
  targetDate: string,
  token: string
): Promise<void> => {
  await apiRequest<{ success: boolean; message: string }>(`/meal-plans/items/${itemId}/schedule`, {
    method: 'PATCH',
    body: { targetDate },
    token,
  });
};

export const reorderMealPlanItems = async (
  planId: string,
  orderedItemIds: string[],
  token: string
): Promise<MealPlanDay> => {
  const res = await apiRequest<MealPlanDay>(`/meal-plans/${planId}/reorder`, {
    method: 'PATCH',
    body: { orderedItemIds },
    token,
  });
  return res;
};

export const deleteMealPlanItem = async (
  itemId: string,
  token: string
): Promise<void> => {
  await apiRequest<{ success: boolean; message: string }>(`/meal-plans/items/${itemId}`, {
    method: 'DELETE',
    token,
  });
};

export const getRecipeMealPlanStatus = async (
  recipeId: string,
  token: string
): Promise<MealPlanStatusResponse> => {
  const res = await apiRequest<MealPlanStatusResponse>(`/meal-plans/recipes/${recipeId}/status`, {
    method: 'GET',
    token,
  });
  return res;
};

export const addRecipeToPlan = async (
  recipeId: string,
  targetDate: string,
  token: string
): Promise<void> => {
  // 1. Pin to Today
  const todayPlan = await pinRecipeToToday(recipeId, token);
  
  // 2. Find the created itemId for this recipe
  const createdItem = todayPlan.items.find((item) => item.recipe._id === recipeId);
  if (!createdItem) {
    throw new Error('Không thể tìm thấy mã món ăn sau khi thêm vào kế hoạch.');
  }

  // 3. Reschedule if targetDate is not today
  const todayDateStr = getLocalYYYYMMDD();
  if (targetDate !== todayDateStr) {
    await rescheduleMealPlanItem(createdItem._id, targetDate, token);
  }
};
