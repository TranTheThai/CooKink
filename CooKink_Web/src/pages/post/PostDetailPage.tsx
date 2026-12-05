import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CommentPanel from '../../components/post/CommentPanel';
import CreatePostModal, { type EditPostInitialData } from '../../components/post/CreatePostModal';
import PostDetailCard from '../../components/post/PostDetailCard';
import type {
  Post as PostModel,
  PostComment as PostCommentModel,
  RecipeAttachment,
} from '../../components/post/types';
import BackButton from '../../components/navigation/BackButton';
import {
  createPostComment,
  deletePostComment,
  getPost,
  listPostComments,
  normalizePostVisibility,
  trackPostView,
  togglePostCommentLike,
  togglePostLike,
  updatePostComment,
  updatePost,
  type CreatePostPayload,
  type PostCommentItem,
  type PostItem,
} from '../../services/posts';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { usersApi } from '../../services/users';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { toDisplayUsername } from '../../services/userService';
import { normalizePostRecipeLayout } from '../../types/postRecipeLayout';
import i18n from '../../i18n';
import ShareModal from '../../components/share/ShareModal';
import { type SharePayload } from '../../utils/share';
import { getRecipeDetailPath } from '../../utils/recipeIdentity';
import { resolvePostSavedState, type PostSavedState } from '../../utils/postCollections';

const PAGE_SIZE = 20;

type SortOrder = 'newest' | 'oldest' | 'mine';

type ReplyTarget = {
  commentId: string;
  authorName: string;
} | null;

