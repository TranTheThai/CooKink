import { apiRequest } from './api';

export type PostRecipeLayout =
  | 'horizontal-grid'
  | 'image-grid'
  | 'featured'
  | 'stack';

export interface PostItem {
  _id?: string;
  id?: string;
  content: string;
  author?: any;
  authorId?: string | any;
  recipeIds?: any[];
  recipeLayout?: PostRecipeLayout;
  likeCount?: number;
  commentCount?: number;
  createdAt?: string;
  isLiked?: boolean;
}

export interface ListPostsParams {
  author?: string;
  owner?: 'me';
  page?: number;
  limit?: number;
  cursor?: string;
  search?: string;
}

export interface ListPostsResponse {
  data: PostItem[];
  pagination?: any;
  hasMore?: boolean;
  nextCursor?: string | null;
}

const mapPostItem = (post: any): PostItem => {
  if (!post) return post;
  return {
    ...post,
    isLiked: !!(post.isLiked || post.liked),
  };
};

export const getPostById = async (id: string, token?: string | null): Promise<PostItem | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${id}`, {
      method: 'GET',
      token,
    });
    const postData = data?.post || data?.data || data;
    return postData ? mapPostItem(postData) : null;
  } catch (error) {
    console.error('Error fetching post detail:', error);
    return null;
  }
};

export const listPosts = async (params: ListPostsParams, token?: string | null): Promise<ListPostsResponse | null> => {
  try {
    const data = await apiRequest<any>('/posts', {
      method: 'GET',
      token,
      query: params as any,
    });
    
    // Support different paginated shapes
    if (Array.isArray(data)) {
      return { data: data.map(mapPostItem) };
    }
    
    if (data?.data || data?.items) {
      return {
        data: (data.data || data.items || []).map(mapPostItem),
        pagination: data.pagination,
        hasMore: data.hasMore,
        nextCursor: data.nextCursor,
      };
    }
    
    return { data: [] };
  } catch (error) {
    if (__DEV__) console.error('Error fetching posts:', error);
    throw error;
  }
};

export const togglePostLike = async (id: string, token: string): Promise<{ isLiked: boolean; likeCount: number } | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${id}/like`, {
      method: 'POST',
      token,
    });
    return {
      isLiked: !!(data?.isLiked || data?.liked),
      likeCount: data?.likeCount ?? 0,
    };
  } catch (error) {
    console.error('Error toggling post like:', error);
    return null;
  }
};

export interface PostCommentItem {
  _id: string;
  id?: string;
  author?: any;
  user?: any;
  content: string;
  likeCount?: number;
  replyCount?: number;
  isLiked?: boolean;
  liked?: boolean;
  createdAt: string;
  parentCommentId?: string;
  rootCommentId?: string;
  replies?: PostCommentItem[];
}

export interface PostCommentsResponse {
  data: PostCommentItem[];
  pagination?: any;
}

export const getPostComments = async (postId: string, page = 1, limit = 20, token?: string | null): Promise<PostCommentsResponse | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${postId}/comments?page=${page}&limit=${limit}`, {
      method: 'GET',
      token,
    });
    
    if (data?.data) {
      return { data: data.data, pagination: data.pagination };
    }
    if (Array.isArray(data)) {
      return { data };
    }
    return { data: [] };
  } catch (error) {
    console.error('Error fetching post comments:', error);
    return null;
  }
};

export const createPostComment = async (postId: string, content: string, token: string, parentCommentId?: string): Promise<PostCommentItem | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${postId}/comments`, {
      method: 'POST',
      token,
      body: JSON.stringify({ content, parentCommentId }),
    });
    return data || null;
  } catch (error) {
    console.error('Error creating post comment:', error);
    return null;
  }
};

export const updatePostComment = async (postId: string, commentId: string, content: string, token: string): Promise<PostCommentItem | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${postId}/comments/${commentId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ content }),
    });
    return data || null;
  } catch (error) {
    console.error('Error updating post comment:', error);
    return null;
  }
};

export const toggleCommentLike = async (postId: string, commentId: string, token: string): Promise<{ isLiked: boolean; likeCount: number } | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${postId}/comments/${commentId}/like`, {
      method: 'POST',
      token,
    });
    return {
      isLiked: !!data?.isLiked,
      likeCount: data?.likeCount ?? 0,
    };
  } catch (error) {
    console.error('Error toggling comment like:', error);
    return null;
  }
};

export const deletePostComment = async (postId: string, commentId: string, token: string): Promise<boolean> => {
  try {
    const data = await apiRequest<any>(`/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      token,
    });
    return data?.success !== false;
  } catch (error) {
    console.error('Error deleting post comment:', error);
    return false;
  }
};

export interface CreatePostPayload {
  content: string;
  recipeIds?: string[];
  visibility?: 'public' | 'private' | 'friends';
}

export const createPost = async (payload: CreatePostPayload, token: string): Promise<PostItem | null> => {
  try {
    const data = await apiRequest<any>('/posts', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
    return data || null;
  } catch (error) {
    console.error('Error creating post:', error);
    return null;
  }
};

export const updatePost = async (
  id: string,
  payload: Partial<CreatePostPayload>,
  token: string
): Promise<PostItem | null> => {
  try {
    const data = await apiRequest<any>(`/posts/${id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
    });
    return data || null;
  } catch (error) {
    console.error('Error updating post:', error);
    return null;
  }
};

export const deletePost = async (id: string, token: string): Promise<boolean> => {
  try {
    const data = await apiRequest<any>(`/posts/${id}`, {
      method: 'DELETE',
      token,
    });
    return data?.success !== false;
  } catch (error) {
    console.error('Error deleting post:', error);
    return false;
  }
};
