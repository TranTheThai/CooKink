import api from './api';

export type ViewHistoryType = 'all' | 'recipe' | 'post';

export interface ViewHistoryRecord {
  historyId: string;
  viewedAt: string;
  targetType: 'recipe' | 'post';
  targetId: string;
  target: any; // Can be RecipeItem or PostItem
}

export interface GetViewHistoryResponse {
  success: boolean;
  message: string;
  data: {
    items: ViewHistoryRecord[];
  };
}

export const viewHistoryService = {
  getViewHistory: async (type: ViewHistoryType = 'all', limit: number = 10, token?: string | null): Promise<GetViewHistoryResponse> => {
    return await api.get<GetViewHistoryResponse>(`/api/view-history`, token || undefined, { type, limit });
  },

  clearViewHistory: async (token?: string | null): Promise<{ success: boolean; message: string }> => {
    return await api.delete<{ success: boolean; message: string }>(`/api/view-history`, token || undefined);
  },

  removeViewHistoryItem: async (targetType: string, targetId: string, token?: string | null): Promise<{ success: boolean; message: string }> => {
    return await api.delete<{ success: boolean; message: string }>(`/api/view-history/${targetType}/${targetId}`, token || undefined);
  }
};
