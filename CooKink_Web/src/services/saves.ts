import api from '../api/client';
import type { PaginationPayload, PostItem } from './posts';
import type { RecipeListItem } from './recipes';

export type SaveTargetType = 'recipe' | 'post';

export interface SaveItem {
  _id: string;
  id?: string;
  userId?: string;
  targetType: SaveTargetType;
  targetId: string;
  target?: RecipeListItem | PostItem;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveListResponse {
  data: SaveItem[];
  pagination: PaginationPayload;
}

interface ListSavesParams {
  targetType?: SaveTargetType;
  page?: number;
  limit?: number;
}

const toAuthHeader = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const listSaves = async (params: ListSavesParams, token: string) => {
  const response = await api.get<SaveListResponse>('/saves', {
    params,
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const toggleSave = async (
  payload: {
    targetType: SaveTargetType;
    targetId: string;
  },
  token: string,
) => {
  const response = await api.post<{ saved: boolean }>('/saves/toggle', payload, {
    headers: toAuthHeader(token),
  });
  return response.data;
};
