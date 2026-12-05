import api from '../api/client';
import { EMPTY_RELATIONSHIP, type RelationshipStatus } from './follows';
import { type UserProfile, toUserProfile } from './userService';

type UserProfileResponse = {
  success: boolean;
  user: UserProfile;
  relationship: RelationshipStatus;
};

const toAuthHeader = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

const normalizeRelationship = (value: unknown): RelationshipStatus => {
  if (!value || typeof value !== 'object') return { ...EMPTY_RELATIONSHIP };
  const source = value as Record<string, unknown>;
  return {
    isOwnProfile: Boolean(source.isOwnProfile),
    isFollowing: Boolean(source.isFollowing),
    isFollowedBy: Boolean(source.isFollowedBy),
    isFriend: Boolean(source.isFriend),
    canMessage: Boolean(source.canMessage),
  };
};

const normalizeProfilePayload = (data: unknown): UserProfileResponse => {
  const source = (data || {}) as Record<string, unknown>;
  const parsedUser = toUserProfile(source.user);
  if (!parsedUser) {
    throw new Error('INVALID_PROFILE_PAYLOAD');
  }

  return {
    success: Boolean(source.success),
    user: parsedUser,
    relationship: normalizeRelationship(source.relationship),
  };
};

export const usersApi = {
  searchUsers: async (search: string) => {
    const response = await api.get('/users', {
      params: { search },
    });
    const users = Array.isArray(response.data) ? response.data : [];
    return users.map((item) => toUserProfile(item)).filter((item): item is UserProfile => Boolean(item));
  },

  getUserProfile: async (userId: string, token?: string) => {
    const response = await api.get(`/users/${userId}`, {
      headers: toAuthHeader(token),
    });
    return normalizeProfilePayload(response.data);
  },

  getUserProfileByUsername: async (username: string, token?: string) => {
    const response = await api.get(`/users/username/${username}`, {
      headers: toAuthHeader(token),
    });
    return normalizeProfilePayload(response.data);
  },

  getUserProfileByIdentifier: async (identifier: string, token?: string) => {
    const normalizedIdentifier = identifier.trim().replace(/^@+/, '');
    if (!normalizedIdentifier) {
      throw new Error('INVALID_PROFILE_IDENTIFIER');
    }

    try {
      return await usersApi.getUserProfileByUsername(normalizedIdentifier, token);
    } catch (error: any) {
      if (Number(error?.response?.status || 0) !== 404) {
        throw error;
      }
      return usersApi.getUserProfile(normalizedIdentifier, token);
    }
  },

  saveSearchHistory: async (keyword: string, token?: string) => {
    if (!token) return { success: false };
    const response = await api.post(
      '/users/search-history',
      { keyword },
      { headers: toAuthHeader(token) }
    );
    return response.data;
  },
};
