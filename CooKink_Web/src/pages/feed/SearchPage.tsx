import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChefHat,
  ChevronDown,
  Loader2,
  MessageSquareText,
  Search,
  SlidersHorizontal,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SearchBar from '../../components/search/SearchBar';
import SidebarFilters from '../../components/search/SidebarFilters';
import RecipeCardHorizontal from '../../components/recipe/RecipeCardHorizontal';
import RecipeCardImage from '../../components/recipe/RecipeCardImage';
import SectionBlock from '../../components/recipe/SectionBlock';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import PostCard from '../../components/post/PostCard';
import type { Post as PostCardModel } from '../../components/post/types';
import UserAvatar from '../../components/ui/UserAvatar';
import { CooKinkPremiumCard, CookinkMobileCard } from '../../components/feed/ExploreSidebarCards';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  searchPosts,
  searchRecipes,
  searchUsers,
  type SearchFilters,
  type SearchRecipeItem,
  type SearchSort,
  type SearchTab,
} from '../../services/searchService';
import {
  normalizePostVisibility,
  type PostAuthor,
  type PostItem,
  type PostRecipeAttachment,
} from '../../services/posts';
import {
  addTargetToCollections,
  listCollections,
  type CollectionItem,
} from '../../services/collections';
import type { RecipeListItem } from '../../services/recipes';
import { viewHistoryService } from '../../services/viewHistory';
import type { UserProfile } from '../../services/userService';
import { toDisplayUsername } from '../../services/userService';
import { normalizePostRecipeLayout } from '../../types/postRecipeLayout';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import { getProfilePath } from '../../utils/profilePath';
import { getRecipeDetailPath, getRecipeObjectId } from '../../utils/recipeIdentity';
import { isPopularRecipe } from '../../utils/recipePopularity';
import RecipeHorizontalSkeleton from '../../components/ui/skeletons/RecipeHorizontalSkeleton';
import i18n from '../../i18n';

type PostAttachmentView = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  cookTimeMin: number;
  servings: number;
  difficulty: string;
  ingredients: string[];
  authorName: string;
  authorAvatar?: string;
  authorHandle?: string;
};

type PostAuthorView = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  premium?: { isActive: boolean; plan?: string };
};

type SearchTabMeta = {
  key: SearchTab;
  labelKey: string;
};

const SEARCH_TABS: SearchTabMeta[] = [
  { key: 'recipes', labelKey: 'search.tabRecipes' },
  { key: 'users', labelKey: 'search.tabUsers' },
  { key: 'posts', labelKey: 'search.tabPosts' },
];

const SEARCH_PAGE_LIMIT = 10;
const RECENTLY_VIEWED_PREVIEW_LIMIT = 4;
const RECIPE_FAVORITES_NAME_KEY = 'collections.system.recipeFavorites';

