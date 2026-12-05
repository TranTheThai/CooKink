import { apiRequest } from './api';
import type { RecipeItem } from './recipes';

export type SaveTargetType = 'recipe' | 'post';

export interface SaveItem {
  _id: string;
  userId: string;
  targetType: SaveTargetType;
  targetId: string;
  createdAt: string;
  target: RecipeItem | any;
}

export interface ListSavesParams extends Record<string, unknown> {
  targetType?: SaveTargetType;
  page?: number;
  limit?: number;
}

export interface ListSavesResponse {
  data: SaveItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const listSaves = async (params: ListSavesParams, token?: string | null): Promise<ListSavesResponse> => {
  return apiRequest<ListSavesResponse>('/saves', {
    method: 'GET',
    query: { ...params } as any,
    token,
  });
};