type PostAuthorView = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  premium?: { isActive: boolean; plan?: string | null };
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const isImageSource = (value: string) =>
  /^(https?:\/\/|data:image\/|blob:|\/)/i.test(value) ||
  /\.(png|jpe?g|webp|gif|avif|svg)(?:[?#].*)?$/i.test(value);

const toImageSource = (value: unknown) => {
  const source = toNonEmptyString(value);
  return source && isImageSource(source) ? source : '';
};

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const extractObjectId = (value: unknown): string => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (!value || typeof value !== 'object') return '';

  const source = value as { _id?: string; id?: string; toString?: () => string };
  const direct = toNonEmptyString(source._id) || toNonEmptyString(source.id);
  if (direct) return direct;
  if (typeof source.toString === 'function') {
    const raw = source.toString();
    return raw && raw !== '[object Object]' ? raw : '';
  }
  return '';
};

const extractHashtags = (value: unknown) => {
  const text = toNonEmptyString(value);
  if (!text) return [];
  const matches = text.match(/#[^\s#]+/g) || [];
  return Array.from(
    new Set(matches.map((item) => item.trim().replace(/[.,!?;:]+$/, '')).filter(Boolean)),
  );
};

const toDisplayPostHandle = (username: unknown, uid: unknown) => {
  const normalized = toNonEmptyString(username).replace(/^@+/, '');
  const seed = toNonEmptyString(uid);
  if (!normalized && !seed) return '';
  return toDisplayUsername(normalized, seed);
};

const extractPostAuthor = (authorField: unknown): PostAuthorView => {
  if (!authorField) {
    return {
      id: '',
      name: i18n.t('post.detail.userFallbackName'),
      handle: '',
      avatarUrl: '',
    };
  }

  if (typeof authorField === 'string') {
    const id = toNonEmptyString(authorField);
    return {
      id,
      name: i18n.t('post.detail.userFallbackName'),
      handle: '',
      avatarUrl: '',
    };
  }

  if (typeof authorField !== 'object') {
    return {
      id: '',
      name: i18n.t('post.detail.userFallbackName'),
      handle: '',
      avatarUrl: '',
    };
  }

  const author = authorField as {
    _id?: string;
    id?: string;
    uid?: string;
    displayName?: string;
    name?: string;
    avatarUrl?: string;
    avatar?: string;
    username?: string;
    premium?: { isActive: boolean; plan?: string | null };
  };
  const authorId = toNonEmptyString(author._id || author.id || author.uid);
  const uid = toNonEmptyString(author.uid) || authorId;
  const handle = toDisplayPostHandle(author.username, uid);
  const name =
    toNonEmptyString(author.displayName || author.name) ||
    handle ||
    i18n.t('post.detail.userFallbackName');

  return {
    id: authorId,
    name,
    handle,
    avatarUrl: toNonEmptyString(author.avatarUrl) || toNonEmptyString(author.avatar),
    premium: author.premium,
  };
};

const mapAttachedRecipes = (items: unknown): RecipeAttachment[] => {
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const source = item as {
        _id?: string | { toString?: () => string };
        id?: string;
        shortId?: string;
        title?: string;
        name?: string;
        description?: string;
        coverImageUrl?: string;
        coverImage?: string;
        image?: string;
        imageUrl?: string;
        thumbnail?: string;
        images?: unknown[];
        cookTimeMin?: number;
        cookTime?: number | string;
        cookingTime?: number | string;
        difficulty?: string;
        servings?: number;
        servingsText?: string;
        saveCount?: number;
        averageRating?: number;
        rating?: number;
        views?: number;
        viewCount?: number;
        ingredientItems?: Array<{
          type?: string;
          ingredientName?: string;
          rawText?: string;
        }>;
        ingredients?: Array<string | { name?: string; ingredientName?: string }>;
        tags?: string[];
        authorId?: unknown;
      };
      const id = extractObjectId(source._id) || toNonEmptyString(source.id);
      if (!id) return null;

      const galleryImages = Array.isArray(source.images)
        ? source.images.map((item) => toImageSource(item)).filter(Boolean)
        : [];
      const coverImage = toImageSource(source.coverImageUrl);
      const fallbackImages = [
        source.coverImage,
        source.image,
        source.imageUrl,
        source.thumbnail,
      ]
        .map((item) => toImageSource(item))
        .filter(Boolean);
      const normalizedImages = Array.from(
        new Set([coverImage, ...galleryImages, ...fallbackImages].filter(Boolean)),
      );
      const image = normalizedImages[0] || '';
      const rawImages = Array.isArray(source.images)
        ? source.images.map((item) => toImageSource(item)).filter(Boolean)
        : [];
      const cookTimeMin = toFiniteNumber(source.cookTimeMin, NaN);
      const altCookTimeNumber = toFiniteNumber(source.cookingTime ?? source.cookTime, NaN);
      const cookTimeText =
        toNonEmptyString(source.cookingTime) || toNonEmptyString(source.cookTime);
      const normalizedCookTime =
        Number.isFinite(cookTimeMin) && cookTimeMin > 0
          ? Math.round(cookTimeMin)
          : Number.isFinite(altCookTimeNumber) && altCookTimeNumber > 0
            ? Math.round(altCookTimeNumber)
            : cookTimeText || undefined;

      const servings = toFiniteNumber(source.servings, NaN);
      const servingsText = toNonEmptyString(source.servingsText);
      const normalizedServings =
        Number.isFinite(servings) && servings > 0
          ? Math.round(servings)
          : servingsText || undefined;

      const difficultyText = toNonEmptyString(source.difficulty).toLowerCase();
      const difficulty =
        difficultyText.includes('easy') || difficultyText.includes('dễ')
          ? i18n.t('search.easy')
          : difficultyText.includes('hard') || difficultyText.includes('khó')
            ? i18n.t('search.hard')
            : i18n.t('search.medium');

      const namesFromIngredientsField = Array.isArray(source.ingredients)
        ? source.ingredients
            .map((ingredient) => {
              if (typeof ingredient === 'string') return '';
              if (!ingredient || typeof ingredient !== 'object') return '';
              return toNonEmptyString(ingredient.ingredientName);
            })
            .filter(Boolean)
        : [];

      const namesFromIngredientItems = Array.isArray(source.ingredientItems)
        ? source.ingredientItems
            .filter((ingredient) => ingredient?.type !== 'section')
            .map((ingredient) => toNonEmptyString(ingredient?.ingredientName))
            .filter(Boolean)
        : [];

      const ingredientNames =
        namesFromIngredientItems.length > 0 ? namesFromIngredientItems : namesFromIngredientsField;
      const recipeAuthor = extractPostAuthor(source.authorId);

      return {
        id,
        shortId: toNonEmptyString(source.shortId),
        href: getRecipeDetailPath(source) || `/recipe/${id}`,
        title:
          toNonEmptyString(source.title) ||
          toNonEmptyString(source.name) ||
          i18n.t('post.detail.newRecipe'),
        name: toNonEmptyString(source.name),
        description: toNonEmptyString(source.description),
        image,
        images: rawImages,
        cookingTime: normalizedCookTime,
        servings: normalizedServings,
        difficulty,
        rating: toFiniteNumber(source.averageRating ?? source.rating, NaN),
        views: toFiniteNumber(source.viewCount ?? source.views ?? source.saveCount, NaN),
        ingredients: Array.from(new Set(ingredientNames)),
        authorName: recipeAuthor.name,
        authorAvatar: recipeAuthor.avatarUrl,
        authorHandle: recipeAuthor.handle,
      } as RecipeAttachment;
    })
    .filter((item): item is RecipeAttachment => Boolean(item));
};