type RecipeSavedState = {
  favoriteCollectionId: string;
  hasSavedCollections: boolean;
  isFavoriteSaved: boolean;
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const getRecipeFavoriteCollection = (items: CollectionItem[]) =>
  items.find((item) => item.type === 'recipe' && item.nameKey === RECIPE_FAVORITES_NAME_KEY) ||
  items.find((item) => item.type === 'recipe' && item.isDefault) ||
  null;

const resolveRecipeSavedState = (items: CollectionItem[]): RecipeSavedState => {
  const favoriteCollection = getRecipeFavoriteCollection(items);
  return {
    favoriteCollectionId: favoriteCollection?._id || '',
    hasSavedCollections: items.some((item) => item.hasTarget),
    isFavoriteSaved: Boolean(favoriteCollection?.hasTarget),
  };
};

const normalizeSearchTab = (value: string | null): SearchTab => {
  if (value === 'users' || value === 'posts' || value === 'recipes') return value;
  return 'recipes';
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

const getPostAuthor = (authorField: string | PostAuthor | undefined): PostAuthorView => {
  if (!authorField) {
    return {
      id: '',
      name: i18n.t('feed.userFallbackName'),
      handle: '',
      avatarUrl: '',
    };
  }

  if (typeof authorField === 'string') {
    const id = toNonEmptyString(authorField);
    return {
      id,
      name: i18n.t('feed.userFallbackName'),
      handle: '',
      avatarUrl: '',
    };
  }

  const authorId = toNonEmptyString(authorField._id || authorField.id || authorField.uid);
  const uid = toNonEmptyString(authorField.uid) || authorId;
  const handle = toDisplayPostHandle(authorField.username, uid);
  const name =
    toNonEmptyString(authorField.displayName || authorField.name) ||
    handle ||
    i18n.t('feed.userFallbackName');

  return {
    id: authorId,
    name,
    handle,
    avatarUrl: toNonEmptyString(authorField.avatarUrl),
    premium: authorField.premium,
  };
};

const toVietnameseDifficulty = (value: unknown) => {
  const text = toNonEmptyString(value).toLowerCase();
  if (text.includes('easy') || text.includes('dễ')) return i18n.t('search.easy');
  if (text.includes('hard') || text.includes('khó')) return i18n.t('search.hard');
  return i18n.t('search.medium');
};

const getPostAttachments = (
  value: Array<string | PostRecipeAttachment> | undefined,
): PostAttachmentView[] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;

      const id = toNonEmptyString(item._id) || toNonEmptyString(item.id);
      if (!id) return null;
      const recipeAuthor = getPostAuthor(item.authorId);
      const namesFromIngredientItems = Array.isArray(item.ingredientItems)
        ? item.ingredientItems
            .filter((ingredient) => ingredient?.type !== 'section')
            .map(
              (ingredient) =>
                toNonEmptyString(ingredient?.ingredientName) ||
                toNonEmptyString(ingredient?.rawText),
            )
            .filter(Boolean)
        : [];
      const namesFromIngredients = Array.isArray(item.ingredients)
        ? item.ingredients
            .map((ingredient) => {
              if (typeof ingredient === 'string') return toNonEmptyString(ingredient);
              if (!ingredient || typeof ingredient !== 'object') return '';
              return (
                toNonEmptyString(ingredient.ingredientName) || toNonEmptyString(ingredient.name)
              );
            })
            .filter(Boolean)
        : [];
      const ingredients =
        Array.isArray(item.ingredientItems) && item.ingredientItems.length > 0
          ? namesFromIngredientItems
          : namesFromIngredients;

      return {
        id,
        title: toNonEmptyString(item.title),
        description: toNonEmptyString(item.description),
        imageUrl: toNonEmptyString(item.coverImageUrl || (item as any).imageUrl),
        cookTimeMin: toFiniteNumber(item.cookTimeMin),
        servings: toFiniteNumber(item.servings),
        difficulty: toVietnameseDifficulty(item.difficulty),
        ingredients: ingredients as string[],
        authorName: recipeAuthor.name,
        authorAvatar: recipeAuthor.avatarUrl,
        authorHandle: recipeAuthor.handle,
      } as PostAttachmentView;
    })
    .filter((item): item is PostAttachmentView => item !== null);
};

type RecentlyViewedRecipeCard = {
  id: string;
  to: string;
  title: string;
  imageUrl: string;
  likes: number;
  authorName: string;
};

const mapRecipeListItemToImageCard = (
  recipe: RecipeListItem,
): RecentlyViewedRecipeCard | null => {
  const id = getRecipeObjectId(recipe);
  if (!id) return null;

  const recipeAuthor = recipe.authorId || recipe.author || recipe.user || recipe.userId;
  const imageUrl =
    toNonEmptyString(recipe.coverImageUrl) ||
    (Array.isArray(recipe.images) ? toNonEmptyString(recipe.images[0]) : '') ||
    toNonEmptyString((recipe as { img?: unknown }).img);

  return {
    id,
    to: getRecipeDetailPath(recipe) || `/recipe/${id}`,
    title: toNonEmptyString(recipe.title) || i18n.t('search.newRecipe'),
    imageUrl,
    likes: toFiniteNumber(recipe.saveCount),
    authorName:
      toNonEmptyString(recipeAuthor?.displayName || recipeAuthor?.name) ||
      toNonEmptyString(recipe.authorName),
  };
};

const resolvePostAuthorId = (authorField: string | PostAuthor | undefined): string => {
  if (!authorField) return '';
  if (typeof authorField === 'string') return toNonEmptyString(authorField);
  return (
    toNonEmptyString(authorField._id) ||
    toNonEmptyString(authorField.id) ||
    toNonEmptyString(authorField.uid)
  );
};

