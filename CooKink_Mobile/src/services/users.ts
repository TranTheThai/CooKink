import { apiRequest, ApiError } from './api';

export interface UserProfile {
  _id: string;
  name?: string;
  displayName?: string;
  username?: string;
  avatar?: string;
  avatarUrl?: string;
  bio?: string;
  followersCount?: number;
  followingCount?: number;
  recipesCount?: number;
  premium?: {
    isActive: boolean;
  };
}

export const getPublicUserProfile = async (userId: string, token?: string | null): Promise<UserProfile | null> => {
  try {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const data = await apiRequest<any>(`/users/${userId}`, {
      headers,
    });
    
    const user = data?.user || data?.profile || data?.data?.user || data?.data || data;
    if (!user) return null;
    
    return {
      ...user,
      followersCount: user.stats?.followersCount ?? user.followersCount ?? 0,
      followingCount: user.stats?.followingCount ?? user.followingCount ?? 0,
      recipesCount: user.stats?.recipesCount ?? user.recipesCount ?? 0,
    };
  } catch (error: any) {
    if (error instanceof ApiError && error.data?.isPrivate) {
      return { isPrivate: true, _id: userId } as any;
    }
    console.error('Error fetching public profile:', error);
    return null;
  }
};

export const followUser = async (userId: string, token: string): Promise<boolean> => {
  try {
    const data = await apiRequest<any>(`/follows/${userId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return data?.success !== false;
  } catch (error) {
    console.error('Error following user:', error);
    return false;
  }
};

export const unfollowUser = async (userId: string, token: string): Promise<boolean> => {
  try {
    const data = await apiRequest<any>(`/follows/${userId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return data?.success !== false;
  } catch (error) {
    console.error('Error unfollowing user:', error);
    return false;
  }
};

export const getRelationshipStatus = async (userId: string, token: string): Promise<{ isFollowing: boolean; isFriend?: boolean }> => {
  try {
    const data = await apiRequest<any>(`/follows/${userId}/status`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const rel = data?.relationship || data?.data?.relationship || data;
    return { 
      isFollowing: !!(rel?.isFollowing ?? data?.isFollowing),
      isFriend: !!(rel?.isFriend ?? data?.isFriend)
    };
  } catch (error) {
    return { isFollowing: false, isFriend: false };
  }
};

export interface ConnectionUser extends UserProfile {
  relationship?: {
    isFollowing?: boolean;
    isFollowedBy?: boolean;
    canMessage?: boolean;
  };
}

export interface ConnectionsResponse {
  data: ConnectionUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const getUserFollowers = async (userId: string, token?: string | null, page = 1, limit = 20): Promise<ConnectionsResponse | null> => {
  try {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const data = await apiRequest<any>(`/follows/${userId}/followers?page=${page}&limit=${limit}`, {
      headers,
    });
    
    if (data && data.users) {
      return {
        data: data.users.map((u: any) => ({
          ...u.user,
          relationship: u.relationship
        })),
        pagination: data.pagination
      };
    }
    return data || null;
  } catch (error) {
    console.error('Error fetching followers:', error);
    return null;
  }
};

export const getUserFollowing = async (userId: string, token?: string | null, page = 1, limit = 20): Promise<ConnectionsResponse | null> => {
  try {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const data = await apiRequest<any>(`/follows/${userId}/following?page=${page}&limit=${limit}`, {
      headers,
    });
    
    if (data && data.users) {
      return {
        data: data.users.map((u: any) => ({
          ...u.user,
          relationship: u.relationship
        })),
        pagination: data.pagination
      };
    }
    return data || null;
  } catch (error) {
    console.error('Error fetching following:', error);
    return null;
  }
};

export const searchUsers = async (query: string, token?: string | null, page = 1, limit = 20): Promise<UserProfile[]> => {
  try {
    const data = await apiRequest<UserProfile[]>(`/users?search=${encodeURIComponent(query)}&page=${page}&limit=${limit}`, {
      method: 'GET',
      token,
    });
    return data || [];
  } catch (error) {
    console.error('Error searching users:', error);
    return [];
  }
};