const mapComment = (item: PostCommentItem, currentUserId: string): PostCommentModel | null => {
  const id = toNonEmptyString(item._id) || toNonEmptyString(item.id);
  if (!id) return null;
  const rawTime = new Date(toNonEmptyString(item.createdAt || item.updatedAt) || 0).getTime();
  const authorId = extractObjectId((item as PostCommentItem & { userId?: unknown }).userId);
  const status = toNonEmptyString(item.status).toLowerCase() === 'deleted' ? 'deleted' : 'active';
  const content =
    status === 'deleted'
      ? i18n.t('post.detail.deletedCommentContent')
      : toNonEmptyString(item.content);

  const rootCommentId = extractObjectId((item as any).rootCommentId) || null;
  const replyToUserRaw = (item as any).replyToUserId;
  const replyToUserId = extractObjectId(replyToUserRaw) || null;
  const replyToUserName =
    replyToUserRaw && typeof replyToUserRaw === 'object'
      ? toNonEmptyString(replyToUserRaw.displayName || replyToUserRaw.name)
      : null;

  return {
    id,
    parentCommentId:
      extractObjectId((item as PostCommentItem & { parentCommentId?: unknown }).parentCommentId) ||
      null,
    rootCommentId,
    replyToUserId,
    replyToUserName,
    authorId,
    authorName:
      toNonEmptyString(item.user?.displayName || item.user?.name) ||
      i18n.t('post.detail.defaultUser'),
    authorAvatar: toNonEmptyString(item.user?.avatarUrl),
    premium: item.user?.premium,
    createdAt: toNonEmptyString(item.createdAt || item.updatedAt),
    sortTime: Number.isFinite(rawTime) ? rawTime : 0,
    content,
    status,
    canDelete: Boolean(currentUserId) && authorId === currentUserId && status === 'active',
    likeCount: toFiniteNumber(item.likeCount),
    liked: Boolean(item.liked),
  };
};

const compareByCreatedAt = (a: PostCommentModel, b: PostCommentModel, order: SortOrder) => {
  const aTime = toFiniteNumber(a.sortTime);
  const bTime = toFiniteNumber(b.sortTime);
  if (order === 'oldest') return aTime - bTime;
  return bTime - aTime;
};