type UserResultCardProps = {
  user: UserProfile;
};

function UserResultCard({ user }: UserResultCardProps) {
  const { t } = useTranslation();
  const uid =
    toNonEmptyString((user as any)._id) || toNonEmptyString(user.uid) || toNonEmptyString(user.id);
  const username = toNonEmptyString(user.username);
  const handle = toDisplayUsername(username, uid);
  const displayName =
    toNonEmptyString(user.displayName || (user as any).name) ||
    handle ||
    t('feed.userFallbackName');
  const avatarUrl = toNonEmptyString(user.avatarUrl || (user as any).avatar);
  const postCount = toFiniteNumber((user as any).postCount);
  const recipeCount = toFiniteNumber((user as any).recipeCount);
  const profilePath = getProfilePath({ username, _id: uid }) || null;

  if (!profilePath) return null;

  return (
    <Link
      to={profilePath}
      className="flex items-center gap-3 rounded-[16px] border border-[#e5e8f6] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5 hover:border-[#b8adff] hover:shadow-[0_8px_20px_rgba(111,99,255,0.12)] dark:border-[#374868] dark:bg-[#121b2f] dark:hover:border-[#8d7cff]"
    >
      <UserAvatar src={avatarUrl} name={displayName} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-ink">{displayName}</p>
        {handle && <p className="truncate text-[13px] text-muted">{handle}</p>}
        <div className="mt-1 flex gap-3 text-[12px] text-muted">
          {postCount > 0 && <span>{t('search.userPosts', { count: postCount })}</span>}
          {recipeCount > 0 && <span>{t('search.userRecipes', { count: recipeCount })}</span>}
        </div>
      </div>
    </Link>
  );
}

