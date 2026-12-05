import { apiRequest } from './api';
import type { RecipeItem } from './recipes';
import type { SaveTargetType } from './saves';

export type CollectionType = SaveTargetType;

export interface Collection {
  _id: string;
  id?: string;
  userId: string;
  name: string;
  nameKey?: string;
  iconKey?: string;
  description?: string;
  coverImageUrl?: string;
  itemCount: number;
  isDefault: boolean;
  isSystem: boolean;
  isPublic: boolean;
  type: CollectionType;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionItem {
  _id: string;
  id?: string;
  collectionId: string;
  userId: string;
  targetType: CollectionType;
  targetId: string;
  createdAt: string;
  target: RecipeItem | any;
}

export interface ListCollectionsParams extends Record<string, unknown> {
  type?: CollectionType;
}

export interface ListCollectionItemsParams extends Record<string, unknown> {
  page?: number;
  limit?: number;
}

export interface ListCollectionItemsResponse {
  data: CollectionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export const listCollections = async (params: ListCollectionsParams, token?: string | null): Promise<Collection[]> => {
  const res = await apiRequest<{ data: Collection[] }>('/collections', {
    method: 'GET',
    query: { ...params } as Record<string, any>,
    token,
  });
  return res.data || [];
};

export const listUserPublicCollections = async (
  userId: string,
  params: { search?: string; page?: number; limit?: number },
  token?: string | null
): Promise<{ data: Collection[]; pagination: any }> => {
  const res = await apiRequest<{ data: { data: Collection[]; pagination: any } }>(`/users/${userId}/collections`, {
    method: 'GET',
    query: { ...params } as Record<string, any>,
    token,
  });
  return res.data;
};

export const getCollection = async (id: string, token?: string | null): Promise<Collection> => {
  const res = await apiRequest<{ data: Collection }>(`/collections/${id}`, {
    method: 'GET',
    token,
  });
  return res.data;
};

export const listCollectionItems = async (
  collectionId: string,
  params: ListCollectionItemsParams,
  token?: string | null
): Promise<ListCollectionItemsResponse> => {
  const res = await apiRequest<{ data: ListCollectionItemsResponse }>(`/collections/${collectionId}/items`, {
    method: 'GET',
    query: { ...params } as Record<string, any>,
    token,
  });
  return res.data;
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
  token?: string | null
): Promise<Collection> => {
  const res = await apiRequest<{ data: Collection }>(`/collections/${collectionId}`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  return res.data;
};

export const deleteCollection = async (
  collectionId: string,
  token?: string | null
): Promise<void> => {
  await apiRequest(`/collections/${collectionId}`, {
    method: 'DELETE',
    token,
  });
};
