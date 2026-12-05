import api from '../api/client';
import type { PostRecipeLayout } from '../types/postRecipeLayout';

export type FeedType = 'for-you' | 'latest' | 'following' | 'trending';
export type PostVisibility = 'public' | 'friends' | 'private';

export interface PostAuthor {
  _id?: string;
  id?: string;
  uid?: string;
  displayName?: string;
  name?: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
  bio?: string;
  premium?: {
    isActive: boolean;
    plan?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface PostRecipeAttachment {
  _id?: string;
  id?: string;
  shortId?: string;
  title?: string;
  name?: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  cookTimeMin?: number;
  cookTime?: number | string;
  cookingTime?: number | string;
  difficulty?: string;
  servings?: number;
  servingsText?: string;
  isPublic?: boolean;
  saveCount?: number;
  averageRating?: number;
  rating?: number;
  ratingCount?: number;
  views?: number;
  viewCount?: number;
  ingredientItems?: Array<{
    type?: string;
    ingredientName?: string;
    rawText?: string;
  }>;
  ingredients?: Array<string | { name?: string; ingredientName?: string }>;
  tags?: string[];
  authorId?: string | PostAuthor;
  createdAt?: string;
  updatedAt?: string;
}

export interface PostItem {
  _id: string;
  id?: string;
  authorId?: string | PostAuthor;
  content?: string;
  recipeIds?: Array<string | PostRecipeAttachment>;
  recipeLayout?: PostRecipeLayout | string;
  visibility?: PostVisibility | string;
  isPublic?: boolean;
  likeCount?: number;
  saveCount?: number;
  viewCount?: number;
  views?: number;
  commentCount?: number;
  liked?: boolean;
  saved?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PostCommentItem {
  _id: string;
  id?: string;
  postId?: string;
  userId?: string;
  content?: string;
  status?: 'active' | 'deleted' | string;
  parentCommentId?: string | null;
  rootCommentId?: string | null;
  likeCount?: number;
  replyCount?: number;
  liked?: boolean;
  createdAt?: string;
  updatedAt?: string;
  user?: {
    _id?: string;
    uid?: string;
    displayName?: string;
    name?: string;
    username?: string;
    avatarUrl?: string;
    email?: string;
    bio?: string;
    premium?: {
      isActive: boolean;
      plan?: string;
    };
    createdAt?: string;
    updatedAt?: string;
  } | null;
}

export interface PaginationPayload {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
}

export interface PostListResponse {
  data: PostItem[];
  items?: PostItem[];
  pagination: PaginationPayload;
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface PostCommentListResponse {
  data: PostCommentItem[];
  pagination: PaginationPayload;
}

export interface DeletePostCommentResponse {
  deleted: boolean;
  mode?: 'soft' | 'hard';
  commentId?: string;
}

export interface UpdatePostCommentPayload {
  content: string;
}

export interface TogglePostCommentLikeResponse {
  liked: boolean;
  likeCount: number;
  commentId?: string;
}

export interface TogglePostLikeResponse {
  liked: boolean;
  likeCount: number;
}

interface ListPostsParams {
  owner?: 'me';
  author?: string;
  search?: string;
  feedType?: FeedType;
  page?: number;
  limit?: number;
  cursor?: string | null;
  signal?: AbortSignal;
}

export interface CreatePostPayload {
  content: string;
  recipeIds?: string[];
  recipeLayout?: PostRecipeLayout;
  visibility?: PostVisibility;
}

export type UpdatePostPayload = CreatePostPayload;

interface ListPostCommentsParams {
  page?: number;
  limit?: number;
}

const toAuthHeader = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export const normalizePostVisibility = (value: unknown, isPublic?: unknown): PostVisibility => {
  if (value === 'public' || value === 'friends' || value === 'private') return value;
  return isPublic === false ? 'private' : 'public';
};

export const listPosts = async (params: ListPostsParams = {}, token?: string) => {
  const { signal, ...queryParams } = params;
  const response = await api.get<PostListResponse>('/posts', {
    params: queryParams,
    headers: toAuthHeader(token),
    signal,
  });
  return response.data;
};

export const getPost = async (id: string, token?: string) => {
  const response = await api.get<PostItem>(`/posts/${id}`, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const createPost = async (payload: CreatePostPayload, token: string) => {
  const response = await api.post<PostItem>('/posts', payload, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const updatePost = async (postId: string, payload: UpdatePostPayload, token: string) => {
  const response = await api.patch<PostItem>(`/posts/${postId}`, payload, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const deletePost = async (postId: string, token: string) => {
  const response = await api.delete<{ deleted: boolean }>(`/posts/${postId}`, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const listPostComments = async (
  postId: string,
  params: ListPostCommentsParams = {},
  token?: string,
) => {
  const response = await api.get<PostCommentListResponse>(`/posts/${postId}/comments`, {
    params,
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const createPostComment = async (
  postId: string,
  payload: { content: string; parentCommentId?: string | null },
  token: string,
) => {
  const response = await api.post<PostCommentItem>(`/posts/${postId}/comments`, payload, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const deletePostComment = async (postId: string, commentId: string, token: string) => {
  const response = await api.delete<DeletePostCommentResponse>(`/posts/${postId}/comments/${commentId}`, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const updatePostComment = async (
  postId: string,
  commentId: string,
  payload: UpdatePostCommentPayload,
  token: string,
) => {
  const response = await api.patch<PostCommentItem>(`/posts/${postId}/comments/${commentId}`, payload, {
    headers: toAuthHeader(token),
  });
  return response.data;
};

export const togglePostCommentLike = async (postId: string, commentId: string, token: string) => {
  const response = await api.post<TogglePostCommentLikeResponse>(
    `/posts/${postId}/comments/${commentId}/like`,
    {},
    {
      headers: toAuthHeader(token),
    },
  );
  return response.data;
};

export const togglePostLike = async (postId: string, token: string) => {
  const response = await api.post<TogglePostLikeResponse>(
    `/posts/${postId}/like`,
    { postId },
    {
      headers: toAuthHeader(token),
    },
  );
  return response.data;
};

export const trackPostView = async (postId: string, token?: string) => {
  const response = await api.post<{ counted: boolean; viewCount: number }>(
    `/posts/${postId}/view`,
    {},
    {
      headers: toAuthHeader(token),
    },
  );
  return response.data;
};
