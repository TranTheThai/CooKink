import api from '../api/client';
import type { SaveTargetType } from './saves';
import type { PostItem } from './posts';
import type { RecipeListItem } from './recipes';

export type CollectionType = SaveTargetType;

export interface CollectionItem {
  _id: string;
  id?: string;
  userId: string;
  name: string;
  nameKey?: string | null;
  iconKey?: string;
  colorKey?: string;
  description?: string;
  coverImageUrl?: string;
  itemCount?: number;
  isDefault?: boolean;
  isSystem?: boolean;
  isPublic?: boolean;
  hasTarget?: boolean;
  type: CollectionType;
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionsPageResponse {
  data: CollectionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore?: boolean;
  };
}

export interface CollectionEntry {
  _id: string;
  id?: string;
  collectionId: string;
  userId?: string;
  targetType: CollectionType;
  targetId: string;
  target: RecipeListItem | PostItem;
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionItemsResponse {
  collection: CollectionItem;
  data: CollectionEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

const toAuthHeader = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

const toOptionalAuthHeader = (token?: string) => (token ? toAuthHeader(token) : undefined);

export const listCollections = async (
  params: { type?: CollectionType; targetType?: CollectionType; targetId?: string } = {},
  token: string,
) => {
  const response = await api.get<ApiEnvelope<CollectionItem[]>>('/collections', {
    params,
    headers: toAuthHeader(token),
  });
  return response.data.data;
};

export const listUserPublicCollections = async (
  userId: string,
  params: { search?: string; page?: number; limit?: number } = {},
  token?: string,
) => {
  const response = await api.get<ApiEnvelope<CollectionsPageResponse>>(
    `/users/${encodeURIComponent(userId)}/collections`,
    {
      params,
      headers: toOptionalAuthHeader(token),
    },
  );
  return response.data.data;
};

export const getCollectionItems = async (
  collectionId: string,
  params: { page?: number; limit?: number } = {},
  token?: string,
) => {
  const response = await api.get<ApiEnvelope<CollectionItemsResponse>>(
    `/collections/${encodeURIComponent(collectionId)}/items`,
    {
      params,
      headers: toOptionalAuthHeader(token),
    },
  );
  return response.data.data;
};

export const createCollection = async (
  payload: {
    name: string;
    description?: string;
    coverImageUrl?: string;
    iconKey?: string;
    colorKey?: string;
    isPublic?: boolean;
    type?: CollectionType;
  },
  token: string,
) => {
  const response = await api.post<ApiEnvelope<CollectionItem>>('/collections', payload, {
    headers: toAuthHeader(token),
  });
  return response.data.data;
};

export const updateCollection = async (
  collectionId: string,
  payload: {
    name?: string;
    description?: string;
    coverImageUrl?: string;
    iconKey?: string;
    colorKey?: string;
    isPublic?: boolean;
  },
  token: string,
) => {
  const response = await api.patch<ApiEnvelope<CollectionItem>>(
    `/collections/${collectionId}`,
    payload,
    {
      headers: toAuthHeader(token),
    },
  );
  return response.data.data;
};

export const deleteCollection = async (collectionId: string, token: string) => {
  const response = await api.delete<
    ApiEnvelope<{ deleted: boolean; removedItemCount?: number; removedSaveCount?: number }>
  >(
    `/collections/${encodeURIComponent(collectionId)}`,
    {
      headers: toAuthHeader(token),
    },
  );
  return response.data.data;
};

export const addTargetToCollections = async (
  payload: {
    targetType: CollectionType;
    targetId: string;
    collectionIds?: string[];
  },
  token: string,
) => {
  const response = await api.post<
    ApiEnvelope<{
      saved: boolean;
      saveCreated?: boolean;
      addedCollectionIds?: string[];
    }>
  >('/collections/items', payload, {
    headers: toAuthHeader(token),
  });
  return response.data.data;
};

export const syncTargetCollections = async (
  payload: {
    targetType: CollectionType;
    targetId: string;
    collectionIds?: string[];
  },
  token: string,
) => {
  const response = await api.patch<
    ApiEnvelope<{
      saved: boolean;
      saveCreated?: boolean;
      addedCollectionIds?: string[];
      removedCollectionIds?: string[];
    }>
  >('/collections/items/sync', payload, {
    headers: toAuthHeader(token),
  });
  return response.data.data;
};

export const removeTargetFromCollection = async (
  payload: {
    collectionId: string;
    targetType: CollectionType;
    targetId: string;
  },
  token: string,
) => {
  const response = await api.delete<
    ApiEnvelope<{
      removed: boolean;
      saved: boolean;
    }>
  >(`/collections/${payload.collectionId}/items`, {
    data: {
      targetType: payload.targetType,
      targetId: payload.targetId,
    },
    headers: toAuthHeader(token),
  });
  return response.data.data;
};
