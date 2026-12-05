import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  BookOpen,
  Clock3,
  ChefHat,
  ChevronDown,
  Globe2,
  Lock,
  Loader2,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  createPost,
  normalizePostVisibility,
  type CreatePostPayload,
  type PostItem,
  type PostVisibility,
} from '../../services/posts';
import { listRecipes, type RecipeListItem } from '../../services/recipes';
import { listSaves } from '../../services/saves';
import { DEFAULT_POST_RECIPE_LAYOUT, type PostRecipeLayout } from '../../types/postRecipeLayout';
import { useBlocker } from '../../hooks/useBlocker';
import type { UserProfile } from '../../services/userService';
import UserAvatar from '../ui/UserAvatar';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import type { RecipeAttachment } from './types';
import { formatServings } from '../../utils/servingParser';
import AttachedRecipesGrid from './attached-recipes/AttachedRecipesGrid';
import RecipeLayoutSelector from './attached-recipes/RecipeLayoutSelector';
import HashtagEditableTextArea from '../ui/HashtagEditableTextArea';
import i18n from '../../i18n';

const MAX_POST_LENGTH = 5000;
const RECIPE_LAYOUT_LABELS: Record<PostRecipeLayout, string> = {
  'horizontal-grid': i18n.t('post.create.recipeLayouts.horizontalGrid'),
  'image-grid': i18n.t('post.create.recipeLayouts.imageGrid'),
  featured: i18n.t('post.create.recipeLayouts.featured'),
  stack: i18n.t('post.create.recipeLayouts.stack'),
};

const POST_VISIBILITY_OPTIONS: Array<{
  value: PostVisibility;
  icon: typeof Globe2;
  labelKey: string;
}> = [
  { value: 'public', icon: Globe2, labelKey: 'post.create.visibility.public' },
  { value: 'friends', icon: Users, labelKey: 'post.create.visibility.friends' },
  { value: 'private', icon: Lock, labelKey: 'post.create.visibility.private' },
];

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const extractRecipeId = (item: RecipeListItem) =>
  toNonEmptyString(item._id) || toNonEmptyString(item.id);

const mapRecipeImage = (item: RecipeListItem) =>
  toNonEmptyString(item.coverImageUrl) ||
  (Array.isArray(item.images) ? toNonEmptyString(item.images[0]) : '') ||
  toNonEmptyString((item as { image?: unknown }).image) ||
  toNonEmptyString((item as { thumbnail?: unknown }).thumbnail);

const getRecipeTitle = (item: RecipeListItem) =>
  toNonEmptyString(item.title) ||
  toNonEmptyString((item as { name?: unknown }).name) ||
  i18n.t('post.create.untitledRecipe');

const isRecipeFavoriteFallback = (item: RecipeListItem) => {
  const maybeFavorite = item as RecipeListItem & {
    isFavorite?: unknown;
    isSaved?: unknown;
    saved?: unknown;
    favorited?: unknown;
  };
  return (
    maybeFavorite.isFavorite === true ||
    maybeFavorite.isSaved === true ||
    maybeFavorite.saved === true ||
    maybeFavorite.favorited === true
  );
};

const getCookTimeLabel = (item: RecipeListItem) => {
  const cookTimeMin = Number(item.cookTimeMin);
  if (Number.isFinite(cookTimeMin) && cookTimeMin > 0) {
    return i18n.t('post.create.cookTimeMinutes', { minutes: Math.round(cookTimeMin) });
  }
  return (
    toNonEmptyString(item.cookTime) ||
    toNonEmptyString((item as { cookingTime?: unknown }).cookingTime) ||
    toNonEmptyString((item as { time?: unknown }).time) ||
    i18n.t('post.create.unknownTime')
  );
};

const getDifficultyLabel = (item: RecipeListItem) => {
  const difficulty = toNonEmptyString(item.difficulty).toLowerCase();
  if (difficulty.includes('easy') || difficulty.includes('dễ')) return i18n.t('search.easy');
  if (difficulty.includes('hard') || difficulty.includes('khó')) return i18n.t('search.hard');
  return i18n.t('search.medium');
};

const resolveUserName = (user?: UserProfile | null) =>
  toNonEmptyString(user?.displayName) ||
  toNonEmptyString(user?.name) ||
  i18n.t('post.create.userFallbackName');

const resolveUserAvatar = (user?: UserProfile | null) =>
  toNonEmptyString(user?.avatarUrl) || toNonEmptyString(user?.avatar);

export type CreatePostIntent = 'default' | 'media' | 'attachRecipe';
export type EditPostInitialData = {
  id: string;
  content?: string;
  recipeIds?: string[];
  recipeLayout?: PostRecipeLayout;
  visibility?: PostVisibility;
};
type RecipePickerFilterTab = 'all' | 'favorite';
type PostDraftSnapshot = {
  content: string;
  recipeIds: string[];
  recipeLayout: PostRecipeLayout;
  visibility: PostVisibility;
};
type PendingNavigation = {
  retry: () => void;
};