export default function PostDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { token, user } = useAuth();
  const { success, error: showErrorToast, warning } = useToast();

  const [post, setPost] = useState<PostItem | null>(null);
  const [comments, setComments] = useState<PostCommentItem[]>([]);
  const [commentPage, setCommentPage] = useState(1);
  const [hasMoreComments, setHasMoreComments] = useState(false);
  const [isLoadingPost, setIsLoadingPost] = useState(true);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState('');
  const [likingCommentIds, setLikingCommentIds] = useState<string[]>([]);
  const [isTogglingPostLike, setIsTogglingPostLike] = useState(false);
  const [isPostSaved, setIsPostSaved] = useState(false);
  const [isTogglingPostSave, setIsTogglingPostSave] = useState(false);
  const [isPostCollectionModalOpen, setIsPostCollectionModalOpen] = useState(false);
  const [postSavedState, setPostSavedState] = useState<PostSavedState>({
    savedCollectionId: '',
    hasSavedCollections: false,
    isDefaultSaved: false,
  });
  const [loadError, setLoadError] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [replyTarget, setReplyTarget] = useState<ReplyTarget>(null);
  const [focusCommentInputToken, setFocusCommentInputToken] = useState(0);
  const [postAuthor, setPostAuthor] = useState<PostAuthorView | null>(null);
  const [editingPost, setEditingPost] = useState<EditPostInitialData | null>(null);
  const [isEditPostOpen, setIsEditPostOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const commentSectionRef = useRef<HTMLDivElement>(null);
  const trackedViewPostIdsRef = useRef<Record<string, boolean>>({});

  const focusCommentSection = () => {
    commentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setFocusCommentInputToken((prev) => prev + 1);
  };

  useEffect(() => {
    if (!id) {
      setLoadError(t('post.detail.notFoundError'));
      setIsLoadingPost(false);
      return;
    }

    let cancelled = false;

    const fetchPost = async () => {
      setIsLoadingPost(true);
      setLoadError('');
      try {
        const response = await getPost(id, token || undefined);
        if (!cancelled) setPost(response);
      } catch (error: any) {
        if (!cancelled) {
          setLoadError(
            error?.response?.data?.message || error?.message || t('post.detail.loadPostError'),
          );
        }
      } finally {
        if (!cancelled) setIsLoadingPost(false);
      }
    };

    void fetchPost();
    return () => {
      cancelled = true;
    };
  }, [id, token, t]);

  useEffect(() => {
    if (!post) {
      setPostAuthor(null);
      return;
    }

    const embeddedAuthor = extractPostAuthor(post.authorId);
    setPostAuthor(embeddedAuthor);
    if (!embeddedAuthor.id) return;

    let cancelled = false;

    const fetchAuthor = async () => {
      try {
        const response = await usersApi.getUserProfile(embeddedAuthor.id, token || undefined);
        if (cancelled) return;

        const profile = response.user;
        const profileId =
          toNonEmptyString(profile._id) || toNonEmptyString(profile.id) || embeddedAuthor.id;
        const profileUid = toNonEmptyString(profile.uid) || profileId;
        const profileHandle = toDisplayPostHandle(profile.username, profileUid);
        const profileName =
          toNonEmptyString(profile.displayName || profile.name) ||
          profileHandle ||
          embeddedAuthor.name;
        const profileAvatar =
          toNonEmptyString(profile.avatarUrl) ||
          toNonEmptyString(profile.avatar) ||
          embeddedAuthor.avatarUrl;

        setPostAuthor({
          id: profileId,
          name: profileName,
          handle: profileHandle,
          avatarUrl: profileAvatar,
          premium: profile.premium,
        });
      } catch {
        if (!cancelled) setPostAuthor(embeddedAuthor);
      }
    };

    void fetchAuthor();
    return () => {
      cancelled = true;
    };
  }, [post, token]);

  const fetchCommentsPage = async (page: number, append: boolean) => {
    if (!id) return;

    setIsLoadingComments(true);
    try {
      const response = await listPostComments(id, { page, limit: PAGE_SIZE }, token || undefined);
      const next = response.data || [];
      const totalPages = toFiniteNumber(response.pagination?.totalPages, 1);
      setHasMoreComments(page < totalPages);
      setCommentPage(page);
      setComments((prev) => {
        if (!append) return next;
        const existing = new Set(
          prev.map((item) => toNonEmptyString(item._id) || toNonEmptyString(item.id)),
        );
        const merged = [...prev];
        next.forEach((item) => {
          const key = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (key && !existing.has(key)) merged.push(item);
        });
        return merged;
      });
    } catch (error: any) {
      showErrorToast({
        title: t('post.detail.loadCommentsFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setIsLoadingComments(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    void fetchCommentsPage(1, false);
  }, [id, token]);

  useEffect(() => {
    if (!id || trackedViewPostIdsRef.current[id]) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled || trackedViewPostIdsRef.current[id]) return;
      trackedViewPostIdsRef.current[id] = true;
      try {
        const response = await trackPostView(id, token || undefined);
        if (cancelled || typeof response?.viewCount !== 'number') return;
        setPost((prev) => (prev ? { ...prev, viewCount: response.viewCount } : prev));
      } catch {
        delete trackedViewPostIdsRef.current[id];
        // silent - không chặn đọc bài
      }
    }, 1200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, token]);

  useEffect(() => {
    let cancelled = false;
    const loadSavedPostState = async () => {
      const targetPostId =
        toNonEmptyString(post?._id) || toNonEmptyString(post?.id) || toNonEmptyString(id);
      if (!targetPostId || !token) {
        setIsPostSaved(false);
        setPostSavedState({
          savedCollectionId: '',
          hasSavedCollections: false,
          isDefaultSaved: false,
        });
        return;
      }
      try {
        const response = await listCollections(
          { type: 'post', targetType: 'post', targetId: targetPostId },
          token,
        );
        if (cancelled) return;
        const nextState = resolvePostSavedState(response);
        setPostSavedState(nextState);
        setIsPostSaved(nextState.hasSavedCollections);
      } catch {
        if (!cancelled) setIsPostSaved(false);
      }
    };
    void loadSavedPostState();
    return () => {
      cancelled = true;
    };
  }, [id, post?._id, post?.id, token]);

  const loadPostSavedState = useCallback(async () => {
    const targetPostId =
      toNonEmptyString(post?._id) || toNonEmptyString(post?.id) || toNonEmptyString(id);
    if (!targetPostId || !token) {
      setIsPostSaved(false);
      setPostSavedState({
        savedCollectionId: '',
        hasSavedCollections: false,
        isDefaultSaved: false,
      });
      return null;
    }

    const response = await listCollections(
      { type: 'post', targetType: 'post', targetId: targetPostId },
      token,
    );
    const nextState = resolvePostSavedState(response);
    setPostSavedState(nextState);
    setIsPostSaved(nextState.hasSavedCollections);
    return nextState;
  }, [id, post?._id, post?.id, token]);

  const handleSubmitComment = async (content: string, parentCommentId?: string | null) => {
    if (!id) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginCommentMessage'),
      });
      return;
    }

    const normalized = content.trim();
    if (!normalized) return;

    setIsSubmittingComment(true);
    try {
      const response = await createPostComment(id, { content: normalized, parentCommentId }, token);
      
      if (replyTarget && !(response as any).replyToUserId?.name && !(response as any).replyToUserId?.displayName) {
        (response as any).replyToUserId = { name: replyTarget.authorName };
      }

      setComments((prev) => [response, ...prev]);
      setReplyTarget(null);
      setPost((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          commentCount: toFiniteNumber(prev.commentCount) + 1,
        };
      });
      success({
        title: t('post.detail.commentSentTitle'),
        message: t('post.detail.commentSentMessage'),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('post.detail.commentFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (comment: PostCommentModel) => {
    if (!id) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginCommentMessage'),
      });
      return;
    }
    if (!comment.canDelete) return;

    const confirmed = window.confirm(t('post.detail.deleteCommentConfirm'));
    if (!confirmed) return;

    setDeletingCommentId(comment.id);
    try {
      await deletePostComment(id, comment.id, token);
      if (replyTarget?.commentId === comment.id) setReplyTarget(null);
      await fetchCommentsPage(1, false);
      setPost((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          commentCount: Math.max(toFiniteNumber(prev.commentCount) - 1, 0),
        };
      });
      success({
        title: t('post.detail.deletedCommentTitle'),
        message: t('post.detail.deletedCommentMessage'),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('post.detail.deleteCommentFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setDeletingCommentId('');
    }
  };

  const handleEditComment = async (comment: PostCommentModel, content: string) => {
    if (!id) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginCommentMessage'),
      });
      throw new Error('Missing token');
    }
    if (!comment.canDelete) {
      throw new Error('Forbidden');
    }

    const normalized = content.trim();
    if (!normalized) {
      throw new Error('Missing content');
    }

    try {
      const updated = await updatePostComment(id, comment.id, { content: normalized }, token);
      const updatedId = toNonEmptyString(updated._id) || toNonEmptyString(updated.id) || comment.id;
      setComments((prev) =>
        prev.map((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (itemId !== updatedId) return item;
          return {
            ...item,
            ...updated,
            _id: updated._id || item._id,
            id: updated.id || item.id,
            content: normalized,
          };
        }),
      );
      success({
        title: t('post.detail.updatedCommentTitle'),
        message: t('post.detail.updatedCommentMessage'),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('post.detail.updateCommentFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
      throw error;
    }
  };

  const handleToggleCommentLike = async (comment: PostCommentModel) => {
    if (!id) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginCommentMessage'),
      });
      return;
    }
    if (comment.status === 'deleted') return;
    if (likingCommentIds.includes(comment.id)) return;

    const targetId = comment.id;
    const previousEntry = comments.find((item) => {
      const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
      return itemId === targetId;
    });
    if (!previousEntry) return;

    const previousLiked = Boolean(previousEntry.liked);
    const previousLikeCount = toFiniteNumber(previousEntry.likeCount);
    const optimisticLiked = !previousLiked;
    const optimisticLikeCount = Math.max(previousLikeCount + (optimisticLiked ? 1 : -1), 0);

    setLikingCommentIds((prev) => [...prev, targetId]);
    setComments((prev) =>
      prev.map((item) => {
        const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
        if (itemId !== targetId) return item;
        return {
          ...item,
          liked: optimisticLiked,
          likeCount: optimisticLikeCount,
        };
      }),
    );

    try {
      const response = await togglePostCommentLike(id, targetId, token);
      setComments((prev) =>
        prev.map((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (itemId !== targetId) return item;
          return {
            ...item,
            liked: Boolean(response.liked),
            likeCount: toFiniteNumber(response.likeCount, optimisticLikeCount),
          };
        }),
      );
    } catch (error: any) {
      setComments((prev) =>
        prev.map((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (itemId !== targetId) return item;
          return {
            ...item,
            liked: previousLiked,
            likeCount: previousLikeCount,
          };
        }),
      );
      showErrorToast({
        title: t('post.detail.likeCommentFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setLikingCommentIds((prev) => prev.filter((item) => item !== targetId));
    }
  };

  const handleTogglePostLike = useCallback(async () => {
    const currentPost = post;
    if (!currentPost) return;

    const postId = toNonEmptyString(currentPost._id) || toNonEmptyString(currentPost.id);
    if (!postId) return;

    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginLikePostMessage'),
      });
      return;
    }

    if (isTogglingPostLike) return;

    const previousLiked = Boolean(currentPost.liked);
    const previousLikeCount = toFiniteNumber(currentPost.likeCount);
    const optimisticLiked = !previousLiked;
    const optimisticLikeCount = Math.max(previousLikeCount + (optimisticLiked ? 1 : -1), 0);

    setIsTogglingPostLike(true);
    setPost((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        liked: optimisticLiked,
        likeCount: optimisticLikeCount,
      };
    });

    try {
      const response = await togglePostLike(postId, token);
      setPost((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          liked: Boolean(response.liked),
          likeCount: toFiniteNumber(response.likeCount, optimisticLikeCount),
        };
      });
    } catch (error: any) {
      setPost((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          liked: previousLiked,
          likeCount: previousLikeCount,
        };
      });
      showErrorToast({
        title: t('post.detail.likePostFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setIsTogglingPostLike(false);
    }
  }, [isTogglingPostLike, post, showErrorToast, t, token, warning]);

  const handleTogglePostSave = useCallback(async () => {
    const currentPost = post;
    if (!currentPost) return;
    const postId = toNonEmptyString(currentPost._id) || toNonEmptyString(currentPost.id);
    if (!postId) return;

    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginSavePostMessage'),
      });
      return;
    }
    if (isTogglingPostSave) return;

    if (isPostSaved || postSavedState.hasSavedCollections) {
      setIsPostCollectionModalOpen(true);
      return;
    }

    setIsTogglingPostSave(true);
    try {
      const currentSavedState = await loadPostSavedState();

      if (currentSavedState?.hasSavedCollections) {
        setIsPostCollectionModalOpen(true);
        return;
      }

      const nextSavedCollectionId =
        currentSavedState?.savedCollectionId || postSavedState.savedCollectionId || '';

      if (!nextSavedCollectionId) {
        throw new Error('Post collection not found');
      }

      const response = await addTargetToCollections(
        {
          targetType: 'post',
          targetId: postId,
          collectionIds: [nextSavedCollectionId],
        },
        token,
      );

      setPostSavedState({
        savedCollectionId: nextSavedCollectionId,
        hasSavedCollections: true,
        isDefaultSaved: true,
      });
      setIsPostSaved(Boolean(response.saved));
      success({
        title: t('collections.modal.savedTitle'),
        message: t('collections.modal.savedMessage', {
          target: t('collections.modal.postLabel').toLowerCase(),
        }),
      });
    } catch (error: any) {
      if (error?.message !== 'Post collection not found') {
        void loadPostSavedState();
      }
      showErrorToast({
        title: t('post.detail.savePostFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setIsTogglingPostSave(false);
    }
  }, [
    isPostSaved,
    isTogglingPostSave,
    loadPostSavedState,
    post,
    postSavedState,
    showErrorToast,
    success,
    t,
    token,
    warning,
  ]);

  const handlePostCollectionSavedChange = useCallback(
    (result: SaveToCollectionModalResult) => {
      setIsPostSaved(result.saved);
      setPostSavedState((prev) => ({
        ...prev,
        hasSavedCollections: result.saved,
        isDefaultSaved: prev.savedCollectionId
          ? result.collectionIds.includes(prev.savedCollectionId)
          : result.saved,
      }));
      void loadPostSavedState();
    },
    [loadPostSavedState],
  );

  const currentUserId =
    toNonEmptyString(user?._id) || toNonEmptyString(user?.id) || toNonEmptyString(user?.uid);
  const currentUserIds = useMemo(
    () => [user?._id, user?.id, user?.uid].map((value) => toNonEmptyString(value)).filter(Boolean),
    [user],
  );

  const handleCloseEditPostModal = () => {
    setIsEditPostOpen(false);
    setEditingPost(null);
  };

  const handleSubmitEditPost = async (payload: CreatePostPayload) => {
    if (!editingPost || !token) {
      throw new Error('Missing token');
    }

    const updated = await updatePost(editingPost.id, payload, token);
    setPost((prev) => {
      if (!prev) return updated;
      return {
        ...prev,
        ...updated,
        _id: updated._id || prev._id,
        id: updated.id || prev.id,
      };
    });
  };

  const postModel = useMemo<PostModel | null>(() => {
    if (!post) return null;
    const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
    if (!postId) return null;
    const postTitle =
      toNonEmptyString(post.content).slice(0, 120) || t('post.detail.defaultPostTitle');
    const attachedRecipes = mapAttachedRecipes(post.recipeIds).map((recipe) => {
      const params = new URLSearchParams();
      params.set('from', 'post');
      params.set('postId', postId);
      params.set('postTitle', postTitle);
      const recipePath =
        getRecipeDetailPath(
          { _id: recipe.id, shortId: recipe.shortId, title: recipe.title || recipe.name },
          '/recipes',
        ) || `/recipes/${encodeURIComponent(recipe.shortId || recipe.id)}`;
      return {
        ...recipe,
        href: `${recipePath}?${params.toString()}`,
      };
    });

    const author = postAuthor || extractPostAuthor(post.authorId);
    const postAuthorIds = [author.id, extractObjectId(post.authorId)].filter(Boolean);
    const canEditPost = currentUserIds.some((userId) => postAuthorIds.includes(userId));
    const visibility = normalizePostVisibility(post.visibility, post.isPublic);
    return {
      id: postId,
      authorId: author.id || extractObjectId(post.authorId),
      authorName: author.name,
      authorAvatar: author.avatarUrl,
      username: author.handle,
      premium: author.premium,
      createdAt: toNonEmptyString(post.createdAt || post.updatedAt),
      visibility,
      isPublic: visibility === 'public',
      content: toNonEmptyString(post.content),
      hashtags: extractHashtags(post.content),
      recipes: attachedRecipes,
      recipeLayout: normalizePostRecipeLayout(post.recipeLayout),
      likeCount: toFiniteNumber(post.likeCount),
      liked: Boolean(post.liked),
      commentCount: toFiniteNumber(post.commentCount),
      saved: isPostSaved,
      onLike: () => {
        void handleTogglePostLike();
      },
      onSave: () => {
        void handleTogglePostSave();
      },
      onShare: () => {
        const link = typeof window !== 'undefined' ? window.location.href : '';
        setSharePayload({
          type: 'post',
          id: postId,
          title: postTitle,
          description: toNonEmptyString(post.content).slice(0, 200),
          coverImage: author.avatarUrl,
          authorName: author.name,
          url: link,
        });
        setIsShareModalOpen(true);
      },
      onEdit: canEditPost
        ? () => {
            setEditingPost({
              id: postId,
              content: toNonEmptyString(post.content),
              recipeIds: attachedRecipes.map((recipe) => recipe.id),
              recipeLayout: normalizePostRecipeLayout(post.recipeLayout),
              visibility,
            });
            setIsEditPostOpen(true);
          }
        : undefined,
    };
  }, [
    currentUserIds,
    handleTogglePostLike,
    handleTogglePostSave,
    isPostSaved,
    post,
    postAuthor,
    t,
  ]);

  const mappedComments = useMemo(
    () =>
      comments
        .map((item) => mapComment(item, currentUserId))
        .filter((item): item is PostCommentModel => Boolean(item)),
    [comments, currentUserId],
  );

  const sortedTopLevelComments = useMemo(() => {
    const topLevel = mappedComments.filter((item) => !item.parentCommentId);
    if (sortOrder === 'mine') {
      if (!currentUserId) return [];
      return topLevel
        .filter((item) => item.authorId === currentUserId)
        .sort((a, b) => compareByCreatedAt(a, b, 'newest'));
    }
    return [...topLevel].sort((a, b) => compareByCreatedAt(a, b, sortOrder));
  }, [currentUserId, mappedComments, sortOrder]);

  const repliesByRoot = useMemo(() => {
    const grouped: Record<string, PostCommentModel[]> = {};
    mappedComments
      .filter((item) => Boolean(item.parentCommentId))
      .forEach((item) => {
        const rootId = item.rootCommentId || item.parentCommentId;
        if (rootId) {
          grouped[rootId] = grouped[rootId] || [];
          grouped[rootId].push(item);
        }
      });

    Object.keys(grouped).forEach((key) => {
      grouped[key].sort((a, b) => compareByCreatedAt(a, b, 'oldest'));
    });

    return grouped;
  }, [mappedComments]);

  const visibleCommentCount = Math.max(
    toFiniteNumber(post?.commentCount),
    mappedComments.filter((item) => item.status !== 'deleted').length,
  );

  const canLoadMore = hasMoreComments && !isLoadingComments;
  const selectedRecipeId = toNonEmptyString(searchParams.get('recipeId'));

  return (
    <div className="post-detail-page box-border h-full min-h-0 overflow-auto bg-gradient-to-br from-[#F8FAFF] to-[#EEF3FF] text-slate-900 dark:from-[#0b1120] dark:via-[#101827] dark:to-[#172237] dark:text-[#eef4ff]">
      <div className="mx-auto w-full max-w-[1500px] px-4 py-4 sm:px-5 lg:px-7 lg:py-6">
        <div className="mb-4">
          <BackButton fallbackTo="/?tab=explore" />
        </div>

        {isLoadingPost ? (
          <div className="post-detail-panel grid min-h-[280px] place-items-center rounded-[28px] border border-slate-200/70 bg-white/90 p-5 shadow-[0_24px_80px_rgba(99,102,241,0.10)] backdrop-blur dark:border-[#33415f] dark:bg-[#101827]/94 dark:shadow-[0_24px_80px_rgba(0,0,0,0.46)]">
            <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-slate-600 dark:text-[#9cadcf]">
              <Loader2 size={16} className="animate-spin" />
              {t('post.detail.loadingPost')}
            </div>
          </div>
        ) : loadError || !postModel ? (
          <div className="post-detail-panel rounded-[28px] border border-red-300/70 bg-white/90 px-5 py-6 text-red-600 shadow-[0_24px_80px_rgba(99,102,241,0.10)] backdrop-blur dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:shadow-[0_24px_80px_rgba(0,0,0,0.46)]">
            <div className="text-[16px] font-semibold">{t('post.detail.loadPostErrorTitle')}</div>
            <div className="mt-1 text-[14px]">{loadError || t('post.detail.postDoesNotExist')}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:min-h-0 lg:grid-cols-[minmax(0,1.58fr)_minmax(0,1fr)] lg:items-stretch">
            <div className="min-w-0">
              <PostDetailCard
                post={postModel}
                onComment={focusCommentSection}
                initialRecipeId={selectedRecipeId}
              />
            </div>

            <div ref={commentSectionRef} className="min-h-0 min-w-0 lg:relative lg:h-full">
              <CommentPanel
                comments={sortedTopLevelComments}
                repliesByRoot={repliesByRoot}
                totalCount={visibleCommentCount}
                sortOrder={sortOrder}
                onSortChange={setSortOrder}
                onToggleLikeComment={handleToggleCommentLike}
                likingCommentIds={likingCommentIds}
                onReplySelect={(comment) => {
                  if (comment.status === 'deleted') return;
                  setReplyTarget({ commentId: comment.id, authorName: comment.authorName });
                  focusCommentSection();
                }}
                onDeleteComment={handleDeleteComment}
                onEditComment={handleEditComment}
                deletingCommentId={deletingCommentId}
                replyTarget={replyTarget}
                onCancelReply={() => setReplyTarget(null)}
                onSubmitComment={handleSubmitComment}
                isSubmittingComment={isSubmittingComment}
                canLoadMore={canLoadMore}
                isLoadingComments={isLoadingComments}
                onLoadMore={() => {
                  void fetchCommentsPage(commentPage + 1, true);
                }}
                currentUserAvatar={
                  toNonEmptyString(user?.avatarUrl) || toNonEmptyString(user?.avatar)
                }
                currentUserPremium={user?.premium?.isActive}
                currentUserName={(() => {
                  const displayName =
                    toNonEmptyString(user?.displayName) || toNonEmptyString(user?.name);
                  const userId = toNonEmptyString(user?.id) || toNonEmptyString(user?.uid);
                  return displayName && userId
                    ? `${displayName}|${userId}`
                    : displayName || toNonEmptyString(user?.username) || userId;
                })()}
                className="h-auto lg:absolute lg:inset-0"
                focusInputToken={focusCommentInputToken}
              />
            </div>
          </div>
        )}
      </div>

      <CreatePostModal
        open={isEditPostOpen}
        onClose={handleCloseEditPostModal}
        currentUser={user}
        initialPost={editingPost}
        onSubmit={editingPost ? handleSubmitEditPost : undefined}
      />
      <SaveToCollectionModal
        open={isPostCollectionModalOpen && Boolean(postModel?.id || id)}
        onClose={() => setIsPostCollectionModalOpen(false)}
        targetType="post"
        targetId={postModel?.id || id || ''}
        onSavedChange={handlePostCollectionSavedChange}
      />
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />
    </div>
  );
}
