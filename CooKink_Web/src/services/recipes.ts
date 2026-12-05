import api from '../api/client';
import type { IngredientPayloadItem } from '../types/createRecipe';

export interface RecipeIngredientItem {
  id?: string;
  type?: 'section' | 'ingredient';
  title?: string;
  rawText?: string;
  amount?: number | null;
  amountText?: string;
  unit?: string;
  ingredientName?: string;
  parsed?: boolean;
  order?: number;
}

export interface Serving {
  rawText?: string;
  amount?: number | null;
  unit?: string;
}

export interface RecipeAuthorInfo {
  _id?: string;
  id?: string;
  uid?: string;
  displayName?: string;
  name?: string;
  username?: string;
  avatarUrl?: string;
  avatar?: string;
}

export interface RecipeListItem {
  _id: string;
  id?: string;
  shortId?: string;
  title: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  servings?: Serving | null;
  servingsText?: string;
  cookTimeMin?: number;
  difficulty?: string;
  cookTime?: string;
  ingredientItems?: RecipeIngredientItem[];
  tags?: string[];
  categories?: string[] | any[];
  isPublic?: boolean;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  saveCount?: number;
  averageRating?: number;
  ratingCount?: number;
  rating?: number;
  views?: number;
  viewCount?: number;
  viewerRating?: number;
  authorId?: RecipeAuthorInfo;
  author?: RecipeAuthorInfo;
  user?: RecipeAuthorInfo;
  userId?: RecipeAuthorInfo;
  authorName?: string;
  authorAvatarUrl?: string;
  authorAvatar?: string;
}

export interface RecipeRatingItem {
  _id: string;
  recipeId: string;
  userId: {
    _id?: string;
    uid?: string;
    displayName?: string;
    name?: string;
    username?: string;
    avatarUrl?: string;
    premium?: { isActive: boolean; plan?: string; };
  } | null;
  rating: number;
  content?: string;
  likeCount?: number;
  liked?: boolean;
  replies?: Array<{
    _id: string;
    content: string;
    createdAt?: string;
    userId?: {
      _id?: string;
      uid?: string;
      displayName?: string;
      name?: string;
      username?: string;
      avatarUrl?: string;
      premium?: { isActive: boolean; plan?: string; };
    } | null;
    replyToUserId?: {
      _id?: string;
      uid?: string;
      displayName?: string;
      name?: string;
      username?: string;
      avatarUrl?: string;
    } | null;
    likeCount?: number;
    liked?: boolean;
    parentRatingId?: string | null;
    rootRatingId?: string | null;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface RecipePayload {
  title: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  servings?: Serving | null;
  cookTimeMin?: number;
  ingredientItems?: IngredientPayloadItem[];
  steps?: Array<{ order: number; text: string; stepImages?: string[] }>;
  tags?: string[];
  isPublic?: boolean;
}

export interface ListRecipesParams {
  owner?: 'me';
  author?: string;
  status?: 'public' | 'private';
  search?: string;
  cookTimeMin?: number | string;
  cookTimeGt?: number | string;
  tags?: string | string[];
  categoryId?: string;
  includeIngredients?: string;
  excludeIngredients?: string;
  sort?: 'latest' | 'newest' | 'recommended' | 'popular';
}

export interface PaginatedListRecipesParams extends ListRecipesParams {
  page: number;
  limit?: number;
}

export interface RecipeListResponse {
  data?: RecipeListItem[];
  items?: RecipeListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore?: boolean;
  };
}

export async function listRecipes(
  params: PaginatedListRecipesParams,
  token?: string,
): Promise<RecipeListResponse>;
export async function listRecipes(
  params?: ListRecipesParams,
  token?: string,
): Promise<RecipeListItem[]>;
export async function listRecipes(params: ListRecipesParams = {}, token?: string) {
  const response = await api.get<RecipeListItem[] | RecipeListResponse>('/recipes', {
    params,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return response.data;
}

export const createRecipe = async (payload: RecipePayload, token: string) => {
  const response = await api.post('/recipes', payload, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const updateRecipe = async (id: string, payload: RecipePayload, token: string) => {
  const response = await api.put(`/recipes/${id}`, payload, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const getRecipe = async (id: string, token?: string) => {
  const response = await api.get(`/recipes/${id}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return response.data;
};

export const deleteRecipe = async (id: string, token: string) => {
  await api.delete(`/recipes/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
};

export const trackRecipeView = async (id: string, token?: string) => {
  const response = await api.post<{ counted: boolean; viewCount: number }>(
    `/recipes/${id}/view`,
    {},
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  return response.data;
};

export const rateRecipe = async (
  id: string,
  payload: { rating: number; content?: string },
  token: string,
) => {
  const response = await api.post<{ rating: number; averageRating: number; ratingCount: number }>(
    `/recipes/${id}/rating`,
    payload,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return response.data;
};

export const removeRecipeRating = async (id: string, token: string) => {
  const response = await api.delete<{ removed: boolean; averageRating?: number; ratingCount?: number }>(
    `/recipes/${id}/rating`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return response.data;
};

export const listRecipeRatings = async (
  id: string,
  params?: { page?: number; limit?: number; sort?: string },
  token?: string,
) => {
  const query = new URLSearchParams();
  if (params?.page) query.append('page', params.page.toString());
  if (params?.limit) query.append('limit', params.limit.toString());
  if (params?.sort) query.append('sort', params.sort);
  const qs = query.toString() ? `?${query.toString()}` : '';

  const response = await api.get<{
    data: RecipeRatingItem[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>(`/recipes/${id}/ratings${qs}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return response.data;
};

export const toggleRecipeRatingLike = async (recipeId: string, ratingId: string, token: string) => {
  const response = await api.post<{ liked: boolean; likeCount: number }>(
    `/recipes/${recipeId}/ratings/${ratingId}/like`,
    {},
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return response.data;
};

export const createRecipeRatingReply = async (
  recipeId: string,
  ratingId: string,
  content: string,
  token: string,
) => {
  const response = await api.post(
    `/recipes/${recipeId}/ratings/${ratingId}/replies`,
    { content },
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return response.data;
};

export const removeRecipeRatingReply = async (
  recipeId: string,
  ratingId: string,
  replyId: string,
  token: string,
) => {
  const response = await api.delete<{ removed: boolean }>(
    `/recipes/${recipeId}/ratings/${ratingId}/replies/${replyId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return response.data;
};

export const updateRecipeRatingReply = async (
  recipeId: string,
  ratingId: string,
  replyId: string,
  content: string,
  token: string,
) => {
  const response = await api.put(
    `/recipes/${recipeId}/ratings/${ratingId}/replies/${replyId}`,
    { content },
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return response.data;
};
