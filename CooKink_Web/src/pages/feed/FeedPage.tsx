import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ArrowRight,
  ChefHat,
  Clock3,
  Flame,
  MessageSquareText,
  Search,
  Sparkles,
  SquarePen,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import logoCooKink from '../../assets/logoCooKink.png';
import FeedTabs, { type FeedTabKey } from '../../components/feed/FeedTabs';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import CreatePostModal, {
  type CreatePostIntent,
  type EditPostInitialData,
} from '../../components/post/CreatePostModal';
import PostCard from '../../components/post/PostCard';
import type { Post as PostCardModel } from '../../components/post/types';
import SectionBlock from '../../components/recipe/SectionBlock';
import EmptyContentCard from '../../components/common/EmptyContentCard';
import RecipeCard, { type RecipeCardProps } from '../../components/recipe/RecipeCard';
import RecipeCardImage from '../../components/recipe/RecipeCardImage';
import { CooKinkPremiumCard, CookinkMobileCard } from '../../components/feed/ExploreSidebarCards';
import FeedLoadingState from '../../components/feed/FeedLoadingState';
import CategoryCarousel from '../../components/feed/CategoryCarousel';
import InfiniteList from '../../components/common/InfiniteList';
import UserAvatar from '../../components/ui/UserAvatar';
import {
  createPost,
  listPosts,
  normalizePostVisibility,
  togglePostLike,
  deletePost,
  updatePost,
  type CreatePostPayload,
  type FeedType,
  type PostItem,
} from '../../services/posts';
import {
  listRecipes,
  type RecipeIngredientItem,
  type RecipeListItem,
} from '../../services/recipes';
import { listSaves } from '../../services/saves';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { usersApi } from '../../services/users';
import { viewHistoryService } from '../../services/viewHistory';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { toDisplayUsername } from '../../services/userService';
import { normalizePostRecipeLayout } from '../../types/postRecipeLayout';
import i18n from '../../i18n';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import { resolvePostSavedState, type PostSavedState } from '../../utils/postCollections';
import { resolveRecipeSavedState, type RecipeSavedState } from '../../utils/recipeCollections';
import { getRecipeDetailPath, getRecipeObjectId } from '../../utils/recipeIdentity';
import { isPopularRecipe } from '../../utils/recipePopularity';
import usePaginatedList, {
  type PaginatedListSnapshot,
  type PaginationMode,
} from '../../hooks/usePaginatedList';
import {
  getRouteScrollKey,
  isPostFeedRouteKey,
  type RouteScrollNavigationState,
} from '../../app/shared/routeScroll';

type HomeRecipeItem = RecipeCardProps & {
  id: string;
  rating: number;
  publishedAt: string;
  isPublic?: boolean;
};
type ExploreCreatePostActionKey = 'attachRecipe';
type ExploreCreatePostAction = {
  key: ExploreCreatePostActionKey;
  label: string;
  icon: LucideIcon;
};
type ExploreFeedModeOption = {
  key: FeedType;
  labelKey: string;
  icon: React.ReactNode;
};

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

const EXPLORE_FEED_TYPES = new Set<FeedType>(['for-you', 'latest', 'following', 'trending']);
const POST_PAGE_LIMIT = 10;
const HOME_RECIPE_PREVIEW_LIMIT = 5;
const EXPLORE_FEED_CACHE_PREFIX = 'cookink-explore-feed-cache:';
const EXPLORE_FEED_CACHE_TTL_MS = 5 * 60 * 1000;

const normalizeExploreFeedType = (value: string | null): FeedType => {
  if (EXPLORE_FEED_TYPES.has(value as FeedType)) return value as FeedType;
  return 'for-you';
};

const exploreFeedModeOptions: ExploreFeedModeOption[] = [
  { key: 'for-you', labelKey: 'feed.feedModes.forYou', icon: <Sparkles size={15} /> },
  { key: 'latest', labelKey: 'feed.feedModes.latest', icon: <Clock3 size={15} /> },
  { key: 'following', labelKey: 'feed.feedModes.following', icon: <Users size={15} /> },
  { key: 'trending', labelKey: 'feed.feedModes.trending', icon: <Flame size={15} /> },
];

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

type ExploreFeedCachePayload = PaginatedListSnapshot<PostItem> & {
  authKey: string;
  feedType: FeedType;
  paginationMode: PaginationMode;
  savedAt: number;
};

const canUseSessionStorage = () => {
  if (typeof window === 'undefined') return false;

  try {
    return Boolean(window.sessionStorage);
  } catch {
    return false;
  }
};

const getExploreFeedCacheKey = (routeScrollKey: string, authKey: string) =>
  `${EXPLORE_FEED_CACHE_PREFIX}${authKey}:${routeScrollKey}`;

const readExploreFeedSnapshot = ({
  routeScrollKey,
  authKey,
  feedType,
  paginationMode,
  shouldRestore,
}: {
  routeScrollKey: string;
  authKey: string;
  feedType: FeedType;
  paginationMode: PaginationMode;
  shouldRestore: boolean;
}): PaginatedListSnapshot<PostItem> | null => {
  if (!shouldRestore || !isPostFeedRouteKey(routeScrollKey) || !canUseSessionStorage()) {
    return null;
  }

  try {
    const rawValue = window.sessionStorage.getItem(getExploreFeedCacheKey(routeScrollKey, authKey));
    if (!rawValue) return null;

    const payload = JSON.parse(rawValue) as Partial<ExploreFeedCachePayload>;
    const savedAt = toFiniteNumber(payload.savedAt);
    const isFresh = savedAt > 0 && Date.now() - savedAt <= EXPLORE_FEED_CACHE_TTL_MS;
    if (
      !isFresh ||
      payload.authKey !== authKey ||
      payload.feedType !== feedType ||
      payload.paginationMode !== paginationMode ||
      !Array.isArray(payload.items) ||
      payload.items.length === 0
    ) {
      return null;
    }

    return {
      items: payload.items,
      page: toFiniteNumber(payload.page),
      nextCursor: typeof payload.nextCursor === 'string' ? payload.nextCursor : null,
      hasMore: payload.hasMore !== false,
    };
  } catch {
    return null;
  }
};

const writeExploreFeedSnapshot = ({
  routeScrollKey,
  authKey,
  feedType,
  paginationMode,
  snapshot,
}: {
  routeScrollKey: string;
  authKey: string;
  feedType: FeedType;
  paginationMode: PaginationMode;
  snapshot: PaginatedListSnapshot<PostItem>;
}) => {
  if (
    !isPostFeedRouteKey(routeScrollKey) ||
    snapshot.items.length === 0 ||
    !canUseSessionStorage()
  ) {
    return;
  }

  const payload: ExploreFeedCachePayload = {
    ...snapshot,
    authKey,
    feedType,
    paginationMode,
    savedAt: Date.now(),
  };

  try {
    window.sessionStorage.setItem(
      getExploreFeedCacheKey(routeScrollKey, authKey),
      JSON.stringify(payload),
    );
  } catch {
    // Cache is an enhancement for route restoration; quota failures should not block navigation.
  }
};

