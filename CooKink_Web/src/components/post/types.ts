import type { PostRecipeLayout } from '../../types/postRecipeLayout';
import type { PostVisibility } from '../../services/posts';
import type { SaveToCollectionModalResult } from '../collection/SaveToCollectionModal';

export type RecipeAttachment = {
  id: string;
  shortId?: string;
  title?: string;
  name?: string;
  image?: string;
  images?: string[];
  cookingTime?: string | number;
  difficulty?: string;
  servings?: string | number | { rawText?: string; amount?: number | null; unit?: string } | null;
  views?: string | number;
  rating?: string | number;
  ingredients?: Array<string | { name?: string; ingredientName?: string }>;
  authorName?: string;
  authorAvatar?: string;
  authorHandle?: string;
  description?: string;
  href?: string;
  saved?: boolean;
};

export type Post = {
  id: string;
  authorId?: string;
  postHref?: string;
  authorName: string;
  authorAvatar?: string;
  username?: string;
  premium?: {
    isActive: boolean;
    plan?: string | null;
  };
  createdAt?: string;
  visibility?: PostVisibility;
  isPublic?: boolean;
  content?: string;
  hashtags?: string[];
  recipes?: RecipeAttachment[];
  recipeLayout?: PostRecipeLayout;
  likeCount?: number;
  commentCount?: number;
  liked?: boolean;
  saved?: boolean;
  commentHref?: string;
  onLike?: () => void;
  onComment?: () => void;
  onSave?: () => void;
  onSavedChange?: (result: SaveToCollectionModalResult & { postId: string }) => void;
  onShare?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export type PostComment = {
  id: string;
  parentCommentId?: string | null;
  rootCommentId?: string | null;
  replyToUserId?: string | null;
  replyToUserName?: string | null;
  authorId?: string;
  authorName: string;
  authorAvatar?: string;
  premium?: {
    isActive: boolean;
    plan?: string | null;
  };
  createdAt?: string;
  sortTime?: number;
  content: string;
  status?: 'active' | 'deleted';
  canDelete?: boolean;
  likeCount?: number;
  liked?: boolean;
};
