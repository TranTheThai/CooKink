import { create } from 'zustand';
import {
  NotificationItemData,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} from '../services/notificationApi';

interface NotificationState {
  notifications: NotificationItemData[];
  unreadCount: number;
  page: number;
  hasMore: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchNotifications: (token: string, page?: number) => Promise<void>;
  fetchUnreadCount: (token: string) => Promise<void>;
  markAsReadAction: (id: string, token: string) => Promise<void>;
  markAllAsReadAction: (token: string) => Promise<void>;
  addRealtimeNotification: (notification: NotificationItemData) => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  page: 1,
  hasMore: true,
  isLoading: false,
  error: null,

  fetchNotifications: async (token: string, page = 1) => {
    try {
      set({ isLoading: true, error: null });
      const limit = 20;
      const res = await getNotifications({ page, limit }, token);
      
      const { notifications, hasMore } = res.data;

      set((state) => ({
        notifications: page === 1 ? notifications : [...state.notifications, ...notifications],
        page,
        hasMore,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message || 'Lỗi khi tải thông báo', isLoading: false });
    }
  },

  fetchUnreadCount: async (token: string) => {
    try {
      const res = await getUnreadCount(token);
      set({ unreadCount: res.data.count });
    } catch (error) {
      console.error('Lỗi khi lấy số lượng chưa đọc:', error);
    }
  },

  markAsReadAction: async (id: string, token: string) => {
    try {
      // Optimistic update
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n._id === id ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));

      await markAsRead(id, token);
    } catch (error) {
      console.error('Lỗi khi đánh dấu đã đọc:', error);
      // Có thể revert optimistic update ở đây nếu cần thiết
    }
  },

  markAllAsReadAction: async (token: string) => {
    try {
      // Optimistic update
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));

      await markAllAsRead(token);
    } catch (error) {
      console.error('Lỗi khi đánh dấu tất cả đã đọc:', error);
    }
  },

  addRealtimeNotification: (notification: NotificationItemData) => {
    set((state) => {
      // Tránh duplicate nếu frontend nhận được cùng lúc nhiều socket event giống nhau
      const exists = state.notifications.some((n) => n._id === notification._id);
      if (exists) return state;

      return {
        notifications: [notification, ...state.notifications],
        unreadCount: state.unreadCount + 1,
      };
    });
  },

  reset: () => {
    set({
      notifications: [],
      unreadCount: 0,
      page: 1,
      hasMore: true,
      isLoading: false,
      error: null,
    });
  },
}));
