import { apiRequest } from './api';

export interface NotificationActor {
  _id: string;
  name: string;
  avatar?: string;
  avatarUrl?: string;
  username?: string;
}

export interface NotificationItem {
  _id: string;
  recipient: string;
  sender?: NotificationActor; 
  type: string; 
  targetType?: string;
  targetId?: string;
  entityType?: string;
  entityId?: string;
  metadata?: {
    recipeTitle?: string;
    postTitle?: string;
    ratingValue?: number;
    systemTitle?: string;
    systemMessage?: string;
    excerpt?: string;
  };
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  page: number;
  limit: number;
  hasMore: boolean;
  total: number;
}

export const getNotifications = async (page: number, token: string): Promise<NotificationsResponse> => {
  const json: any = await apiRequest('/notifications', {
    method: 'GET',
    query: { page, limit: 20 },
    token,
  });

  return { items: json.data.notifications, hasMore: json.data.hasMore, total: json.data.total, page: json.data.page, limit: json.data.limit };
};

export const getUnreadCount = async (token: string): Promise<{ count: number }> => {
  const json: any = await apiRequest('/notifications/unread-count', {
    method: 'GET',
    query: { _t: Date.now() }, // Cache buster to prevent iOS from caching polling response
    token,
  });

  return json.data;
};

export const markAsRead = async (id: string, token: string): Promise<void> => {
  await apiRequest(`/notifications/${id}/read`, {
    method: 'PATCH',
    token,
  });
};

export const markAllAsRead = async (token: string): Promise<void> => {
  await apiRequest('/notifications/read-all', {
    method: 'PATCH',
    token,
  });
};
