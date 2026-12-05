import api, { apiRequest } from './api';
import type { AuthUserPremium } from '../types/auth';

export type RecipeAuthor = {
  _id?: string;
  id?: string;
  uid?: string;
  displayName?: string;
  name?: string;
  username?: string;
  avatarUrl?: string;
  avatar?: string;
  premium?: AuthUserPremium | null;
};

export type Serving = {
  rawText?: string;
  amount?: number | null;
  unit?: string;
};

export type RecipeIngredientItem = {
  id?: string;
  type?: 'section' | 'ingredient' | string;
  title?: string;
  rawText?: string;
  amount?: number | null;
  amountText?: string;
  unit?: string;
  ingredientName?: string;
  parsed?: boolean;
  order?: number;
};

export type RecipeStep = {
  order?: number;
  text?: string;
  stepImages?: string[];
};

export type RecipeCategoryRef = {
  _id?: string;
  id?: string;
  name?: string;
  slug?: string;
};

export type CategoryItem = {
  _id: string;
  id?: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
};

export const listActiveCategories = async (token?: string | null): Promise<CategoryItem[]> => {
  return apiRequest<CategoryItem[]>('/categories', {
    method: 'GET',
    token,
  });
};

export type RecipeItem = {
  _id: string;
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  servings?: Serving | null;
  servingsText?: string;
  cookTimeMin?: number;
  cookTime?: number | string;
  cookingTime?: number | string;
  difficulty?: string;
  ingredientItems?: RecipeIngredientItem[];
  ingredients?: Array<
    string | {
      name?: string;
      ingredientName?: string;
      rawText?: string;
      quantity?: string;
      amountText?: string;
      unit?: string;
      note?: string;
    }
  >;
  steps?: RecipeStep[];
  tags?: string[];
  isPublic?: boolean;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  saveCount?: number;
  saved?: boolean;
  averageRating?: number;
  rating?: number;
  ratingCount?: number;
  viewerRating?: number;
  views?: number;
  viewCount?: number;
  authorId?: string | RecipeAuthor;
  shortId?: string;
  categories?: Array<string | RecipeCategoryRef>;
};

export interface RecipePayload {
  title: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  servings?: Serving | null;
  cookTimeMin?: number;
  ingredientItems?: RecipeIngredientItem[];
  ingredients?: Array<{ name: string; quantity?: string; unit?: string; note?: string }>;
  steps?: RecipeStep[];
  tags?: string[];
  isPublic?: boolean;
  categories?: string[];
}

export type ListRecipesParams = {
  owner?: 'me';
  author?: string;
  status?: 'public' | 'private';
  search?: string;
  cookTimeMin?: number;
  tags?: string; // Comma separated string of tags
  categoryId?: string;
  sort?: 'latest' | 'recommended' | string;
  page?: number;
  limit?: number;
};

export type ListRecipesResponse =
  | RecipeItem[]
  | {
      data: RecipeItem[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasMore: boolean;
      };
    };

export const getRecipeId = (recipe: Pick<RecipeItem, '_id' | 'id'>) => recipe._id || recipe.id;

export const getRecipeUrlId = (recipe: Pick<RecipeItem, '_id' | 'id' | 'shortId'>) =>
  recipe.shortId || getRecipeId(recipe);

export const listRecipes = async (
  params: ListRecipesParams = {},
  token?: string | null,
): Promise<ListRecipesResponse> => {
  return apiRequest<ListRecipesResponse>('/recipes', {
    method: 'GET',
    token,
    query: params,
  });
};

export const getRecipe = async (id: string, token?: string | null): Promise<RecipeItem> => {
  return apiRequest<RecipeItem>(`/recipes/${id}`, {
    method: 'GET',
    token,
  });
};

export const trackRecipeView = async (id: string, token?: string | null) => {
  return apiRequest<{ counted: boolean; viewCount: number }>(`/recipes/${id}/view`, {
    method: 'POST',
    token,
    body: {},
  });
};

