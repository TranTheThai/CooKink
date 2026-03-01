import api from './api';

export interface RecipePayload {
  title: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  servings?: number;
  prepTimeMin?: number;
  cookTimeMin?: number;
  ingredients?: Array<{ name: string; quantity?: string; unit?: string; note?: string }>;
  steps?: Array<{ order: number; text: string; imageUrl?: string }>;
  tags?: string[];
  isPublic?: boolean;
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
