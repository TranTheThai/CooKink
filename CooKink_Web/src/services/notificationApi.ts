import api from '../api/client';

export interface NotificationSender {
  _id: string;
  displayName?: string;
  name?: string;
  username?: string;
  avatar?: string;
  avatarUrl?: string;
}

export type NotificationType =
  | 'LIKE_POST'
  | 'COMMENT_POST'
  | 'RATING_RECIPE'
  | 'REPLY_COMMENT'
  | 'REPLY_RATING'
  | 'FOLLOW_USER'
  | 'SYSTEM';

export interface NotificationItemData {
  _id: string;
  recipient: string;
  sender: NotificationSender | null;
  type: NotificationType;
  targetType: 'recipe' | 'post' | 'user' | 'system' | string;
  targetId: string | null;
  entityType: string | null;
  entityId: string | null;
  parentEntityType: string | null;
  parentEntityId: string | null;
  metadata: Record<string, any>;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  success: boolean;
  data: {
    notifications: NotificationItemData[];
    page: number;
    limit: number;
    hasMore: boolean;
    total: number;
  };
}

const toAuthHeader = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export const getNotifications = async (params: { page?: number; limit?: number } = {}, token?: string) => {
  const response = await api.get<NotificationListResponse>('/notifications', {
    params,
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const getUnreadCount = async (token?: string) => {
  const response = await api.get<{ success: boolean; data: { count: number } }>('/notifications/unread-count', {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const markAsRead = async (id: string, token?: string) => {
  const response = await api.patch<{ success: boolean; data: NotificationItemData }>(
    `/notifications/${id}/read`,
    {},
    { headers: toAuthHeader(token) }
  );
  return response.data;
};

export const markAllAsRead = async (token?: string) => {
  const response = await api.patch<{ success: boolean; message: string }>(
    '/notifications/read-all',
    {},
    { headers: toAuthHeader(token) }
  );
  return response.data;
};