export const toggleRecipeSave = async (id: string, token: string) => {
  return apiRequest<{ saved: boolean }>(`/saves/toggle`, {
    method: 'POST',
    token,
    body: {
      targetType: 'recipe',
      targetId: id,
    },
  });
};

export const createRecipe = async (payload: RecipePayload, token: string): Promise<RecipeItem> => {
  return api.post<RecipeItem>('/recipes', payload, token);
};

export const updateRecipe = async (id: string, payload: RecipePayload, token: string): Promise<RecipeItem> => {
  return api.put<RecipeItem>(`/recipes/${id}`, payload, token);
};

export const checkRecipeSavedState = async (id: string, token: string): Promise<boolean> => {
  try {
    const res = await apiRequest<{ data: Array<{ hasTarget?: boolean }> }>('/collections', {
      method: 'GET',
      token,
      query: { type: 'recipe', targetType: 'recipe', targetId: id },
    });
    
    if (res && Array.isArray(res.data)) {
      return res.data.some((c) => Boolean(c.hasTarget));
    }
    return false;
  } catch (error) {
    console.warn('Failed to check recipe saved state', error);
    return false;
  }
};

export type RecipeRatingItem = {
  _id: string;
  id?: string;
  recipeId: string;
  userId: string | RecipeAuthor;
  rating: number;
  content: string;
  parentRatingId: string | null;
  rootRatingId: string | null;
  replyToUserId: string | RecipeAuthor | null;
  likeCount: number;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
  liked?: boolean;
  replies?: RecipeRatingItem[];
};

export type ListRecipeRatingsResponse = {
  data: RecipeRatingItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
};

export const listRecipeRatings = async (
  id: string,
  params: { page?: number; limit?: number; sort?: string } = {},
  token?: string | null
): Promise<ListRecipeRatingsResponse> => {
  return apiRequest<ListRecipeRatingsResponse>(`/recipes/${id}/ratings`, {
    method: 'GET',
    token,
    query: params as Record<string, any>,
  });
};

export const submitRecipeRating = async (
  id: string,
  payload: { rating: number; content?: string },
  token: string
) => {
  return apiRequest(`/recipes/${id}/rating`, {
    method: 'POST',
    token,
    body: payload,
  });
};

export const deleteRecipeRating = async (id: string, token: string) => {
  return apiRequest(`/recipes/${id}/rating`, {
    method: 'DELETE',
    token,
  });
};

export const deleteRecipe = async (id: string, token: string) => {
  return apiRequest(`/recipes/${id}`, {
    method: 'DELETE',
    token,
  });
};

export const toggleRecipeRatingLike = async (recipeId: string, ratingId: string, token: string) => {
  return apiRequest<{ liked: boolean; likeCount: number }>(`/recipes/${recipeId}/ratings/${ratingId}/like`, {
    method: 'POST',
    token,
    body: {},
  });
};

export const createRecipeRatingReply = async (
  recipeId: string,
  ratingId: string,
  content: string,
  token: string,
) => {
  return apiRequest(`/recipes/${recipeId}/ratings/${ratingId}/replies`, {
    method: 'POST',
    token,
    body: { content },
  });
};

export const removeRecipeRatingReply = async (
  recipeId: string,
  ratingId: string,
  replyId: string,
  token: string,
) => {
  return apiRequest<{ removed: boolean }>(`/recipes/${recipeId}/ratings/${ratingId}/replies/${replyId}`, {
    method: 'DELETE',
    token,
  });
};

export const updateRecipeRatingReply = async (
  recipeId: string,
  ratingId: string,
  replyId: string,
  content: string,
  token: string,
) => {
  return apiRequest(`/recipes/${recipeId}/ratings/${ratingId}/replies/${replyId}`, {
    method: 'PUT',
    token,
    body: { content },
  });
};
