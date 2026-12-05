import api from '../api/client';

export type ViewHistoryType = 'all' | 'recipe' | 'post';

export interface ViewHistoryRecord {
  historyId: string;
  viewedAt: string;
  targetType: 'recipe' | 'post';
  targetId: string;
  target: any; // Can be Recipe or Post type
}

export interface GetViewHistoryResponse {
  success: boolean;
  message: string;
  data: {
    items: ViewHistoryRecord[];
  };
}

export const viewHistoryService = {
  getViewHistory: async (type: ViewHistoryType = 'all', limit: number = 10, token?: string): Promise<GetViewHistoryResponse> => {
    const response = await api.get(`/view-history`, { 
      params: { type, limit },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });
    return response.data;
  },

  clearViewHistory: async (token?: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(`/view-history`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });
    return response.data;
  },

  removeViewHistoryItem: async (targetType: string, targetId: string, token?: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(`/view-history/${targetType}/${targetId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });
    return response.data;
  }
};