type CreatePostModalProps = {
  open: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
  onSubmit?: (payload: CreatePostPayload) => PostItem | void | Promise<PostItem | void>;
  initialIntent?: CreatePostIntent;
  initialPost?: EditPostInitialData | null;
};

const normalizeRecipeIdList = (recipeIds?: string[]) =>
  Array.isArray(recipeIds) ? recipeIds.map((id) => toNonEmptyString(id)).filter(Boolean) : [];

const buildPostDraftSnapshot = ({
  content = '',
  recipeIds = [],
  recipeLayout = DEFAULT_POST_RECIPE_LAYOUT,
  visibility = 'public',
}: Partial<PostDraftSnapshot> = {}): PostDraftSnapshot => ({
  content,
  recipeIds: normalizeRecipeIdList(recipeIds),
  recipeLayout,
  visibility,
});

const areStringArraysEqual = (left: string[], right: string[]) =>
  left.length === right.length && left.every((item, index) => item === right[index]);

const arePostDraftsEqual = (left: PostDraftSnapshot, right: PostDraftSnapshot) =>
  left.content === right.content &&
  left.recipeLayout === right.recipeLayout &&
  left.visibility === right.visibility &&
  areStringArraysEqual(left.recipeIds, right.recipeIds);

export default function CreatePostModal({
  open,
  onClose,
  currentUser,
  onSubmit,
  initialIntent = 'default',
  initialPost = null,
}: CreatePostModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token, isAuthenticated } = useAuth();
  const { success, warning, error: showError } = useToast();

  const [caption, setCaption] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recipes, setRecipes] = useState<RecipeListItem[]>([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<string[]>([]);
  const [draftRecipeIds, setDraftRecipeIds] = useState<string[]>([]);
  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>([]);
  const [recipeFilterTab, setRecipeFilterTab] = useState<RecipePickerFilterTab>('all');
  const [isRecipePickerOpen, setIsRecipePickerOpen] = useState(false);
  const [isRecipeLayoutPickerOpen, setIsRecipeLayoutPickerOpen] = useState(false);
  const [recipeQuery, setRecipeQuery] = useState('');
  const [recipeLayout, setRecipeLayout] = useState<PostRecipeLayout>(DEFAULT_POST_RECIPE_LAYOUT);
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [isAudienceMenuOpen, setIsAudienceMenuOpen] = useState(false);
  const [showExitPrompt, setShowExitPrompt] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recipeSearchInputRef = useRef<HTMLInputElement | null>(null);
  const selectedRecipeIdsRef = useRef<string[]>([]);
  const audienceMenuRef = useRef<HTMLDivElement | null>(null);
  const initialDraftRef = useRef<PostDraftSnapshot | null>(null);
  const allowNextNavigationRef = useRef(false);

  const authorName = resolveUserName(currentUser);
  const authorAvatar = resolveUserAvatar(currentUser);
  const isEditMode = Boolean(initialPost?.id);
  const selectedVisibilityOption =
    POST_VISIBILITY_OPTIONS.find((option) => option.value === visibility) ||
    POST_VISIBILITY_OPTIONS[0];
  const SelectedVisibilityIcon = selectedVisibilityOption.icon;

  const normalizeInitialRecipeLayout = (value?: PostRecipeLayout) =>
    value && Object.prototype.hasOwnProperty.call(RECIPE_LAYOUT_LABELS, value)
      ? value
      : DEFAULT_POST_RECIPE_LAYOUT;

  const currentDraftSnapshot = useMemo(
    () =>
      buildPostDraftSnapshot({
        content: caption,
        recipeIds: selectedRecipeIds,
        recipeLayout,
        visibility,
      }),
    [caption, recipeLayout, selectedRecipeIds, visibility],
  );

  const hasUnsavedChanges = Boolean(
    open &&
    initialDraftRef.current &&
    !arePostDraftsEqual(currentDraftSnapshot, initialDraftRef.current),
  );
  const shouldBlockExit = hasUnsavedChanges && !isSubmitting;

  const resetComposer = useCallback(() => {
    setCaption('');
    setSelectedRecipeIds([]);
    setDraftRecipeIds([]);
    setIsRecipePickerOpen(false);
    setIsRecipeLayoutPickerOpen(false);
    setRecipeFilterTab('all');
    setRecipeQuery('');
    setRecipeLayout(DEFAULT_POST_RECIPE_LAYOUT);
    setVisibility('public');
    setIsAudienceMenuOpen(false);
    setShowExitPrompt(false);
    setPendingNavigation(null);
  }, []);

  const forceClose = useCallback(() => {
    initialDraftRef.current = null;
    allowNextNavigationRef.current = false;
    resetComposer();
    onClose();
  }, [onClose, resetComposer]);

  const requestClose = useCallback(() => {
    if (isSubmitting) return;
    if (shouldBlockExit) {
      setPendingNavigation({ retry: forceClose });
      setShowExitPrompt(true);
      return;
    }
    forceClose();
  }, [forceClose, isSubmitting, shouldBlockExit]);

  const handlePromptCancel = useCallback(() => {
    setShowExitPrompt(false);
    setPendingNavigation(null);
  }, []);

  const handlePromptDiscard = useCallback(() => {
    const retry = pendingNavigation?.retry;
    setShowExitPrompt(false);
    setPendingNavigation(null);
    allowNextNavigationRef.current = true;
    if (retry) {
      retry();
      return;
    }
    forceClose();
  }, [forceClose, pendingNavigation]);

  useEffect(() => {
    if (!open) return;

    if (!initialPost) {
      initialDraftRef.current = buildPostDraftSnapshot();
      resetComposer();
      return;
    }

    const normalizedRecipeLayout = normalizeInitialRecipeLayout(initialPost.recipeLayout);
    const normalizedVisibility = normalizePostVisibility(initialPost.visibility);
    initialDraftRef.current = buildPostDraftSnapshot({
      content: initialPost.content || '',
      recipeIds: initialPost.recipeIds,
      recipeLayout: normalizedRecipeLayout,
      visibility: normalizedVisibility,
    });
    setCaption(initialPost.content || '');
    setSelectedRecipeIds(Array.isArray(initialPost.recipeIds) ? initialPost.recipeIds : []);
    setDraftRecipeIds([]);
    setIsRecipePickerOpen(false);
    setIsRecipeLayoutPickerOpen(false);
    setRecipeFilterTab('all');
    setRecipeQuery('');
    setRecipeLayout(normalizedRecipeLayout);
    setVisibility(normalizedVisibility);
    setIsAudienceMenuOpen(false);
    setShowExitPrompt(false);
    setPendingNavigation(null);
  }, [initialPost?.id, initialPost?.visibility, open, resetComposer]);

  useEffect(() => {
    selectedRecipeIdsRef.current = selectedRecipeIds;
  }, [selectedRecipeIds]);

  const canBlock = useBlocker(
    useCallback(
      (tx) => {
        if (allowNextNavigationRef.current) {
          allowNextNavigationRef.current = false;
          tx.retry();
          return;
        }
        if (!shouldBlockExit) {
          tx.retry();
          return;
        }
        setPendingNavigation({ retry: tx.retry });
        setShowExitPrompt(true);
      },
      [shouldBlockExit],
    ),
    shouldBlockExit,
  );

  const closeRecipePicker = useCallback(() => {
    setIsRecipePickerOpen(false);
    setRecipeQuery('');
    setDraftRecipeIds([]);
  }, []);

  const openRecipePicker = useCallback(() => {
    setDraftRecipeIds(selectedRecipeIdsRef.current);
    setRecipeFilterTab('all');
    setRecipeQuery('');
    setIsRecipePickerOpen(true);
  }, []);

  const closeRecipeLayoutPicker = useCallback(() => {
    setIsRecipeLayoutPickerOpen(false);
  }, []);

  const openRecipeLayoutPicker = useCallback(() => {
    setIsRecipeLayoutPickerOpen(true);
  }, []);

  const confirmRecipePicker = useCallback(() => {
    setSelectedRecipeIds(draftRecipeIds);
    closeRecipePicker();
  }, [closeRecipePicker, draftRecipeIds]);

  const handleRecipeLayoutSelect = useCallback(
    (layout: PostRecipeLayout) => {
      setRecipeLayout(layout);
      closeRecipeLayoutPicker();
    },
    [closeRecipeLayoutPicker],
  );

  const autoResizeTextarea = useCallback((element?: HTMLTextAreaElement | null) => {
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.max(element.scrollHeight, 100)}px`;
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!shouldBlockExit) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [shouldBlockExit]);

  useEffect(() => {
    if (!shouldBlockExit || canBlock) return;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;
      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        url.hash === window.location.hash
      ) {
        return;
      }

      event.preventDefault();
      if (showExitPrompt) return;
      setPendingNavigation({
        retry: () => {
          allowNextNavigationRef.current = true;
          navigate(`${url.pathname}${url.search}${url.hash}`);
        },
      });
      setShowExitPrompt(true);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [canBlock, navigate, shouldBlockExit, showExitPrompt]);

  useEffect(() => {
    if (!open || !isAudienceMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!audienceMenuRef.current?.contains(event.target as Node)) {
        setIsAudienceMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isAudienceMenuOpen, open]);

  useEffect(() => {
    if (!open) return;

    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (isAudienceMenuOpen) {
        setIsAudienceMenuOpen(false);
        return;
      }
      if (isRecipePickerOpen) {
        closeRecipePicker();
        return;
      }
      if (isRecipeLayoutPickerOpen) {
        closeRecipeLayoutPicker();
        return;
      }
      if (showExitPrompt) return;
      requestClose();
    };

    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [
    closeRecipeLayoutPicker,
    closeRecipePicker,
    isAudienceMenuOpen,
    isRecipeLayoutPickerOpen,
    isRecipePickerOpen,
    open,
    requestClose,
    showExitPrompt,
  ]);

  useEffect(() => {
    if (!open) return;

    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      autoResizeTextarea(textareaRef.current);
    });

    if (initialIntent === 'attachRecipe') {
      openRecipePicker();
    }
  }, [autoResizeTextarea, initialIntent, open, openRecipePicker]);

  useEffect(() => {
    if (!isRecipePickerOpen) return;
    requestAnimationFrame(() => {
      recipeSearchInputRef.current?.focus();
    });
  }, [isRecipePickerOpen]);

  useEffect(() => {
    if (!open) return;
    if (!isAuthenticated || !token) {
      setRecipes([]);
      setFavoriteRecipeIds([]);
      return;
    }

    let cancelled = false;
    setIsLoadingRecipes(true);

    const fetchRecipes = async () => {
      try {
        const [response, savesResponse] = await Promise.all([
          listRecipes({ owner: 'me' }, token),
          listSaves({ targetType: 'recipe', page: 1, limit: 500 }, token).catch(() => null),
        ]);
        if (cancelled) return;
        setRecipes(response);
        if (savesResponse) {
          setFavoriteRecipeIds(
            savesResponse.data.map((item) => toNonEmptyString(item.targetId)).filter(Boolean),
          );
          return;
        }
        setFavoriteRecipeIds(
          response
            .filter((item) => isRecipeFavoriteFallback(item))
            .map((item) => extractRecipeId(item))
            .filter(Boolean),
        );
      } catch (error: any) {
        if (cancelled) return;
        setFavoriteRecipeIds([]);
        showError({
          title: t('post.create.loadRecipesFailedTitle'),
          message:
            error?.response?.data?.message || error?.message || t('post.create.tryAgainLater'),
        });
      } finally {
        if (!cancelled) setIsLoadingRecipes(false);
      }
    };

    void fetchRecipes();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, open, showError, t, token]);

  useEffect(() => {
    if (recipes.length === 0) return;
    const availableIds = new Set(recipes.map((item) => extractRecipeId(item)).filter(Boolean));
    setSelectedRecipeIds((prev) => prev.filter((id) => availableIds.has(id)));
    setDraftRecipeIds((prev) => prev.filter((id) => availableIds.has(id)));
    setFavoriteRecipeIds((prev) => prev.filter((id) => availableIds.has(id)));
  }, [recipes]);

  const favoriteRecipeIdSet = useMemo(() => new Set(favoriteRecipeIds), [favoriteRecipeIds]);

  const recipesById = useMemo(() => {
    const mapped = new Map<string, RecipeListItem>();
    recipes.forEach((item) => {
      const recipeId = extractRecipeId(item);
      if (recipeId) mapped.set(recipeId, item);
    });
    return mapped;
  }, [recipes]);

  const selectedRecipes = useMemo(
    () =>
      selectedRecipeIds
        .map((recipeId) => recipesById.get(recipeId))
        .filter((item): item is RecipeListItem => Boolean(item)),
    [recipesById, selectedRecipeIds],
  );

  const draftSelectedRecipes = useMemo(
    () =>
      draftRecipeIds
        .map((recipeId) => recipesById.get(recipeId))
        .filter((item): item is RecipeListItem => Boolean(item)),
    [draftRecipeIds, recipesById],
  );

  const recipesForActiveTab = useMemo(() => {
    if (recipeFilterTab === 'all') return recipes;
    return recipes.filter((item) => {
      const recipeId = extractRecipeId(item);
      return (recipeId && favoriteRecipeIdSet.has(recipeId)) || isRecipeFavoriteFallback(item);
    });
  }, [favoriteRecipeIdSet, recipeFilterTab, recipes]);

  const filteredRecipes = useMemo(() => {
    const normalized = recipeQuery.trim().toLowerCase();
    if (!normalized) return recipesForActiveTab;
    return recipesForActiveTab.filter((item) => {
      const title = getRecipeTitle(item).toLowerCase();
      const description = toNonEmptyString(item.description).toLowerCase();
      return title.includes(normalized) || description.includes(normalized);
    });
  }, [recipeQuery, recipesForActiveTab]);

  const selectedRecipeAttachments = useMemo<RecipeAttachment[]>(
    () =>
      selectedRecipes.map((item) => ({
        id: extractRecipeId(item),
        title: getRecipeTitle(item),
        description: toNonEmptyString(item.description),
        image: mapRecipeImage(item),
        images: Array.isArray(item.images) ? item.images : [],
        cookingTime: getCookTimeLabel(item),
        difficulty: getDifficultyLabel(item),
        servings: item.servingsText || formatServings(item.servings) || '',
      })),
    [selectedRecipes],
  );

  const isCaptionTooLong = caption.length > MAX_POST_LENGTH;
  const hasAttachments = selectedRecipeIds.length > 0;
  const canSubmit = (caption.trim().length > 0 || hasAttachments) && !isCaptionTooLong;
  const canConfirmRecipePicker = draftRecipeIds.length > 0;

  const toggleDraftRecipe = (recipeId: string) => {
    setDraftRecipeIds((prev) =>
      prev.includes(recipeId) ? prev.filter((item) => item !== recipeId) : [...prev, recipeId],
    );
  };

  const removeDraftRecipe = (recipeId: string) => {
    setDraftRecipeIds((prev) => prev.filter((item) => item !== recipeId));
  };

  const clearDraftRecipes = () => {
    setDraftRecipeIds([]);
  };

  const handleSubmit = async () => {
    if (!isAuthenticated || !token) {
      warning({
        title: t('post.create.needLoginTitle'),
        message: t('post.create.needLoginMessage'),
      });
      return;
    }

    if (!canSubmit) return;

    const content = caption.trim();
    if (!content) {
      warning({
        title: t('post.create.missingContentTitle'),
        message: t('post.create.missingContentMessage'),
      });
      return;
    }

    if (content.length > MAX_POST_LENGTH) {
      warning({
        title: t('post.create.contentTooLongTitle'),
        message: t('post.create.contentTooLongMessage', { count: MAX_POST_LENGTH }),
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreatePostPayload = {
        content,
        recipeIds: isEditMode
          ? selectedRecipeIds
          : selectedRecipeIds.length > 0
            ? selectedRecipeIds
            : undefined,
        recipeLayout,
        visibility,
      };

      await (onSubmit ? onSubmit(payload) : createPost(payload, token));

      success({
        title: isEditMode
          ? t('post.create.updateSuccessTitle')
          : t('post.create.submitSuccessTitle'),
        message: isEditMode
          ? t('post.create.updateSuccessMessage')
          : t('post.create.submitSuccessMessage'),
      });

      resetComposer();
      onClose();
    } catch (error: any) {
      showError({
        title: isEditMode ? t('post.create.updateFailedTitle') : t('post.create.submitFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.create.tryAgainLater'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/45 px-3 py-4 backdrop-blur-[3px] dark:bg-black/65 sm:px-5 sm:py-6"
        onMouseDown={requestClose}
        role="presentation"
      >
        <section
          className="flex max-h-[78vh] w-[calc(100%-24px)] max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.22)] dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_28px_76px_rgba(0,0,0,0.55)]"
          onMouseDown={(event) => event.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-post-modal-title"
        >
          <header className="relative border-b border-slate-200 px-4 py-4 dark:border-[#2f3b58]">
            <h2
              id="create-post-modal-title"
              className="text-center text-[22px] font-black tracking-tight text-slate-950 dark:text-[#f4f7ff]"
            >
              {isEditMode ? t('post.create.editTitle') : t('post.create.title')}
            </h2>
            <button
              type="button"
              onClick={requestClose}
              disabled={isSubmitting}
              className="absolute right-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
              aria-label={t('common.close')}
            >
              <X size={20} />
            </button>
          </header>

          <div className="min-h-0 space-y-5 overflow-y-auto px-4 py-5">
            <section className="flex items-start gap-3">
              <UserAvatar
                src={authorAvatar}
                name={(() => {
                  const uid =
                    toNonEmptyString((currentUser as { _id?: unknown } | null)?._id) ||
                    toNonEmptyString(currentUser?.id) ||
                    toNonEmptyString(currentUser?.uid);
                  return uid
                    ? `${authorName}|${uid}`
                    : authorName || toNonEmptyString(currentUser?.username);
                })()}
                size="lg"
                className="border border-slate-200 dark:border-[#33415f]"
                isPremium={currentUser?.premium?.isActive}
              />
              <div className="min-w-0 space-y-2">
                <p className="truncate text-[16px] font-black tracking-tight text-slate-950 dark:text-[#f4f7ff]">
                  {authorName}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openRecipePicker}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-[#4e4b8f] dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:hover:bg-[#24385c]"
                  >
                    <BookOpen size={15} />
                    {t('post.create.attachRecipe')}
                  </button>
                  <div className="relative" ref={audienceMenuRef}>
                    <button
                      type="button"
                      onClick={() => setIsAudienceMenuOpen((prev) => !prev)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-200 dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
                      aria-haspopup="listbox"
                      aria-expanded={isAudienceMenuOpen}
                      aria-label={t('post.create.audienceMenuAria')}
                    >
                      <SelectedVisibilityIcon size={16} />
                      {t(selectedVisibilityOption.labelKey)}
                      <ChevronDown
                        size={15}
                        className={`transition ${isAudienceMenuOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isAudienceMenuOpen ? (
                      <div
                        className="absolute left-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-[0_18px_42px_rgba(15,23,42,0.16)] dark:border-[#33415f] dark:bg-[#121b2f] dark:shadow-[0_22px_48px_rgba(0,0,0,0.45)]"
                        role="listbox"
                        aria-label={t('post.create.audienceLabel')}
                      >
                        {POST_VISIBILITY_OPTIONS.map((option) => {
                          const OptionIcon = option.icon;
                          const isSelected = option.value === visibility;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                setVisibility(option.value);
                                setIsAudienceMenuOpen(false);
                              }}
                              className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm font-bold transition ${
                                isSelected
                                  ? 'bg-violet-50 text-violet-700 dark:bg-[#1b2a46] dark:text-[#b8c9ff]'
                                  : 'text-slate-700 hover:bg-slate-50 dark:text-[#dce6ff] dark:hover:bg-[#172237]'
                              }`}
                              role="option"
                              aria-selected={isSelected}
                            >
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-[#1d2b45] dark:text-[#aebbd6]">
                                <OptionIcon size={16} />
                              </span>
                              <span className="min-w-0 flex-1 truncate">{t(option.labelKey)}</span>
                              {isSelected ? <Check size={16} /> : null}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>

            <section className="relative overflow-hidden rounded-3xl bg-white py-3 dark:bg-[#0f1623]">
              <HashtagEditableTextArea
                value={caption}
                onChange={(value) => {
                  setCaption(value);
                }}
                placeholder={t('post.create.captionPlaceholder')}
                className="min-h-[50px] border-0 bg-transparent pr-5 text-[16px] font-semibold leading-relaxed text-slate-800 placeholder:text-slate-400 focus:ring-0 dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa] sm:min-h-[50px]"
                minHeight={50}
                autoFocus={true}
              />
              {isCaptionTooLong ? (
                <p className="mt-2 text-sm font-semibold text-red-600">
                  {t('post.create.captionTooLongInline', { count: MAX_POST_LENGTH })}
                </p>
              ) : null}
            </section>

            <section className="space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openRecipePicker}
                    className="inline-flex h-12 items-center justify-center rounded-2xl border border-violet-200 px-5 text-sm font-bold text-violet-600 transition hover:bg-violet-50 dark:border-[#4e4b8f] dark:text-[#b8c9ff] dark:hover:bg-[#1b2a46]"
                  >
                    {t('post.create.chooseRecipe')}
                  </button>

                  {selectedRecipeAttachments.length > 0 ? (
                    <button
                      type="button"
                      onClick={openRecipeLayoutPicker}
                      className="inline-flex h-12 items-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-[#33415f] dark:text-[#dce6ff] dark:hover:bg-[#172237]"
                    >
                      <SlidersHorizontal
                        size={16}
                        className="text-violet-600 dark:text-[#b8c9ff]"
                      />
                      {t('post.create.layoutLabel', { layout: RECIPE_LAYOUT_LABELS[recipeLayout] })}
                    </button>
                  ) : null}
                </div>
              </div>

              {selectedRecipeAttachments.length > 0 ? (
                <AttachedRecipesGrid
                  recipes={selectedRecipeAttachments}
                  recipeLayout={recipeLayout}
                  onOverflowClick={openRecipePicker}
                  className="mt-0"
                />
              ) : null}

              {selectedRecipes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedRecipes.map((item) => {
                    const recipeId = extractRecipeId(item);
                    return (
                      <button
                        key={recipeId}
                        type="button"
                        onClick={() =>
                          setSelectedRecipeIds((prev) => prev.filter((id) => id !== recipeId))
                        }
                        className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-[#4e4b8f] dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:hover:bg-[#24385c]"
                      >
                        <BookOpen size={14} />
                        {getRecipeTitle(item)}
                        <X size={14} />
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </section>
          </div>

          <footer className="border-t border-slate-200 px-4 py-4 dark:border-[#2f3b58]">
            <button
              type="button"
              onClick={() => {
                void handleSubmit();
              }}
              disabled={!canSubmit || isSubmitting}
              className={`inline-flex h-14 w-full items-center justify-center rounded-2xl text-lg font-extrabold text-white transition active:scale-[0.99] ${
                !canSubmit || isSubmitting
                  ? 'cursor-not-allowed bg-slate-200 opacity-50 dark:bg-[#33415f]'
                  : 'bg-gradient-to-r from-violet-600 to-blue-600 shadow-[0_16px_34px_rgba(59,130,246,0.28)] hover:brightness-105'
              }`}
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 size={18} className="animate-spin" />
                  {isEditMode ? t('post.create.updating') : t('post.create.submitting')}
                </span>
              ) : isEditMode ? (
                t('post.create.update')
              ) : (
                t('post.create.submit')
              )}
            </button>
          </footer>
        </section>
      </div>

      {showExitPrompt ? (
        <div
          className="fixed inset-0 z-[190] flex items-center justify-center bg-slate-950/55 px-4 backdrop-blur-[4px] dark:bg-black/70"
          role="presentation"
          onMouseDown={handlePromptCancel}
        >
          <section
            className="w-full max-w-[460px] rounded-[22px] border border-slate-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.24)] dark:border-[#2f3b58] dark:bg-[#101827]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-unsaved-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h3
              id="post-unsaved-dialog-title"
              className="text-[20px] font-black tracking-tight text-slate-950 dark:text-[#f4f7ff]"
            >
              {t('post.create.unsavedTitle')}
            </h3>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-600 dark:text-[#aebbd6]">
              {t('post.create.unsavedMessage')}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handlePromptCancel}
                disabled={isSubmitting}
                className="inline-flex h-10 items-center rounded-[12px] border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45]"
              >
                {t('post.create.stay')}
              </button>
              <button
                type="button"
                onClick={handlePromptDiscard}
                disabled={isSubmitting}
                className="inline-flex h-10 items-center rounded-[12px] border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500/40 dark:bg-red-900/30 dark:text-red-200 dark:hover:bg-red-900/45"
              >
                {t('post.create.discardAndLeave')}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {isRecipeLayoutPickerOpen ? (
        <div
          className="fixed inset-0 z-[165] flex items-center justify-center bg-slate-950/45 px-3 py-5 backdrop-blur-[4px] dark:bg-black/65 sm:px-4"
          onMouseDown={closeRecipeLayoutPicker}
          role="presentation"
        >
          <section
            className="mx-auto flex h-full w-full max-w-[680px] flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl dark:border-[#2f3b58] dark:bg-[#101827] sm:h-auto sm:max-h-[78vh]"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipe-layout-modal-title"
          >
            <header className="flex items-start justify-between border-b border-slate-200 px-5 py-4 dark:border-[#2f3b58] sm:px-6">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                  <SlidersHorizontal size={20} />
                </span>
                <div>
                  <h3
                    id="recipe-layout-modal-title"
                    className="text-[24px] font-black tracking-tight text-slate-950 dark:text-[#f4f7ff]"
                  >
                    {t('post.create.layoutModal.title')}
                  </h3>
                  <p className="mt-0.5 text-sm font-medium text-slate-500 dark:text-[#aebbd6]">
                    {t('post.create.layoutModal.subtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeRecipeLayoutPicker}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
                aria-label={t('post.create.layoutModal.closeAria')}
              >
                <X size={19} />
              </button>
            </header>

            <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
              <RecipeLayoutSelector
                value={recipeLayout}
                onChange={handleRecipeLayoutSelect}
                className="border-0 bg-transparent p-0 shadow-none"
              />
            </div>
          </section>
        </div>
      ) : null}

      {isRecipePickerOpen ? (
        <div
          className="mt-[80px] fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[4px] dark:bg-black/65"
          onMouseDown={closeRecipePicker}
          role="presentation"
        >
          <section
            className="flex mt-[80px] h-[600px] w-[880px] max-h-[calc(100vh-96px)] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[22px] bg-white shadow-2xl dark:border dark:border-[#2f3b58] dark:bg-[#101827] max-[912px]:aspect-[880/520] max-[912px]:h-auto max-[912px]:w-[calc(100vw-32px)] max-[760px]:h-[calc(100vh-96px)] max-[760px]:aspect-auto"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipe-picker-modal-title"
          >
            <header className="flex h-[60px] min-h-[72px] items-end justify-between gap-4 px-5 py-4 max-[640px]:h-16 max-[640px]:min-h-16 max-[640px]:px-4 max-[640px]:py-3">
              <div></div>

              <button
                type="button"
                onClick={closeRecipePicker}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
                aria-label={t('post.create.recipePicker.closeAria')}
              >
                <X size={17} />
              </button>
            </header>
            <div className="grid h-[calc(100%-72px)] min-h-0 grid-cols-[minmax(0,1fr)_260px] gap-3 overflow-hidden px-5 pb-5 pt-2 max-[760px]:grid-cols-1 max-[760px]:overflow-y-auto max-[640px]:h-[calc(100%-64px)] max-[640px]:px-3 max-[640px]:pb-3">
              <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[18px] bg-white p-3 dark:bg-[#101827] max-[760px]:min-h-[340px] max-[640px]:p-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={18}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                    />
                    <input
                      ref={recipeSearchInputRef}
                      value={recipeQuery}
                      onChange={(event) => setRecipeQuery(event.target.value)}
                      placeholder={t('post.create.recipePicker.searchPlaceholder')}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-slate-300 focus:ring-4 focus:ring-violet-100 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa] dark:focus:border-[#6676a4] dark:focus:ring-[#24385c]"
                    />
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
                    aria-label={t('post.create.recipePicker.filterAria')}
                  >
                    <SlidersHorizontal size={18} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    {
                      key: 'all' as RecipePickerFilterTab,
                      label: t('post.create.recipePicker.tabs.all'),
                    },
                    {
                      key: 'favorite' as RecipePickerFilterTab,
                      label: t('post.create.recipePicker.tabs.favorite'),
                    },
                  ].map((tab) => {
                    const active = recipeFilterTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setRecipeFilterTab(tab.key)}
                        className={`inline-flex h-9 items-center rounded-full px-3 text-sm font-bold transition ${
                          active
                            ? 'bg-violet-50 text-violet-700 dark:bg-[#1b2a46] dark:text-[#b8c9ff]'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
                  {isLoadingRecipes ? (
                    <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-[#aebbd6]">
                      <Loader2 size={16} className="animate-spin" />
                      {t('post.create.recipePicker.loading')}
                    </p>
                  ) : filteredRecipes.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center dark:border-[#33415f] dark:bg-[#172237]">
                      <p className="text-sm font-semibold text-slate-700 dark:text-[#eef4ff]">
                        {recipeFilterTab === 'favorite'
                          ? t('post.create.recipePicker.emptyFavoriteTitle')
                          : t('post.create.recipePicker.emptySearchTitle')}
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-[#aebbd6]">
                        {recipeFilterTab === 'favorite'
                          ? t('post.create.recipePicker.emptyFavoriteSubtitle')
                          : t('post.create.recipePicker.emptySearchSubtitle')}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 min-[560px]:grid-cols-2">
                      {filteredRecipes.map((item) => {
                        const recipeId = extractRecipeId(item);
                        if (!recipeId) return null;
                        const checked = draftRecipeIds.includes(recipeId);
                        const recipeImage = mapRecipeImage(item);
                        return (
                          <button
                            key={recipeId}
                            type="button"
                            onClick={() => toggleDraftRecipe(recipeId)}
                            className={`overflow-hidden rounded-[14px] border text-left transition ${
                              checked
                                ? 'border-violet-400 bg-violet-50/60 shadow-[0_10px_24px_rgba(124,58,237,0.14)] dark:border-[#7c73ff] dark:bg-[#1b2a46]'
                                : 'border-transparent bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)] hover:border-violet-200 dark:bg-[#172237] dark:hover:border-[#6676a4]'
                            }`}
                          >
                            <div className="relative">
                              {recipeImage ? (
                                <img
                                  src={dishImageSrc(recipeImage)}
                                  alt={getRecipeTitle(item)}
                                  onError={handleDishImageError}
                                  className="h-24 w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-24 w-full items-center justify-center bg-violet-50 text-violet-500 dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                                  <ChefHat size={24} />
                                </div>
                              )}
                              <span
                                className={`absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full border transition ${
                                  checked
                                    ? 'border-violet-600 bg-violet-600 text-white'
                                    : 'border-slate-300 bg-white text-transparent dark:border-[#6676a4] dark:bg-[#101827]'
                                }`}
                              >
                                <Check size={14} />
                              </span>
                            </div>
                            <div className="space-y-1.5 p-3">
                              <p className="truncate text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-[#f4f7ff]">
                                {getRecipeTitle(item)}
                              </p>
                              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-[#aebbd6]">
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 size={12} />
                                  {getCookTimeLabel(item)}
                                </span>
                                <span>{getDifficultyLabel(item)}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              <aside className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[18px] bg-slate-50 p-3 dark:bg-[#172237] max-[760px]:min-h-[220px] max-[640px]:p-2">
                <h4 className="text-[18px] font-black tracking-tight text-slate-900 dark:text-[#f4f7ff]">
                  {t('post.create.recipePicker.selectedCount', { count: draftRecipeIds.length })}
                </h4>

                <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
                  {draftSelectedRecipes.length === 0 ? (
                    <div className="rounded-2xl bg-white px-3 py-6 text-center dark:bg-[#101827]">
                      <p className="text-sm font-semibold text-slate-700 dark:text-[#eef4ff]">
                        {t('post.create.recipePicker.selectedEmptyTitle')}
                      </p>
                    </div>
                  ) : (
                    draftSelectedRecipes.map((item) => {
                      const recipeId = extractRecipeId(item);
                      if (!recipeId) return null;
                      const recipeImage = mapRecipeImage(item);
                      return (
                        <article
                          key={recipeId}
                          className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 shadow-[0_6px_18px_rgba(15,23,42,0.06)] dark:bg-[#101827]"
                        >
                          {recipeImage ? (
                            <img
                              src={dishImageSrc(recipeImage)}
                              alt={getRecipeTitle(item)}
                              onError={handleDishImageError}
                              className="h-14 w-14 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-500 dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                              <ChefHat size={20} />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-800 dark:text-[#eef4ff]">
                              {getRecipeTitle(item)}
                            </p>
                            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-[#aebbd6]">
                              {getCookTimeLabel(item)} · {getDifficultyLabel(item)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeDraftRecipe(recipeId)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-[#7f8faa] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
                            aria-label={t('post.create.recipePicker.removeRecipeAria')}
                          >
                            <X size={16} />
                          </button>
                        </article>
                      );
                    })
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    onClick={confirmRecipePicker}
                    disabled={!canConfirmRecipePicker}
                    className={`inline-flex h-11 w-full items-center justify-center rounded-[14px] text-sm font-extrabold transition ${
                      canConfirmRecipePicker
                        ? 'bg-violet-600 text-white hover:bg-violet-700'
                        : 'cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-[#33415f] dark:text-[#7f8faa]'
                    }`}
                  >
                    {canConfirmRecipePicker
                      ? t('post.create.recipePicker.confirmWithCount', {
                          count: draftRecipeIds.length,
                        })
                      : t('post.create.recipePicker.confirm')}
                  </button>
                  <button
                    type="button"
                    onClick={clearDraftRecipes}
                    disabled={draftRecipeIds.length === 0}
                    className={`inline-flex h-10 w-full items-center justify-center rounded-[14px] text-sm font-bold transition ${
                      draftRecipeIds.length > 0
                        ? 'bg-white text-violet-700 shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:bg-violet-50 dark:bg-[#101827] dark:text-[#b8c9ff] dark:hover:bg-[#1b2a46]'
                        : 'cursor-not-allowed bg-white text-slate-400 dark:bg-[#101827] dark:text-[#667085]'
                    }`}
                  >
                    {t('post.create.recipePicker.clearAll')}
                  </button>
                </div>
              </aside>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
