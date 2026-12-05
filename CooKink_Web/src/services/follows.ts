import api from '../api/client';
import type { UserProfile } from './userService';

export type RelationshipStatus = {
  isOwnProfile: boolean;
  isFollowing: boolean;
  isFollowedBy: boolean;
  isFriend: boolean;
  canMessage: boolean;
};

export const EMPTY_RELATIONSHIP: RelationshipStatus = {
  isOwnProfile: false,
  isFollowing: false,
  isFollowedBy: false,
  isFriend: false,
  canMessage: false,
};

export type FollowMutationResponse = {
  success: boolean;
  message: string;
  relationship: RelationshipStatus;
};

export type FollowListItem = {
  user: UserProfile;
  relationship: RelationshipStatus | null;
  followedAt: string;
};

export type FollowListResponse = {
  success: boolean;
  users: FollowListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const toAuthHeader = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export const followApi = {
  followUser: async (userId: string, token: string) => {
    const response = await api.post<FollowMutationResponse>(`/follows/${userId}`, null, {
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  unfollowUser: async (userId: string, token: string) => {
    const response = await api.delete<FollowMutationResponse>(`/follows/${userId}`, {
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  getRelationshipStatus: async (userId: string, token: string) => {
    const response = await api.get<{ success: boolean; relationship: RelationshipStatus }>(
      `/follows/${userId}/status`,
      {
        headers: toAuthHeader(token),
      },
    );
    return response.data;
  },

  getFollowers: async (userId: string, page = 1, limit = 20, token?: string) => {
    const response = await api.get<FollowListResponse>(`/follows/${userId}/followers`, {
      params: { page, limit },
      headers: toAuthHeader(token),
    });
    return response.data;
  },

  getFollowing: async (userId: string, page = 1, limit = 20, token?: string) => {
    const response = await api.get<FollowListResponse>(`/follows/${userId}/following`, {
      params: { page, limit },
      headers: toAuthHeader(token),
    });
    return response.data;
  },
};
