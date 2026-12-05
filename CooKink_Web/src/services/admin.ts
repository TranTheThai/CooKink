import api from '../api/client';

const toAuthHeader = (token?: string | null) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export type AdminUserAction = 'block' | 'unblock';
export type AdminContentAction = 'hide' | 'restore' | 'delete';

export type AdminDashboardResponse = {
  stats: {
    activeUsers: number;
    totalUsers: number;
    totalPosts: number;
    reportedPosts: number;
    totalRecipes: number;
    pendingRecipes: number;
    openReports: number;
    moderationTasks: number;
  };
  trends: {
    activeUsers: string;
    pendingRecipes: string;
    openReports: string;
    moderationTasks: string;
  };
  recentActivity: Array<{
    actor: string;
    action: string;
    target: string;
    status: string;
    time: string;
  }>;
  incomingReports: Array<{
    actor: string;
    action: string;
    target: string;
    status: string;
    time: string;
  }>;
};

export type AdminPagedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
};

export type AdminUserItem = {
  _id: string;
  name: string;
  username: string;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'blocked';
  warningCount: number;
  avatarUrl?: string;
  joinedAt?: string | null;
  updatedAt?: string | null;
};

export type AdminPostItem = {
  _id: string;
  caption: string;
  content: string;
  author: string;
  authorName: string;
  authorId: string;
  interactions: string;
  status: string;
  reportedAt?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
  reportCount: number;
  likeCount: number;
  commentCount: number;
  viewCount: number;
};

export type AdminRecipeItem = {
  _id: string;
  title: string;
  description: string;
  author: string;
  authorName: string;
  authorId: string;
  views: number;
  status: string;
  updatedAt?: string | null;
  createdAt?: string | null;
  reportCount: number;
  ratingCount: number;
  averageRating: number;
  isPublic: boolean;
  publishedAt?: string | null;
};

export const adminApi = {
  getDashboard: async (token?: string | null) => {
    const response = await api.get<AdminDashboardResponse>('/admin/dashboard', {
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  listUsers: async (
    params: { page?: number; limit?: number; search?: string; role?: 'user' | 'admin' } = {},
    token?: string | null,
  ) => {
    const response = await api.get<AdminPagedResponse<AdminUserItem>>('/admin/users', {
      params,
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  listPosts: async (
    params: { page?: number; limit?: number; search?: string } = {},
    token?: string | null,
  ) => {
    const response = await api.get<AdminPagedResponse<AdminPostItem>>('/admin/posts', {
      params,
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  listRecipes: async (
    params: { page?: number; limit?: number; search?: string; visibility?: string; status?: string; sort?: string } = {},
    token?: string | null,
  ) => {
    const response = await api.get<AdminPagedResponse<AdminRecipeItem>>('/admin/recipes', {
      params,
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  actionUser: async (userId: string, action: AdminUserAction, token?: string | null) => {
    const response = await api.patch<{ message: string }>(
      `/admin/users/${userId}/action`,
      { action },
      { headers: toAuthHeader(token) }
    );
    return response.data;
  },

  actionRecipe: async (recipeId: string, action: AdminContentAction, token?: string | null) => {
    const response = await api.patch<{ message: string }>(
      `/admin/recipes/${recipeId}/action`,
      { action },
      { headers: toAuthHeader(token) }
    );
    return response.data;
  },

  actionPost: async (postId: string, action: AdminContentAction, token?: string | null) => {
    const response = await api.patch<{ message: string }>(
      `/admin/posts/${postId}/action`,
      { action },
      { headers: toAuthHeader(token) }
    );
    return response.data;
  },
};