const collectIngredients = (
  items: RecipeIngredientItem[] | undefined,
  tags: string[] | undefined,
) => {
  const fromIngredientItems = Array.isArray(items)
    ? items
        .filter((item) => item?.type !== 'section')
        .map((item) => toNonEmptyString(item?.ingredientName) || toNonEmptyString(item?.rawText))
        .filter(Boolean)
    : [];

  if (fromIngredientItems.length > 0) {
    return Array.from(new Set(fromIngredientItems)).slice(0, 6);
  }

  if (Array.isArray(tags) && tags.length > 0) {
    return Array.from(new Set(tags.map((item) => toNonEmptyString(item)).filter(Boolean))).slice(
      0,
      6,
    );
  }

  return [i18n.t('feed.defaultIngredient')];
};

const extractCategory = (tags: string[] | undefined) => {
  if (!Array.isArray(tags)) return '';
  const category = tags
    .map((item) => toNonEmptyString(item))
    .find((item) => item && !/\d+\s*kcal/i.test(item));
  return category || '';
};

const normalizeDifficulty = (value: unknown) => {
  const text = toNonEmptyString(value).toLowerCase();
  if (text.includes('easy') || text.includes('dễ')) return 'Easy';
  if (text.includes('hard') || text.includes('khó')) return 'Hard';
  if (text.includes('medium') || text.includes('trung bình')) return 'Medium';
  return 'Medium';
};

const toVietnameseDifficulty = (value: unknown) => {
  const normalized = normalizeDifficulty(value);
  if (normalized === 'Easy') return i18n.t('search.easy');
  if (normalized === 'Hard') return i18n.t('search.hard');
  return i18n.t('search.medium');
};

const mapRecipeToCard = (recipe: RecipeListItem): HomeRecipeItem => {
  const id = getRecipeObjectId(recipe);
  const title = toNonEmptyString(recipe.title) || i18n.t('feed.newRecipe');
  const description = toNonEmptyString(recipe.description) || i18n.t('feed.sharedByCommunity');
  const imageUrl =
    toNonEmptyString(recipe.coverImageUrl) ||
    (Array.isArray(recipe.images) ? toNonEmptyString(recipe.images[0]) : '');
  const cookTimeMin = toFiniteNumber(recipe.cookTimeMin, NaN);
  const cookTimeText = toNonEmptyString(recipe.cookTime);
  const displayTime =
    Number.isFinite(cookTimeMin) && cookTimeMin > 0
      ? Math.round(cookTimeMin)
      : cookTimeText || null;
  const likes = toFiniteNumber(recipe.saveCount);
  const views = toFiniteNumber(recipe.viewCount ?? recipe.views);
  const rating = toFiniteNumber(recipe.averageRating ?? recipe.rating);
  const category = extractCategory(recipe.tags);
  const ingredients = collectIngredients(recipe.ingredientItems, recipe.tags);
  const servingsValue = toFiniteNumber(recipe.servings, NaN);
  const servingsText = toNonEmptyString((recipe as { servingsText?: unknown }).servingsText);
  const displayServings = Number.isFinite(servingsValue)
    ? String(servingsValue)
    : servingsText || '';
  const recipeAuthor = recipe.authorId || recipe.author || recipe.user || recipe.userId;
  const authorName =
    toNonEmptyString(recipeAuthor?.displayName || recipeAuthor?.name) ||
    toNonEmptyString(recipe.authorName) ||
    i18n.t('feed.userFallbackName');
  const authorId =
    toNonEmptyString(recipeAuthor?._id) ||
    toNonEmptyString(recipeAuthor?.id) ||
    toNonEmptyString(recipeAuthor?.uid);
  const authorAvatarUrl =
    toNonEmptyString(recipeAuthor?.avatarUrl) ||
    toNonEmptyString(recipeAuthor?.avatar) ||
    toNonEmptyString(recipe.authorAvatarUrl) ||
    toNonEmptyString(recipe.authorAvatar);
  const recipeCreatedAt =
    toNonEmptyString(recipe.publishedAt) || toNonEmptyString(recipe.createdAt) || '';

  return {
    id,
    recipeId: id,
    to: getRecipeDetailPath(recipe) || `/recipe/${id}`,
    title,
    description,
    imageUrl,
    category,
    tags: Array.isArray(recipe.tags)
      ? recipe.tags.map((item) => toNonEmptyString(item)).filter(Boolean)
      : [],
    time: displayTime,
    likes,
    views,
    rating,
    ratingCount: toFiniteNumber(recipe.ratingCount),
    publishedAt: recipeCreatedAt,
    ingredients,
    cookTime: cookTimeText || undefined,
    servings: displayServings || undefined,
    isPublic: recipe.isPublic !== false,
    authorName,
    authorId,
    authorAvatarUrl,
    createdAt: recipeCreatedAt,
    isPopular: isPopularRecipe(recipe),
  };
};

const extractHashtags = (value: unknown) => {
  const text = toNonEmptyString(value);
  if (!text) return [];
  const matches = text.match(/#[^\s#]+/g) || [];
  return Array.from(
    new Set(matches.map((item) => item.trim().replace(/[.,!?;:]+$/, '')).filter(Boolean)),
  );
};

const resolvePostAuthorId = (authorField: unknown) => {
  if (typeof authorField === 'string') return toNonEmptyString(authorField);
  if (!authorField || typeof authorField !== 'object') return '';
  const author = authorField as { _id?: unknown; id?: unknown; uid?: unknown };
  return (
    toNonEmptyString(author._id) || toNonEmptyString(author.id) || toNonEmptyString(author.uid)
  );
};

const toDisplayPostHandle = (username: unknown, uid: unknown) => {
  const normalized = toNonEmptyString(username).replace(/^@+/, '');
  const seed = toNonEmptyString(uid);
  if (!normalized && !seed) return '';
  return toDisplayUsername(normalized, seed);
};

const getPostAuthor = (authorField: unknown): PostAuthorView => {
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

  if (typeof authorField !== 'object') {
    return {
      id: '',
      name: i18n.t('feed.userFallbackName'),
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
    username?: string;
    avatarUrl?: string;
    avatar?: string;
    premium?: { isActive: boolean; plan?: string };
  };
  const authorId = toNonEmptyString(author._id || author.id || author.uid);
  const uid = toNonEmptyString(author.uid) || authorId;
  const handle = toDisplayPostHandle(author.username, uid);
  const name =
    toNonEmptyString(author.displayName || author.name) ||
    handle ||
    i18n.t('feed.userFallbackName');
  return {
    id: authorId,
    name,
    handle,
    avatarUrl: toNonEmptyString(author.avatarUrl) || toNonEmptyString(author.avatar),
    premium: author.premium,
  };
};

const getPostAttachments = (value: unknown): PostAttachmentView[] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const source = item as {
        _id?: string;
        id?: string;
        title?: string;
        name?: string;
        description?: string;
        coverImageUrl?: string;
        images?: string[];
        cookTimeMin?: number;
        cookTime?: number | string;
        cookingTime?: number | string;
        servings?: number;
        difficulty?: string;
        ingredientItems?: RecipeIngredientItem[];
        ingredients?: Array<string | { name?: string; ingredientName?: string }>;
        tags?: string[];
        authorId?: unknown;
      };

      const id = toNonEmptyString(source._id) || toNonEmptyString(source.id);
      if (!id) return null;
      const recipeAuthor = getPostAuthor(source.authorId);
      const namesFromIngredients = Array.isArray(source.ingredients)
        ? source.ingredients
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
        Array.isArray(source.ingredientItems) && source.ingredientItems.length > 0
          ? collectIngredients(source.ingredientItems, source.tags)
          : namesFromIngredients.length > 0
            ? Array.from(new Set(namesFromIngredients)).slice(0, 6)
            : collectIngredients(undefined, source.tags);
      return {
        id,
        title:
          toNonEmptyString(source.title) ||
          toNonEmptyString(source.name) ||
          i18n.t('feed.newRecipe'),
        description: toNonEmptyString(source.description),
        imageUrl:
          toNonEmptyString(source.coverImageUrl) ||
          (Array.isArray(source.images) ? toNonEmptyString(source.images[0]) : ''),
        cookTimeMin: toFiniteNumber(
          source.cookTimeMin ?? source.cookTime ?? source.cookingTime,
          NaN,
        ),
        servings: toFiniteNumber(source.servings, NaN),
        difficulty: toVietnameseDifficulty(source.difficulty),
        ingredients,
        authorName: recipeAuthor.name,
        authorAvatar: recipeAuthor.avatarUrl,
        authorHandle: recipeAuthor.handle,
      } as PostAttachmentView;
    })
    .filter((item): item is PostAttachmentView => Boolean(item));
};