const mapPostToCard = (
  post: PostItem,
  postAuthorsById: Record<string, PostAuthorView>,
): PostCardModel | null => {
  const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
  if (!postId) return null;

  const embeddedAuthor = getPostAuthor(post.authorId);
  const authorId = embeddedAuthor.id || resolvePostAuthorId(post.authorId);
  const author = (authorId ? postAuthorsById[authorId] : undefined) || embeddedAuthor;
  const attachments = getPostAttachments(post.recipeIds);
  const createdAtRaw = toNonEmptyString(post.createdAt || post.updatedAt);
  const visibility = normalizePostVisibility(post.visibility, post.isPublic);

  return {
    id: postId,
    authorId: author.id || authorId,
    postHref: `/post/${postId}`,
    authorName: author.name,
    authorAvatar: author.avatarUrl,
    username: author.handle,
    premium: author.premium,
    createdAt: createdAtRaw ? formatTimeAgo(createdAtRaw) : '',
    visibility,
    isPublic: visibility === 'public',
    content: toNonEmptyString(post.content),
    hashtags: extractHashtags(post.content),
    recipes: attachments.map((item) => ({
      id: item.id,
      title: item.title,
      image: item.imageUrl,
      cookingTime: item.cookTimeMin,
      difficulty: item.difficulty,
      servings: Number.isFinite(item.servings) && item.servings > 0 ? item.servings : undefined,
      ingredients: item.ingredients,
      authorName: item.authorName,
      authorAvatar: item.authorAvatar,
      authorHandle: item.authorHandle,
      description: item.description,
    })),
    recipeLayout: normalizePostRecipeLayout(post.recipeLayout),
    likeCount: toFiniteNumber(post.likeCount),
    liked: Boolean(post.liked),
    commentCount: toFiniteNumber(post.commentCount),
    saved: false,
    commentHref: `/post/${postId}`,
    onLike: () => {},
    onDelete: () => {},
    onEdit: () => {},
  };
};
export default function SearchPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { success, warning, error: showErrorToast } = useToast();
  const queryParam = params.get('q') || '';
  const includeIngredients = params.get('includeIngredients') || '';
  const excludeIngredients = params.get('excludeIngredients') || '';
  const activeTab = normalizeSearchTab(params.get('tab'));
  const isRecipeTab = activeTab === 'recipes';

  // --- Shared recipe list state (recipes tab via search) ---
  const [recipes, setRecipes] = useState<SearchRecipeItem[]>([]);
  const [recipeSavedStateById, setRecipeSavedStateById] = useState<
    Record<string, RecipeSavedState>
  >({});
  const [togglingFavoriteRecipeIds, setTogglingFavoriteRecipeIds] = useState<string[]>([]);
  const [collectionModalRecipeId, setCollectionModalRecipeId] = useState('');
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [postAuthorsById, setPostAuthorsById] = useState<Record<string, PostAuthorView>>({});
  const [recentlyViewedRecipes, setRecentlyViewedRecipes] = useState<RecipeListItem[]>([]);
  const [isRecentlyViewedLoading, setIsRecentlyViewedLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [sort, setSort] = useState<SearchSort>('newest');

  const debounceTimer = useRef<number | null>(null);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const allRecipeIds = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...recipes.map((item) => toNonEmptyString(item.id)),
            ...recentlyViewedRecipes.map((item) => getRecipeObjectId(item)),
          ].filter(Boolean),
        ),
      ),
    [recipes, recentlyViewedRecipes],
  );

  // --- Fetch for search tabs (recipes/users/posts) ---
  const fetchResults = useCallback(
    async (
      currentQuery: string,
      currentPage: number,
      currentFilters: SearchFilters,
      currentSort: SearchSort,
      currentTab: SearchTab,
      append = false,
      incIng?: string,
      excIng?: string,
    ) => {
      if (!currentQuery.trim() && !incIng && !excIng) return;

      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        if (currentTab === 'recipes') {
          const response = await searchRecipes({
            q: currentQuery,
            page: currentPage,
            limit: SEARCH_PAGE_LIMIT,
            filters: currentFilters,
            sort: currentSort,
            includeIngredients: incIng,
            excludeIngredients: excIng,
          });
          setRecipes((prev) => (append ? [...prev, ...response.data] : response.data));
          setHasMore(response.hasMore);
          return;
        }

        if (currentTab === 'users') {
          const response = await searchUsers({
            q: currentQuery,
            page: currentPage,
            limit: SEARCH_PAGE_LIMIT,
          });
          setUsers((prev) => (append ? [...prev, ...response.data] : response.data));
          setHasMore(response.hasMore);
          return;
        }

        const response = await searchPosts({
          q: currentQuery,
          page: currentPage,
          limit: SEARCH_PAGE_LIMIT,
          sort: 'newest',
        });
        setPosts((prev) => (append ? [...prev, ...response.data] : response.data));
        setHasMore(response.hasMore);
      } catch (error) {
        console.error('Failed to search:', error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  // Redirect only when no query
  useEffect(() => {
    if ((!queryParam || queryParam.trim() === '') && !includeIngredients && !excludeIngredients) {
      navigate('/');
    }
  }, [queryParam, includeIngredients, excludeIngredients, navigate]);

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setRecentlyViewedRecipes([]);
      setIsRecentlyViewedLoading(false);
      return () => {
        cancelled = true;
      };
    }

    const loadRecentlyViewedRecipes = async () => {
      setIsRecentlyViewedLoading(true);

      try {
        const response = await viewHistoryService.getViewHistory(
          'recipe',
          RECENTLY_VIEWED_PREVIEW_LIMIT,
          token,
        );

        if (cancelled) return;

        const historyRecipes = response.data.items
          .map((item) => item.target as RecipeListItem)
          .filter((item): item is RecipeListItem => Boolean(item && getRecipeObjectId(item)))
          .slice(0, RECENTLY_VIEWED_PREVIEW_LIMIT);

        setRecentlyViewedRecipes(historyRecipes);
      } catch (error) {
        console.error('Failed to fetch recently viewed recipes', error);
        if (!cancelled) setRecentlyViewedRecipes([]);
      } finally {
        if (!cancelled) setIsRecentlyViewedLoading(false);
      }
    };

    void loadRecentlyViewedRecipes();

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!isRecipeTab) setIsFilterOpen(false);
  }, [isRecipeTab]);

  // Fetch search results (recipes/users/posts tabs)
  useEffect(() => {
    if (!queryParam.trim() && !includeIngredients && !excludeIngredients) return;

    if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    debounceTimer.current = window.setTimeout(() => {
      setPage(1);
      fetchResults(
        queryParam,
        1,
        filters,
        sort,
        activeTab,
        false,
        includeIngredients,
        excludeIngredients,
      );
    }, 300);

    return () => {
      if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    };
  }, [queryParam, filters, sort, activeTab, includeIngredients, excludeIngredients, fetchResults]);

  // Load saved states for all recipe IDs
  useEffect(() => {
    if (!token || allRecipeIds.length === 0) return;

    let cancelled = false;
    const missingIds = allRecipeIds.filter((id) => !(id in recipeSavedStateById));
    if (missingIds.length === 0) return;

    const load = async () => {
      const results = await Promise.allSettled(
        missingIds.map(async (recipeId) => {
          const response = await listCollections(
            { type: 'recipe', targetType: 'recipe', targetId: recipeId },
            token,
          );
          return { recipeId, state: resolveRecipeSavedState(response) };
        }),
      );
      if (cancelled) return;
      setRecipeSavedStateById((prev) => {
        const next = { ...prev };
        for (const r of results) {
          if (r.status === 'fulfilled') next[r.value.recipeId] = r.value.state;
        }
        return next;
      });
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [allRecipeIds, recipeSavedStateById, token]);

  const loadRecipeSavedState = useCallback(
    async (recipeId: string) => {
      if (!recipeId || !token) return null;
      const response = await listCollections(
        { type: 'recipe', targetType: 'recipe', targetId: recipeId },
        token,
      );
      const nextState = resolveRecipeSavedState(response);
      setRecipeSavedStateById((prev) => ({ ...prev, [recipeId]: nextState }));
      return nextState;
    },
    [token],
  );

  const updateRecipeSavedState = useCallback(
    (recipeId: string, nextState: Partial<RecipeSavedState>) => {
      if (!recipeId) return;
      setRecipeSavedStateById((prev) => {
        const cur = prev[recipeId] || {
          favoriteCollectionId: '',
          hasSavedCollections: false,
          isFavoriteSaved: false,
        };
        return { ...prev, [recipeId]: { ...cur, ...nextState } };
      });
    },
    [],
  );

  useEffect(() => {
    if (!isFilterOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!filterPopoverRef.current?.contains(event.target as Node)) setIsFilterOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFilterOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isFilterOpen]);

  const handleSearch = (newQuery: string) => {
    const nextQuery = newQuery.trim();
    // Don't reload if the query hasn't changed
    if (nextQuery === queryParam.trim()) return;
    const nextParams = new URLSearchParams(params);
    if (nextQuery) nextParams.set('q', nextQuery);
    else nextParams.delete('q');
    nextParams.set('tab', activeTab);
    setParams(nextParams, { replace: true });
  };

  const handleTabChange = (tab: SearchTab) => {
    if (tab === activeTab) return;
    const nextParams = new URLSearchParams(params);
    nextParams.set('tab', tab);
    setIsFilterOpen(false);
    setParams(nextParams, { replace: true });
  };

  // Load more for search tabs
  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchResults(
      queryParam,
      nextPage,
      filters,
      sort,
      activeTab,
      true,
      includeIngredients,
      excludeIngredients,
    );
  }, [
    activeTab,
    fetchResults,
    filters,
    hasMore,
    loading,
    loadingMore,
    page,
    queryParam,
    sort,
    includeIngredients,
    excludeIngredients,
  ]);

  const handleClearFilters = () => {
    setFilters({});
    setSort('newest');
  };

  const handleTrySearchAgain = () => {
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
  };

  const handleAdjustFilters = () => {
    setIsFilterOpen(true);
  };

  const updateRecipeSaveCount = (recipeId: string, delta: number) => {
    if (!delta) return;
    const update = (prev: SearchRecipeItem[]) =>
      prev.map((item) => {
        if (item.id !== recipeId) return item;
        const nextSaveCount = Math.max(toFiniteNumber(item.saveCount) + delta, 0);
        return {
          ...item,
          saveCount: nextSaveCount,
          isPopular: isPopularRecipe({ ...item, saveCount: nextSaveCount }),
        };
      });
    setRecipes(update);
  };

  const handleToggleRecipeFavorite = async (recipeId: string) => {
    if (!recipeId) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('feed.needLoginFavoriteRecipeMessage'),
      });
      return;
    }
    if (togglingFavoriteRecipeIds.includes(recipeId)) return;

    setTogglingFavoriteRecipeIds((prev) => [...prev, recipeId]);

    try {
      const currentSavedState =
        recipeSavedStateById[recipeId] || (await loadRecipeSavedState(recipeId));
      if (currentSavedState?.hasSavedCollections) {
        setCollectionModalRecipeId(recipeId);
        setIsCollectionModalOpen(true);
        return;
      }

      const nextFavoriteCollectionId = currentSavedState?.favoriteCollectionId || '';
      if (!nextFavoriteCollectionId) throw new Error('Favorite collection not found');

      const response = await addTargetToCollections(
        { targetType: 'recipe', targetId: recipeId, collectionIds: [nextFavoriteCollectionId] },
        token,
      );

      updateRecipeSavedState(recipeId, {
        favoriteCollectionId: nextFavoriteCollectionId,
        hasSavedCollections: true,
        isFavoriteSaved: true,
      });
      if (response.saveCreated) updateRecipeSaveCount(recipeId, 1);

      success({ title: t('recipe.detail.savedTitle'), message: t('recipe.detail.savedMessage') });
    } catch (error: any) {
      if (error?.message !== 'Favorite collection not found') void loadRecipeSavedState(recipeId);
      showErrorToast({
        title: t('feed.favoriteRecipeFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setTogglingFavoriteRecipeIds((prev) => prev.filter((item) => item !== recipeId));
    }
  };

  const handleCollectionSavedChange = (result: SaveToCollectionModalResult) => {
    if (!collectionModalRecipeId) return;
    const hadSavedCollections = Boolean(
      recipeSavedStateById[collectionModalRecipeId]?.hasSavedCollections,
    );
    if (result.saveCreated) updateRecipeSaveCount(collectionModalRecipeId, 1);
    if (!result.saved && hadSavedCollections) updateRecipeSaveCount(collectionModalRecipeId, -1);
    void loadRecipeSavedState(collectionModalRecipeId);
  };

  const postCards = useMemo(
    () =>
      posts
        .map((p) => mapPostToCard(p, postAuthorsById))
        .filter((item): item is PostCardModel => Boolean(item)),
    [posts, postAuthorsById],
  );
  const recentlyViewedCards = useMemo(
    () =>
      recentlyViewedRecipes
        .map(mapRecipeListItemToImageCard)
        .filter((item): item is RecentlyViewedRecipeCard => Boolean(item)),
    [recentlyViewedRecipes],
  );

  const activeResultCount =
    activeTab === 'recipes' ? recipes.length : activeTab === 'users' ? users.length : posts.length;
  const hasActiveResults = activeResultCount > 0;
  const canClearRecipeFilters =
    isRecipeTab && (Object.keys(filters).length > 0 || sort !== 'newest');
  const showRecentlyViewedSection = isRecentlyViewedLoading || recentlyViewedCards.length > 0;

  // For non-grid tabs without query → redirect
  if ((!queryParam || queryParam.trim() === '') && !includeIngredients && !excludeIngredients) {
    return null;
  }

  return (
    <div className="min-h-screen bg-bg pb-20">
      <div className="mx-auto max-w-[1400px] px-4 md:px-8">
        <div className="relative w-full max-w-3xl" ref={filterPopoverRef}>
          <SearchBar
            initialQuery={queryParam}
            onSearch={handleSearch}
            onToggleFilters={() => setIsFilterOpen((prev) => !prev)}
            isFilterOpen={isFilterOpen}
            showFilters={isRecipeTab}
            inputRef={searchInputRef}
            allowEmptySearch
          />
          {isRecipeTab && isFilterOpen && (
            <div className="absolute right-0 top-full z-50 -mt-3 w-full pt-3">
              <span
                aria-hidden="true"
                className="absolute right-6 top-[5px] h-4 w-4 rotate-45 border-l border-t border-[#deddf1] bg-white dark:border-[#38425f] dark:bg-[#111827]"
              />
              <SidebarFilters
                filters={filters}
                sort={sort}
                onChangeFilters={setFilters}
                onChangeSort={setSort}
                layout="popover"
                showPromo={false}
              />
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="inline-flex max-w-full items-end gap-6 border-b border-line">
          {SEARCH_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`relative flex h-10 min-w-0 items-center justify-center px-1 text-center text-[15px] font-extrabold transition ${
                  isActive
                    ? 'text-ink after:absolute after:bottom-[-1px] after:left-0 after:h-[2px] after:w-full after:bg-ink dark:text-white dark:after:bg-white'
                    : 'text-muted hover:text-ink dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span className="truncate">{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-8 lg:flex-row">
          <main className="min-w-0 flex-1 lg:w-[70%] xl:w-[75%]">
            {/* Active Content */}
            {queryParam && (
              <div className="mb-6">
                <h1 className="text-[18px] font-bold text-slate-600 md:text-[20px]">
                  {t('search.resultsFor', { query: queryParam })}
                </h1>
              </div>
            )}

            {/* Search tabs: Món ngon / Người dùng / Bài đăng */}

            <>
              {loading && !hasActiveResults ? (
                activeTab === 'recipes' ? (
                  <div className="grid grid-cols-1 gap-4">
                    {[...Array(6)].map((_, index) => (
                      <RecipeHorizontalSkeleton key={index} />
                    ))}
                  </div>
                ) : (
                  <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-primary" size={28} />
                  </div>
                )
              ) : hasActiveResults ? (
                <>
                  {activeTab === 'recipes' && (
                    <div className="grid grid-cols-1 gap-4">
                      {recipes.map((item) => (
                        <RecipeCardHorizontal
                          key={item.id}
                          to={getRecipeDetailPath({
                            _id: item.id,
                            shortId: item.urlId,
                            title: item.title,
                          })}
                          title={item.title}
                          imageUrl={item.img}
                          description={item.description}
                          time={item.cookTimeMin || item.cookTime}
                          likes={item.saveCount}
                          views={item.views}
                          rating={item.rating}
                          ratingCount={item.ratingCount}
                          isPopular={item.isPopular}
                          favorited={Boolean(recipeSavedStateById[item.id]?.hasSavedCollections)}
                          isTogglingFavorite={togglingFavoriteRecipeIds.includes(item.id)}
                          onToggleFavorite={() => {
                            void handleToggleRecipeFavorite(item.id);
                          }}
                          tags={item.tags}
                          ingredients={item.ingredients}
                          servings={item.servings}
                          authorName={item.user.name}
                          authorAvatarUrl={item.user.avatar}
                          createdAt={item.createdAt}
                        />
                      ))}
                    </div>
                  )}

                  {activeTab === 'users' && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {users.map((user) => (
                        <UserResultCard key={user.id} user={user} />
                      ))}
                    </div>
                  )}

                  {activeTab === 'posts' && (
                    <div className="flex flex-col gap-4">
                      {postCards.map((post) => (
                        <PostCard key={post.id} post={post} />
                      ))}
                    </div>
                  )}

                  <div className="flex justify-center py-8">
                    {hasMore ? (
                      <button
                        type="button"
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="inline-flex h-12 min-w-[156px] items-center justify-center gap-2 rounded-full border border-[#c9c4ff] bg-white px-6 text-[15px] font-extrabold text-[#6d5cff] shadow-[0_12px_26px_rgba(109,92,255,0.12)] transition hover:border-[#8d7cff] hover:bg-[#f8f7ff] disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#4d5a7a] dark:bg-[#111827] dark:text-[#b8adff] dark:hover:bg-[#1a2032]"
                      >
                        {loadingMore ? (
                          <Loader2 className="animate-spin" size={18} />
                        ) : (
                          <ChevronDown size={18} strokeWidth={2.4} />
                        )}
                        Xem thêm
                      </button>
                    ) : (
                      hasActiveResults && (
                        <p className="text-muted text-[14px]">{t('search.endOfResults')}</p>
                      )
                    )}
                  </div>
                </>
              ) : (
                <div className="py-4">
                  <div className="flex min-h-[420px] w-full flex-col items-center justify-center rounded-[18px] border border-[#deddf1] bg-surface px-6 py-12 text-center shadow-[0_18px_44px_rgba(96,92,174,0.08)] dark:border-[#38425f] dark:bg-[#111827] sm:px-10 lg:px-14">
                    <div className="relative mx-auto mb-5 flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#f1efff] text-[#6d5cff] dark:bg-[rgba(109,92,255,0.18)] dark:text-[#b8adff]">
                      <Sparkles
                        size={12}
                        className="absolute left-[-18px] top-6 text-[#a99dff]"
                        strokeWidth={2.4}
                      />
                      <Sparkles
                        size={12}
                        className="absolute right-[-18px] top-6 text-[#a99dff]"
                        strokeWidth={2.4}
                      />
                      {activeTab === 'recipes' ? (
                        <ChefHat size={34} strokeWidth={2.1} />
                      ) : activeTab === 'users' ? (
                        <UsersRound size={34} strokeWidth={2.1} />
                      ) : (
                        <MessageSquareText size={34} strokeWidth={2.1} />
                      )}
                    </div>

                    <h3 className="text-[18px] font-extrabold leading-tight text-ink">
                      {t('search.noResultsTitle', { query: queryParam })}
                    </h3>
                    <p className="mx-auto mt-4 max-w-[390px] text-[14px] font-medium leading-6 text-muted">
                      {t('search.noResultsDesc')}
                    </p>

                    <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={handleTrySearchAgain}
                        className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full border border-[#b8adff] bg-surface px-5 text-[14px] font-extrabold text-[#6d5cff] shadow-sm transition hover:border-[#8d7cff] hover:bg-[#f8f7ff] dark:bg-[#111827] dark:hover:bg-[#1a2032]"
                      >
                        <Search size={16} />
                        {t('search.tryAnotherSearch')}
                      </button>

                      {isRecipeTab && (
                        <button
                          type="button"
                          onClick={handleAdjustFilters}
                          className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6f63ff] to-[#a65cf5] px-5 text-[14px] font-extrabold text-white shadow-[0_14px_28px_rgba(111,99,255,0.24)] transition hover:brightness-105"
                        >
                          <SlidersHorizontal size={16} />
                          {t('search.adjustFilters')}
                        </button>
                      )}

                      {canClearRecipeFilters && (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="inline-flex h-11 min-w-[142px] items-center justify-center rounded-full px-4 text-[14px] font-bold text-muted transition hover:bg-soft hover:text-ink"
                        >
                          {t('search.clearFilters')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>

            {showRecentlyViewedSection ? (
              <SectionBlock
                title="Vừa truy cập"
                subtitle="Các công thức bạn đã xem gần đây"
                className="mt-10"
                actionLabel={t('feed.viewAllAction', 'Xem tất cả')}
                actionIcon={
                  <ArrowRight
                    size={14}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                }
                actionTo="/recipes/recently-viewed"
              >
                {isRecentlyViewedLoading && recentlyViewedCards.length === 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[...Array(RECENTLY_VIEWED_PREVIEW_LIMIT)].map((_, index) => (
                      <div
                        key={index}
                        className="aspect-[4/3] w-full animate-pulse rounded-[22px] bg-slate-100 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {recentlyViewedCards.map((item) => (
                      <RecipeCardImage
                        key={item.id}
                        recipeId={item.id}
                        to={item.to}
                        title={item.title}
                        imageUrl={item.imageUrl}
                        likes={item.likes}
                        authorName={item.authorName}
                        favorited={Boolean(recipeSavedStateById[item.id]?.hasSavedCollections)}
                      />
                    ))}
                  </div>
                )}
              </SectionBlock>
            ) : null}
          </main>

          <aside className="hidden shrink-0 lg:block lg:w-[360px] xl:w-[400px]">
            <div className="hidden mt-[50px] xl:sticky xl:top-28 xl:flex xl:w-full xl:flex-col xl:gap-4 xl:pr-1">
              <CooKinkPremiumCard />
              <CookinkMobileCard />
            </div>
          </aside>
        </div>
      </div>
      <SaveToCollectionModal
        open={isCollectionModalOpen && Boolean(collectionModalRecipeId)}
        onClose={() => setIsCollectionModalOpen(false)}
        targetType="recipe"
        targetId={collectionModalRecipeId}
        onSavedChange={handleCollectionSavedChange}
      />
    </div>
  );
}
