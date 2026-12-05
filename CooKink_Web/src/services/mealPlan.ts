import api from '../api/client';
import type { MealPlan, MealPlanOverview, RecipeMealPlanStatus } from '../types/mealPlan';

const toAuthHeader = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export const pinRecipeToMealPlan = async (recipeId: string, targetDate?: string, token?: string) => {
  const response = await api.post<MealPlan>(
    '/meal-plans/pin',
    { recipeId, targetDate },
    { headers: toAuthHeader(token) }
  );
  return response.data;
};

export const getMealPlanOverview = async (
  params: { scope: 'week' | 'month'; date: string },
  token?: string
) => {
  const response = await api.get<MealPlanOverview>('/meal-plans/overview', {
    params,
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const getTodayMealPlan = async (token?: string) => {
  const response = await api.get<MealPlan>('/meal-plans/today', {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const rescheduleMealPlanItem = async (
  itemId: string,
  targetDate: string,
  token?: string
) => {
  const response = await api.patch<{ success: boolean; message: string }>(
    `/meal-plans/items/${itemId}/schedule`,
    { targetDate },
    { headers: toAuthHeader(token) }
  );
  return response.data;
};

export const reorderMealPlan = async (
  planId: string,
  orderedItemIds: string[],
  token?: string
) => {
  const response = await api.patch<MealPlan>(
    `/meal-plans/${planId}/reorder`,
    { orderedItemIds },
    { headers: toAuthHeader(token) }
  );
  return response.data;
};

export const removeMealPlanItem = async (itemId: string, token?: string) => {
  const response = await api.delete<{ success: boolean; message: string }>(
    `/meal-plans/items/${itemId}`,
    { headers: toAuthHeader(token) }
  );
  return response.data;
};

export const getRecipeMealPlanStatus = async (recipeId: string, token?: string) => {
  const response = await api.get<RecipeMealPlanStatus>(
    `/meal-plans/recipes/${recipeId}/status`,
    { headers: toAuthHeader(token) }
  );
  return response.data;
};