const exploreCreatePostActions: ExploreCreatePostAction[] = [
  { key: 'attachRecipe', label: i18n.t('feed.createActions.attachRecipe'), icon: BookOpen },
];

function ExploreCreatePostBox({
  avatarUrl,
  avatarName,
  isPremium,
  onCreatePost,
}: {
  avatarUrl: string;
  avatarName: string;
  isPremium?: boolean;
  onCreatePost: (intent?: CreatePostIntent) => void;
}) {
  const actionHandlers: Record<ExploreCreatePostActionKey, () => void> = {
    attachRecipe: () => onCreatePost('attachRecipe'),
  };

  return (
    <section className="mb-6 rounded-[15px] border border-[#E5E7EB] bg-white px-4 py-4 shadow-sm dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_16px_36px_rgba(2,8,23,0.28)] sm:px-5 sm:py-4">
      <div className="flex items-center gap-3">
        <UserAvatar src={avatarUrl} name={avatarName} size="lg" isPremium={isPremium} />

        <button
          type="button"
          onClick={() => onCreatePost()}
          className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-[#E2E8F0] bg-white px-3 text-left text-[13px] font-semibold text-[#94A3B8] transition hover:border-[#d9e1ec] hover:bg-[#F8FAFC] hover:text-[#64748B] dark:border-[#33415f] dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:border-[#52628a] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff] sm:min-h-[52px] sm:px-4 sm:text-[15px]"
        >
          <span className="block truncate">{i18n.t('feed.createPrompt')}</span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {exploreCreatePostActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.key}
                type="button"
                onClick={actionHandlers[action.key]}
                className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-[13px] border border-[#DDD6FE] bg-[#FFFFFF] transition-[transform,background-color,border-color,box-shadow] duration-200 hover:-translate-y-px hover:border-[#CFC4FF] hover:bg-[#F8F6FF] active:scale-[0.98] active:bg-[#F4F1FF] dark:border-[#4e4b8f] dark:bg-[#172237] dark:hover:border-[#7c73ff] dark:hover:bg-[#202a4c] dark:active:bg-[#263059] md:h-[50px] md:w-auto md:min-w-[152px] md:gap-2 md:rounded-[16px] md:px-3 lg:h-[52px] lg:min-w-[166px] lg:gap-2.5 lg:rounded-[18px] lg:px-3.5"
              >
                <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] bg-[#F3F0FF] text-[#5B4FF7] dark:bg-[#24385c] dark:text-[#b8c9ff] md:h-[34px] md:w-[34px] md:rounded-[10px] lg:h-[36px] lg:w-[36px]">
                  <Icon size={18} />
                </span>
                <span className="hidden text-[13px] font-semibold text-[#4F46E5] dark:text-[#c6d4ff] md:inline lg:text-[14px]">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HomeRecipePreviewGrid({
  recipes,
  recipeSavedStateById,
  togglingFavoriteRecipeIds,
  onToggleFavorite,
}: {
  recipes: HomeRecipeItem[];
  recipeSavedStateById: Record<string, RecipeSavedState>;
  togglingFavoriteRecipeIds: string[];
  onToggleFavorite: (recipeId: string) => void | Promise<void>;
}) {
  const previewRecipes = recipes.slice(0, HOME_RECIPE_PREVIEW_LIMIT);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {previewRecipes.map((item) => (
        <RecipeCard
          key={item.id || item.to}
          {...item}
          favorited={Boolean(recipeSavedStateById[item.id]?.hasSavedCollections)}
          isTogglingFavorite={togglingFavoriteRecipeIds.includes(item.id)}
          onToggleFavorite={() => {
            void onToggleFavorite(item.id);
          }}
          size="auto"
        />
      ))}
    </div>
  );
}

function HomeRecipeImagePreviewGrid({
  recipes,
  recipeSavedStateById,
  togglingFavoriteRecipeIds,
  onToggleFavorite,
}: {
  recipes: HomeRecipeItem[];
  recipeSavedStateById: Record<string, RecipeSavedState>;
  togglingFavoriteRecipeIds: string[];
  onToggleFavorite: (recipeId: string) => void | Promise<void>;
}) {
  const previewRecipes = recipes.slice(0, HOME_RECIPE_PREVIEW_LIMIT);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {previewRecipes.map((item) => (
        <RecipeCardImage
          key={item.id || item.to}
          recipeId={item.recipeId}
          to={item.to}
          title={item.title}
          imageUrl={item.imageUrl}
          likes={item.likes}
          authorName={item.authorName}
          favorited={Boolean(recipeSavedStateById[item.id]?.hasSavedCollections)}
          isTogglingFavorite={togglingFavoriteRecipeIds.includes(item.id)}
          onToggleFavorite={() => {
            void onToggleFavorite(item.id);
          }}
        />
      ))}
    </div>
  );
}

export default function FeedPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user } = useAuth();
  const { warning, error: showErrorToast, success: showSuccessToast } = useToast();
  const routeScrollKey = getRouteScrollKey(location.pathname, location.search);
  const routeNavigationState = (location.state ?? null) as RouteScrollNavigationState | null;
  const postFeedCacheAuthKey = useMemo(() => {
    const userId =
      toNonEmptyString((user as { _id?: unknown } | null)?._id) ||
      toNonEmptyString(user?.id) ||
      toNonEmptyString(user?.uid);
    if (userId) return `user:${userId}`;
    return token ? 'authenticated' : 'guest';
  }, [token, user]);
  const initialTab: FeedTabKey = params.get('tab') === 'explore' ? 'explore' : 'recipes';
  const isPremium = user?.premium?.isActive === true;

  const [activeTab, setActiveTab] = useState<FeedTabKey>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [exploreFeedType, setExploreFeedType] = useState<FeedType>(() =>
    normalizeExploreFeedType(params.get('feedType')),
  );
  const postPaginationMode: PaginationMode =
    exploreFeedType === 'latest' || exploreFeedType === 'following' ? 'cursor' : 'page';
  const [initialPostListSnapshot] = useState<PaginatedListSnapshot<PostItem> | null>(() =>
    readExploreFeedSnapshot({
      routeScrollKey,
      authKey: postFeedCacheAuthKey,
      feedType: exploreFeedType,
      paginationMode: postPaginationMode,
      shouldRestore: Boolean(routeNavigationState?.restoreScroll),
    }),
  );
  const [isRecipesLoading, setIsRecipesLoading] = useState(false);
  const [recipesLoadError, setRecipesLoadError] = useState('');
  const [latestRecipes, setLatestRecipes] = useState<HomeRecipeItem[]>([]);
  const [recommendedRecipes, setRecommendedRecipes] = useState<HomeRecipeItem[]>([]);
  const [viewHistoryRecipes, setViewHistoryRecipes] = useState<RecipeListItem[]>([]);
  const [postAuthorsById, setPostAuthorsById] = useState<Record<string, PostAuthorView>>({});
  const [likingPostIds, setLikingPostIds] = useState<string[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [recipeSavedStateById, setRecipeSavedStateById] = useState<
    Record<string, RecipeSavedState>
  >({});
  const [postSavedStateById, setPostSavedStateById] = useState<Record<string, PostSavedState>>({});
  const [savingPostIds, setSavingPostIds] = useState<string[]>([]);
  const [togglingFavoriteRecipeIds, setTogglingFavoriteRecipeIds] = useState<string[]>([]);
  const [collectionModalRecipeId, setCollectionModalRecipeId] = useState('');
  const [collectionModalPostId, setCollectionModalPostId] = useState('');
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [isPostCollectionModalOpen, setIsPostCollectionModalOpen] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [createPostIntent, setCreatePostIntent] = useState<CreatePostIntent>('default');
  const [editingPost, setEditingPost] = useState<EditPostInitialData | null>(null);

  useEffect(() => {
    const paramTab: FeedTabKey = params.get('tab') === 'explore' ? 'explore' : 'recipes';
    setActiveTab((current) => (current === paramTab ? current : paramTab));

    const paramFeedType = normalizeExploreFeedType(params.get('feedType'));
    setExploreFeedType((current) => (current === paramFeedType ? current : paramFeedType));
  }, [params]);

  const postListParams = useMemo(() => ({ feedType: exploreFeedType }), [exploreFeedType]);
  const fetchPostPage = useCallback(
    (request: {
      feedType: FeedType;
      page?: number;
      limit?: number;
      cursor?: string | null;
      signal?: AbortSignal;
    }) =>
      listPosts(
        {
          feedType: request.feedType,
          page: request.page,
          limit: request.limit,
          cursor: request.cursor,
          signal: request.signal,
        },
        token || undefined,
      ),
    [token],
  );

  const postList = usePaginatedList<PostItem, { feedType: FeedType }>({
    fetchPage: fetchPostPage,
    params: postListParams,
    mode: postPaginationMode,
    limit: POST_PAGE_LIMIT,
    resetKeys: [exploreFeedType, postPaginationMode, token],
    getItemId: (post) => toNonEmptyString(post._id) || toNonEmptyString(post.id),
    initialSnapshot: initialPostListSnapshot,
  });
  const {
    items: posts,
    setItems: setPosts,
    page: postPage,
    nextCursor: postNextCursor,
    hasMore: postHasMore,
  } = postList;

  useEffect(() => {
    if (activeTab !== 'explore' || posts.length === 0) return;

    writeExploreFeedSnapshot({
      routeScrollKey,
      authKey: postFeedCacheAuthKey,
      feedType: exploreFeedType,
      paginationMode: postPaginationMode,
      snapshot: {
        items: posts,
        page: postPage,
        nextCursor: postNextCursor,
        hasMore: postHasMore,
      },
    });
  }, [
    activeTab,
    exploreFeedType,
    postFeedCacheAuthKey,
    postHasMore,
    postNextCursor,
    postPage,
    postPaginationMode,
    posts,
    routeScrollKey,
  ]);

  useEffect(() => {
    let cancelled = false;

    const loadRecipesData = async () => {
      setIsRecipesLoading(true);
      setRecipesLoadError('');
      try {
        const [latestRes, recommendRes] = await Promise.all([
          listRecipes(
            { page: 1, limit: HOME_RECIPE_PREVIEW_LIMIT, sort: 'latest' },
            token || undefined,
          ),
          listRecipes(
            { page: 1, limit: HOME_RECIPE_PREVIEW_LIMIT, sort: 'recommended' },
            token || undefined,
          ),
        ]);

        if (cancelled) return;

        const latestItems = (latestRes as any).items || [];
        const recommendedItems = (recommendRes as any).items || [];

        const latestCards = latestItems.map(mapRecipeToCard).filter((item: any) => item.id);
        const recommendedCards = recommendedItems
          .map(mapRecipeToCard)
          .filter((item: any) => item.id);

        setLatestRecipes(latestCards);
        setRecommendedRecipes(recommendedCards);

        if (token) {
          const localIds = Array.from(
            new Set(
              [...latestCards, ...recommendedCards].map((item: any) => item.id).filter(Boolean),
            ),
          );
          const missingIds = localIds.filter((id) => !(id in recipeSavedStateById));
          if (missingIds.length > 0) {
            Promise.allSettled(
              missingIds.map(async (recipeId) => {
                const res = await listCollections(
                  { type: 'recipe', targetType: 'recipe', targetId: recipeId },
                  token,
                );
                return { recipeId, state: resolveRecipeSavedState(res) };
              }),
            ).then((results) => {
              if (cancelled) return;
              setRecipeSavedStateById((prev) => {
                const next = { ...prev };
                for (const res of results) {
                  if (res.status === 'fulfilled') next[res.value.recipeId] = res.value.state;
                }
                return next;
              });
            });
          }
        }
      } catch (error: any) {
        if (cancelled) return;
        setRecipesLoadError(
          error?.response?.data?.message || error?.message || t('feed.loadError'),
        );
      } finally {
        if (!cancelled) {
          setIsRecipesLoading(false);
        }
      }
    };

    const loadViewHistory = async () => {
      if (!token) {
        setViewHistoryRecipes([]);
        return;
      }
      try {
        const response = await viewHistoryService.getViewHistory(
          'recipe',
          HOME_RECIPE_PREVIEW_LIMIT,
          token || undefined,
        );
        if (cancelled) return;
        const items = response.data?.items || [];
        const targets = items.map((item) => item.target).filter(Boolean) as RecipeListItem[];
        setViewHistoryRecipes(targets);
      } catch (error) {
        // Silent fail
      }
    };

    void loadRecipesData();
    void loadViewHistory();

    return () => {
      cancelled = true;
    };
  }, [token, t]);

  useEffect(() => {
    const uniqueAuthorIds = Array.from(
      new Set(posts.map((post) => resolvePostAuthorId(post.authorId)).filter(Boolean)),
    );
    if (uniqueAuthorIds.length === 0) {
      if (Object.keys(postAuthorsById).length > 0) {
        setPostAuthorsById({});
      }
      return;
    }

    const missingAuthorIds = uniqueAuthorIds.filter((authorId) => !postAuthorsById[authorId]);
    if (missingAuthorIds.length === 0) return;

    let cancelled = false;

    const fetchPostAuthors = async () => {
      const results = await Promise.allSettled(
        missingAuthorIds.map(async (authorId) => {
          const response = await usersApi.getUserProfile(authorId, token || undefined);
          const profile = response.user;
          const profileId =
            toNonEmptyString(profile._id) || toNonEmptyString(profile.id) || authorId;
          const profileUid = toNonEmptyString(profile.uid) || profileId;
          const handle = toDisplayPostHandle(profile.username, profileUid);
          const authorName =
            toNonEmptyString(profile.displayName || profile.name) ||
            handle ||
            i18n.t('feed.userFallbackName');
          return {
            authorId,
            author: {
              id: profileId,
              name: authorName,
              handle,
              avatarUrl: toNonEmptyString(profile.avatarUrl) || toNonEmptyString(profile.avatar),
              premium: profile.premium,
            } as PostAuthorView,
          };
        }),
      );

      if (cancelled) return;

      setPostAuthorsById((prev) => {
        const next = { ...prev };
        results.forEach((result, index) => {
          const authorId = missingAuthorIds[index];
          if (result.status === 'fulfilled') {
            next[authorId] = result.value.author;
            return;
          }

          next[authorId] = {
            id: authorId,
            name: i18n.t('feed.userFallbackName'),
            handle: '',
            avatarUrl: '',
          };
        });
        return next;
      });
    };

    void fetchPostAuthors();
    return () => {
      cancelled = true;
    };
  }, [postAuthorsById, posts, token]);

  useEffect(() => {
    if (!location.state || !(location.state as { focusSearch?: boolean }).focusSearch) return;
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  useEffect(() => {
    let cancelled = false;
    const loadSavedTargets = async () => {
      if (!token) {
        setSavedPostIds([]);
        setPostSavedStateById({});
        setCollectionModalPostId('');
        setIsPostCollectionModalOpen(false);
        return;
      }
      try {
        const savedPostsResponse = await listSaves(
          { targetType: 'post', page: 1, limit: 200 },
          token,
        );
        if (cancelled) return;
        setSavedPostIds(
          savedPostsResponse.data.map((item) => toNonEmptyString(item.targetId)).filter(Boolean),
        );
      } catch {
        if (!cancelled) {
          setSavedPostIds([]);
        }
      }
    };
    void loadSavedTargets();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const recipeIds = useMemo(
    () =>
      Array.from(
        new Set(
          [...(latestRecipes as any[]), ...(recommendedRecipes as any[]), ...viewHistoryRecipes]
            .map((item) => toNonEmptyString(item._id) || toNonEmptyString(item.id))
            .filter(Boolean),
        ),
      ),
    [latestRecipes, recommendedRecipes, viewHistoryRecipes],
  );

  const loadRecipeSavedState = useCallback(
    async (recipeId: string) => {
      if (!recipeId || !token) return null;

      const response = await listCollections(
        { type: 'recipe', targetType: 'recipe', targetId: recipeId },
        token,
      );
      const nextState = resolveRecipeSavedState(response);
      setRecipeSavedStateById((prev) => ({
        ...prev,
        [recipeId]: nextState,
      }));
      return nextState;
    },
    [token],
  );

  const updateRecipeSavedState = useCallback(
    (recipeId: string, nextState: Partial<RecipeSavedState>) => {
      if (!recipeId) return;

      setRecipeSavedStateById((prev) => {
        const currentState = prev[recipeId] || {
          favoriteCollectionId: '',
          hasSavedCollections: false,
          isFavoriteSaved: false,
        };

        return {
          ...prev,
          [recipeId]: {
            ...currentState,
            ...nextState,
          },
        };
      });
    },
    [],
  );

  const loadPostSavedState = useCallback(
    async (postId: string) => {
      if (!postId || !token) return null;

      const response = await listCollections(
        { type: 'post', targetType: 'post', targetId: postId },
        token,
      );
      const nextState = resolvePostSavedState(response);
      setPostSavedStateById((prev) => ({
        ...prev,
        [postId]: nextState,
      }));
      return nextState;
    },
    [token],
  );

  const updatePostSavedState = useCallback((postId: string, nextState: Partial<PostSavedState>) => {
    if (!postId) return;

    setPostSavedStateById((prev) => {
      const currentState = prev[postId] || {
        savedCollectionId: '',
        hasSavedCollections: false,
        isDefaultSaved: false,
      };

      return {
        ...prev,
        [postId]: {
          ...currentState,
          ...nextState,
        },
      };
    });
  }, []);

  const applyPostSavedState = useCallback(
    (postId: string, saved: boolean) => {
      setSavedPostIds((prev) => {
        const hasId = prev.includes(postId);
        if (saved) return hasId ? prev : [...prev, postId];
        return hasId ? prev.filter((item) => item !== postId) : prev;
      });
      setPosts((prev) =>
        prev.map((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (itemId !== postId) return item;
          return {
            ...item,
            saved,
          };
        }),
      );
    },
    [setPosts],
  );

  useEffect(() => {
    if (!token) {
      setRecipeSavedStateById({});
      setTogglingFavoriteRecipeIds([]);
      setCollectionModalRecipeId('');
      setIsCollectionModalOpen(false);
      return;
    }

    if (recipeIds.length === 0) return;

    let cancelled = false;
    const missingRecipeIds = recipeIds.filter((recipeId) => !(recipeId in recipeSavedStateById));
    if (missingRecipeIds.length === 0) return;

    const loadRecipeSavedStates = async () => {
      const results = await Promise.allSettled(
        missingRecipeIds.map(async (recipeId) => {
          const response = await listCollections(
            { type: 'recipe', targetType: 'recipe', targetId: recipeId },
            token,
          );
          return { recipeId, state: resolveRecipeSavedState(response) };
        }),
      );

      if (cancelled) return;

      setRecipeSavedStateById((prev) => {
        const nextState = { ...prev };
        for (const result of results) {
          if (result.status !== 'fulfilled') continue;
          nextState[result.value.recipeId] = result.value.state;
        }
        return nextState;
      });
    };

    void loadRecipeSavedStates();

    return () => {
      cancelled = true;
    };
  }, [recipeIds, recipeSavedStateById, token]);

  const mappedHistoryRecipes = useMemo(
    () => viewHistoryRecipes.map(mapRecipeToCard).filter((item) => item.id),
    [viewHistoryRecipes],
  );
  const visiblePosts = useMemo(() => {
    return posts;
  }, [posts]);

  const handleSearch = () => {
    const term = searchTerm.trim();
    // If empty, just blur the input — no search, no reload
    if (!term) {
      searchInputRef.current?.blur();
      return;
    }
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleTogglePostLike = async (postId: string) => {
    if (!postId) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginLikePostMessage'),
      });
      return;
    }
    if (likingPostIds.includes(postId)) return;

    const previousPost = posts.find((item) => {
      const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
      return itemId === postId;
    });
    if (!previousPost) return;

    const previousLiked = Boolean(previousPost.liked);
    const previousLikeCount = toFiniteNumber(previousPost.likeCount);
    const optimisticLiked = !previousLiked;
    const optimisticLikeCount = Math.max(previousLikeCount + (optimisticLiked ? 1 : -1), 0);

    setLikingPostIds((prev) => [...prev, postId]);
    setPosts((prev) =>
      prev.map((item) => {
        const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
        if (itemId !== postId) return item;
        return {
          ...item,
          liked: optimisticLiked,
          likeCount: optimisticLikeCount,
        };
      }),
    );

    try {
      const response = await togglePostLike(postId, token);
      setPosts((prev) =>
        prev.map((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (itemId !== postId) return item;
          return {
            ...item,
            liked: Boolean(response.liked),
            likeCount: toFiniteNumber(response.likeCount, optimisticLikeCount),
          };
        }),
      );
    } catch (error: any) {
      setPosts((prev) =>
        prev.map((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          if (itemId !== postId) return item;
          return {
            ...item,
            liked: previousLiked,
            likeCount: previousLikeCount,
          };
        }),
      );
      showErrorToast({
        title: t('post.detail.likePostFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setLikingPostIds((prev) => prev.filter((item) => item !== postId));
    }
  };

  const handleTogglePostSave = async (postId: string) => {
    if (!postId) return;
    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginSavePostMessage'),
      });
      return;
    }
    if (savingPostIds.includes(postId)) return;

    setSavingPostIds((prev) => [...prev, postId]);

    try {
      const currentSavedState = postSavedStateById[postId] || (await loadPostSavedState(postId));
      const hasSavedPost =
        savedPostIds.includes(postId) || Boolean(currentSavedState?.hasSavedCollections);

      if (hasSavedPost) {
        setCollectionModalPostId(postId);
        setIsPostCollectionModalOpen(true);
        return;
      }

      const nextSavedCollectionId = currentSavedState?.savedCollectionId || '';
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

      updatePostSavedState(postId, {
        savedCollectionId: nextSavedCollectionId,
        hasSavedCollections: true,
        isDefaultSaved: true,
      });
      applyPostSavedState(postId, Boolean(response.saved));
      showSuccessToast({
        title: t('collections.modal.savedTitle'),
        message: t('collections.modal.savedMessage', {
          target: t('collections.modal.postLabel').toLowerCase(),
        }),
      });
    } catch (error: any) {
      if (error?.message !== 'Post collection not found') {
        void loadPostSavedState(postId);
      }
      showErrorToast({
        title: t('post.detail.savePostFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setSavingPostIds((prev) => prev.filter((item) => item !== postId));
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!token) return;
    if (!window.confirm(t('post.detail.deletePostConfirm'))) return;
    try {
      await deletePost(postId, token);
      setPosts((prev) => prev.filter((p) => (p._id || p.id) !== postId));
      showSuccessToast({ title: t('post.detail.deletePostSuccessTitle') });
    } catch (err: any) {
      showErrorToast({
        title: t('post.detail.deletePostFailedTitle'),
        message:
          err?.response?.data?.message || err?.message || t('post.detail.deletePostFailedMessage'),
      });
    }
  };

  const updateRecipeSaveCount = (recipeId: string, delta: number) => {
    if (!delta) return;

    const updateHomeRecipeItems = (items: HomeRecipeItem[]) =>
      items.map((item) => {
        if (item.id !== recipeId) return item;

        return {
          ...item,
          likes: Math.max(toFiniteNumber(item.likes) + delta, 0),
        };
      });

    setLatestRecipes(updateHomeRecipeItems);
    setRecommendedRecipes(updateHomeRecipeItems);
    setViewHistoryRecipes((prev) =>
      prev.map((item) => {
        const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
        if (itemId !== recipeId) return item;

        const nextSaveCount = Math.max(toFiniteNumber(item.saveCount) + delta, 0);
        return {
          ...item,
          saveCount: nextSaveCount,
        };
      }),
    );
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
      if (!nextFavoriteCollectionId) {
        throw new Error('Favorite collection not found');
      }

      const response = await addTargetToCollections(
        {
          targetType: 'recipe',
          targetId: recipeId,
          collectionIds: [nextFavoriteCollectionId],
        },
        token,
      );

      updateRecipeSavedState(recipeId, {
        favoriteCollectionId: nextFavoriteCollectionId,
        hasSavedCollections: true,
        isFavoriteSaved: true,
      });

      if (response.saveCreated) {
        updateRecipeSaveCount(recipeId, 1);
      }

      showSuccessToast({
        title: t('recipe.detail.savedTitle'),
        message: t('recipe.detail.savedMessage'),
      });
    } catch (error: any) {
      if (error?.message !== 'Favorite collection not found') {
        void loadRecipeSavedState(recipeId);
      }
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

    if (result.saveCreated) {
      updateRecipeSaveCount(collectionModalRecipeId, 1);
    }
    if (!result.saved && hadSavedCollections) {
      updateRecipeSaveCount(collectionModalRecipeId, -1);
    }

    void loadRecipeSavedState(collectionModalRecipeId);
  };

  const handlePostCollectionSavedChange = (result: SaveToCollectionModalResult) => {
    if (!collectionModalPostId) return;

    const currentSavedCollectionId =
      postSavedStateById[collectionModalPostId]?.savedCollectionId || '';

    updatePostSavedState(collectionModalPostId, {
      hasSavedCollections: result.saved,
      isDefaultSaved: currentSavedCollectionId
        ? result.collectionIds.includes(currentSavedCollectionId)
        : result.saved,
    });
    applyPostSavedState(collectionModalPostId, result.saved);
    void loadPostSavedState(collectionModalPostId);
  };

  const handleTabChange = (nextTab: FeedTabKey) => {
    if (nextTab === activeTab) return;

    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(params);
    if (nextTab === 'explore') {
      nextParams.set('tab', 'explore');
      nextParams.set('feedType', exploreFeedType);
    } else {
      nextParams.delete('tab');
      nextParams.delete('feedType');
    }
    setParams(nextParams, { replace: true });
  };

  const handleExploreFeedTypeChange = (nextFeedType: FeedType) => {
    if (nextFeedType === exploreFeedType) return;

    setExploreFeedType(nextFeedType);
    const nextParams = new URLSearchParams(params);
    nextParams.set('tab', 'explore');
    nextParams.set('feedType', nextFeedType);
    setParams(nextParams, { replace: true });
  };

  const handleOpenCreatePostModal = (intent: CreatePostIntent = 'default') => {
    setEditingPost(null);
    setCreatePostIntent(intent);
    setIsCreatePostOpen(true);
  };

  const handleOpenEditPostModal = (postData: EditPostInitialData) => {
    setEditingPost(postData);
    setCreatePostIntent('default');
    setIsCreatePostOpen(true);
  };

  const handleClosePostModal = () => {
    setIsCreatePostOpen(false);
    setEditingPost(null);
  };

  const handleSubmitCreatePost = async (payload: CreatePostPayload) => {
    if (!token) {
      throw new Error('Missing token');
    }

    const created = await createPost(payload, token);
    const createdId = toNonEmptyString(created._id) || toNonEmptyString(created.id);

    setPosts((prev) => {
      if (!createdId) return [created, ...prev];

      return [
        created,
        ...prev.filter((item) => {
          const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
          return itemId !== createdId;
        }),
      ];
    });

    setActiveTab('explore');
    const nextParams = new URLSearchParams(params);
    nextParams.set('tab', 'explore');
    nextParams.set('feedType', exploreFeedType);
    setParams(nextParams, { replace: true });

    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });

    return created;
  };

  const handleSubmitEditPost = async (payload: CreatePostPayload) => {
    if (!editingPost || !token) {
      throw new Error('Missing token');
    }

    const updated = await updatePost(editingPost.id, payload, token);
    const updatedId =
      toNonEmptyString(updated._id) || toNonEmptyString(updated.id) || editingPost.id;

    setPosts((prev) =>
      prev.map((item) => {
        const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
        if (itemId !== updatedId) return item;
        return {
          ...item,
          ...updated,
          _id: updated._id || item._id,
          id: updated.id || item.id,
        };
      }),
    );
  };

  const currentUserName =
    toNonEmptyString(user?.displayName) ||
    toNonEmptyString(user?.name) ||
    i18n.t('feed.userFallbackName');
  const currentUserAvatar = toNonEmptyString(user?.avatarUrl) || toNonEmptyString(user?.avatar);
  const currentUserAvatarName = (() => {
    const uid =
      toNonEmptyString((user as { _id?: unknown } | null)?._id) ||
      toNonEmptyString(user?.id) ||
      toNonEmptyString(user?.uid);
    return uid ? `${currentUserName}|${uid}` : currentUserName || toNonEmptyString(user?.username);
  })();

  return (
    <div className="pb-2">
      <div className="sticky top-[var(--ck-header-h)] z-40 pb-3 pt-2">
        <div className="mx-auto w-full max-w-[430px]">
          <FeedTabs activeTab={activeTab} onTabChange={handleTabChange} />
        </div>
      </div>

      {activeTab === 'recipes' ? (
        <section className="mx-auto mt-1 w-full max-w-[900px] px-1 text-center sm:px-3">
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              <img
                src={logoCooKink}
                alt={t('feed.logoAlt')}
                className="block h-[58px] w-auto max-w-[54vw] object-contain sm:h-[74px] md:h-[86px]"
              />
              <h1 className="select-none text-[clamp(34px,4.2vw,52px)] font-['Dancing_Script'] font-bold leading-none tracking-[-0.01em]">
                <span className="text-[#3b3146] dark:text-[#eaeef7]">CooK</span>
                <span className="bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
                  ink
                </span>
              </h1>
            </div>

            <div className="w-full max-w-[860px]">
              <div className="mx-auto flex h-[64px] items-center gap-2 rounded-[22px] border border-[#ececf5] bg-white px-3 shadow-[0_10px_24px_rgba(120,120,160,0.14)] dark:border-[#6473a4]/60 dark:bg-[#111a2d] dark:shadow-[0_16px_32px_rgba(2,6,23,0.52)]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[rgba(59,164,255,0.14)] text-[#3ba4ff] dark:bg-[rgba(59,130,246,0.22)] dark:text-[#80c6ff]">
                  <Search size={19} />
                </span>
                <input
                  ref={searchInputRef}
                  id="feed-search-input"
                  className="h-full flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-[#94a3b8] dark:placeholder:text-[#7f90b4]"
                  placeholder={t('feed.ingredientSearchPlaceholder')}
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handleSearch();
                  }}
                />
                <button
                  className="inline-flex h-11 items-center rounded-[14px] bg-gradient-to-r from-[#3ba4ff] to-[#6c63ff] px-5 text-[14px] font-bold text-white shadow-[0_10px_20px_rgba(108,99,255,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_26px_rgba(108,99,255,0.34)] active:scale-[0.98] dark:shadow-[0_14px_28px_rgba(37,99,235,0.34)] dark:hover:shadow-[0_18px_32px_rgba(79,70,229,0.42)]"
                  onClick={handleSearch}
                >
                  {t('common.search')}
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {activeTab === 'recipes' ? (
        <div className="mx-auto w-full max-w-[1200px] px-2 sm:px-3">
          <CategoryCarousel />
        </div>
      ) : null}

      {activeTab === 'recipes' ? (
        isRecipesLoading ? (
          <FeedLoadingState />
        ) : recipesLoadError ? (
          <div className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-5 text-[14px] text-red-700 shadow-app dark:border-red-500/40 dark:bg-[rgba(127,29,29,0.35)] dark:text-red-200">
            {recipesLoadError}
          </div>
        ) : (
          <div className="mt-4">
            {latestRecipes.length === 0 &&
            recommendedRecipes.length === 0 &&
            mappedHistoryRecipes.length === 0 ? (
              <EmptyContentCard
                icon={<ChefHat size={34} strokeWidth={2.1} />}
                title={t('feed.noRecipesTitle')}
                description={t('feed.noRecipesDescription')}
                className="px-1 sm:px-3"
                actions={
                  <button
                    type="button"
                    onClick={() => navigate('/recipes/new')}
                    className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6f63ff] to-[#3ba4ff] px-5 text-[14px] font-extrabold text-white shadow-[0_14px_28px_rgba(79,70,229,0.24)] transition hover:brightness-105"
                  >
                    <ChefHat size={16} />
                    {t('profile.page.createRecipeAction')}
                  </button>
                }
              />
            ) : (
              <>
                {recommendedRecipes.length > 0 ? (
                  <SectionBlock
                    title={t('feed.recommendedTitle')}
                    subtitle={t('feed.recommendedSubtitle')}
                    actionLabel={t('feed.viewAllAction', 'Xem tất cả')}
                    actionIcon={
                      <ArrowRight
                        size={14}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    }
                    actionTo="/recipes/recommended"
                    className="mt-4"
                  >
                    <HomeRecipePreviewGrid
                      recipes={recommendedRecipes}
                      recipeSavedStateById={recipeSavedStateById}
                      togglingFavoriteRecipeIds={togglingFavoriteRecipeIds}
                      onToggleFavorite={handleToggleRecipeFavorite}
                    />
                  </SectionBlock>
                ) : null}

                {latestRecipes.length > 0 ? (
                  <SectionBlock
                    title="Vừa lên sóng"
                    subtitle="Các công thức mới nhất từ cộng đồng"
                    actionLabel={t('feed.viewAllAction', 'Xem tất cả')}
                    actionIcon={
                      <ArrowRight
                        size={14}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    }
                    actionTo="/recipes/latest"
                    className="mt-8"
                  >
                    <HomeRecipePreviewGrid
                      recipes={latestRecipes}
                      recipeSavedStateById={recipeSavedStateById}
                      togglingFavoriteRecipeIds={togglingFavoriteRecipeIds}
                      onToggleFavorite={handleToggleRecipeFavorite}
                    />
                  </SectionBlock>
                ) : null}

                {mappedHistoryRecipes.length > 0 ? (
                  <SectionBlock
                    title="Vừa truy cập"
                    subtitle="Các công thức bạn đã xem gần đây"
                    className="mt-8"
                    actionLabel={t('feed.viewAllAction', 'Xem tất cả')}
                    actionIcon={
                      <ArrowRight
                        size={14}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    }
                    actionTo="/recipes/recently-viewed"
                  >
                    <HomeRecipeImagePreviewGrid
                      recipes={mappedHistoryRecipes}
                      recipeSavedStateById={recipeSavedStateById}
                      togglingFavoriteRecipeIds={togglingFavoriteRecipeIds}
                      onToggleFavorite={handleToggleRecipeFavorite}
                    />
                  </SectionBlock>
                ) : null}
              </>
            )}
          </div>
        )
      ) : (
        <div className="xl:pr-[432px]">
          <div>
            <div className="mb-6 flex flex-wrap gap-2.5">
              {exploreFeedModeOptions.map((item) => {
                const active = exploreFeedType === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleExploreFeedTypeChange(item.key)}
                    className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] font-bold transition ${
                      active
                        ? 'border-transparent bg-gradient-to-r from-[#3ba4ff] to-[#6c63ff] text-white shadow-[0_12px_24px_rgba(108,99,255,0.26)] dark:shadow-[0_14px_28px_rgba(79,70,229,0.4)]'
                        : 'border-[#e5e8f6] bg-white text-[#6b7280] shadow-[0_6px_14px_rgba(120,120,160,0.1)] hover:border-primary/30 hover:text-ink dark:border-[#5d6a94]/60 dark:bg-[#121b2f] dark:text-[#9cadcf] dark:shadow-[0_8px_16px_rgba(2,6,23,0.48)] dark:hover:border-[#8da0da] dark:hover:text-[#d8e4ff]'
                    }`}
                    aria-pressed={active}
                  >
                    {item.icon}
                    {t(item.labelKey)}
                  </button>
                );
              })}
            </div>

            <ExploreCreatePostBox
              avatarUrl={currentUserAvatar}
              avatarName={currentUserAvatarName}
              isPremium={isPremium}
              onCreatePost={handleOpenCreatePostModal}
            />

            <InfiniteList
              items={visiblePosts}
              getItemKey={(post, index) =>
                toNonEmptyString(post._id) || toNonEmptyString(post.id) || `post-${index}`
              }
              renderItem={(post) => {
                const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
                if (!postId) return null;
                const embeddedAuthor = getPostAuthor(post.authorId);
                const authorId = embeddedAuthor.id || resolvePostAuthorId(post.authorId);
                const author = (authorId ? postAuthorsById[authorId] : undefined) || embeddedAuthor;
                const attachments = getPostAttachments(post.recipeIds);
                const createdAtRaw = toNonEmptyString(post.createdAt || post.updatedAt);
                const visibility = normalizePostVisibility(post.visibility, post.isPublic);
                const postModel: PostCardModel = {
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
                    servings:
                      Number.isFinite(item.servings) && item.servings > 0
                        ? item.servings
                        : undefined,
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
                  saved: savedPostIds.includes(postId) || Boolean(post.saved),
                  commentHref: `/post/${postId}`,
                  onLike: () => {
                    void handleTogglePostLike(postId);
                  },
                  onSave: () => {
                    void handleTogglePostSave(postId);
                  },
                  onDelete: () => {
                    void handleDeletePost(postId);
                  },
                  onEdit: () => {
                    handleOpenEditPostModal({
                      id: postId,
                      content: toNonEmptyString(post.content),
                      recipeIds: attachments.map((item) => item.id),
                      recipeLayout: normalizePostRecipeLayout(post.recipeLayout),
                      visibility,
                    });
                  },
                };

                return <PostCard post={postModel} />;
              }}
              isInitialLoading={postList.isInitialLoading}
              isLoadingMore={postList.isLoadingMore}
              hasMore={postList.hasMore}
              error={postList.error}
              onLoadMore={() => {
                void postList.loadMore();
              }}
              onRetry={() => {
                if (posts.length === 0) {
                  void postList.reset();
                  return;
                }
                void postList.loadMore();
              }}
              emptyState={
                <EmptyContentCard
                  icon={<MessageSquareText size={34} strokeWidth={2.1} />}
                  title={t('feed.noPostsTitle')}
                  description={t('feed.noPostsDescription')}
                  className="mt-5"
                  actions={
                    <button
                      type="button"
                      onClick={() => handleOpenCreatePostModal()}
                      className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6f63ff] to-[#3ba4ff] px-5 text-[14px] font-extrabold text-white shadow-[0_14px_28px_rgba(79,70,229,0.24)] transition hover:brightness-105"
                    >
                      <SquarePen size={16} />
                      {t('feed.createPost')}
                    </button>
                  }
                />
              }
              initialLoadingState={<FeedLoadingState />}
              loadingFooter={
                <div className="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-semibold text-muted shadow-sm dark:border-[#495a84] dark:bg-[#1b263b] dark:text-[#b7c7e6]">
                  {t('feed.loadingMore')}
                </div>
              }
              loadMoreLabel={t('feed.loadMore')}
            />
          </div>

          <aside className="hidden mt-[50px] xl:fixed xl:right-6 xl:top-1/2 xl:-translate-y-1/2 xl:z-20 xl:flex xl:w-[400px] xl:flex-col xl:gap-4 xl:pr-1">
            <CooKinkPremiumCard />
            <CookinkMobileCard />
          </aside>
        </div>
      )}

      <SaveToCollectionModal
        open={isCollectionModalOpen && Boolean(collectionModalRecipeId)}
        onClose={() => setIsCollectionModalOpen(false)}
        targetType="recipe"
        targetId={collectionModalRecipeId}
        onSavedChange={handleCollectionSavedChange}
      />

      <SaveToCollectionModal
        open={isPostCollectionModalOpen && Boolean(collectionModalPostId)}
        onClose={() => setIsPostCollectionModalOpen(false)}
        targetType="post"
        targetId={collectionModalPostId}
        onSavedChange={handlePostCollectionSavedChange}
      />

      <CreatePostModal
        open={isCreatePostOpen}
        onClose={handleClosePostModal}
        currentUser={user}
        initialIntent={createPostIntent}
        initialPost={editingPost}
        onSubmit={editingPost ? handleSubmitEditPost : handleSubmitCreatePost}
      />
    </div>
  );
}
