import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Folder,
  CalendarDays,
  Bookmark,
  ChefHat,
  ChevronDown,
  Check,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Loader2,
  Pencil,
  Plus,
  Search,
  Crown,
  SquarePen,
  UserMinus,
  UserPlus,
  Users,
  Trash2,
  X,
} from 'lucide-react';
import PostSkeleton from '../../components/ui/skeletons/PostSkeleton';
import RecipeSkeleton from '../../components/ui/skeletons/RecipeSkeleton';
import CreatePostModal, {
  type CreatePostIntent,
  type EditPostInitialData,
} from '../../components/post/CreatePostModal';
import PostCard from '../../components/post/PostCard';
import type { Post as PostCardModel } from '../../components/post/types';
import RecipeGrid from '../../components/recipe/RecipeGrid';
import type { RecipeCardProps } from '../../components/recipe/RecipeCard';
import EmptyContentCard from '../../components/common/EmptyContentCard';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ShareModal from '../../components/share/ShareModal';
import {
  CollectionAppearancePicker,
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import UserConnectionsModal, {
  type ConnectionTab,
} from '../../components/user/UserConnectionsModal';
import UserAvatar from '../../components/ui/UserAvatar';
import {
  getCollectionColorClasses,
  getCollectionColorOption,
  getCollectionIcon,
} from '../../constants/collectionAppearance';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import i18n from '../../i18n';
import { EMPTY_RELATIONSHIP, followApi, type RelationshipStatus } from '../../services/follows';
import { conversationsApi } from '../../services/conversations';
import {
  listPosts,
  normalizePostVisibility,
  togglePostLike,
  updatePost,
  createPost,
  deletePost,
  type CreatePostPayload,
  type PostItem,
} from '../../services/posts';
import {
  listRecipes,
  type RecipeIngredientItem,
  type RecipeListItem,
} from '../../services/recipes';
import {
  deleteCollection,
  listCollections,
  listUserPublicCollections,
  updateCollection,
  type CollectionItem,
} from '../../services/collections';
import { listSaves, type SaveItem } from '../../services/saves';
import {
  EMPTY_USER_STATS,
  toDisplayUsername,
  type UserProfile,
  type UserStats,
} from '../../services/userService';
import { usersApi } from '../../services/users';
import { normalizePostRecipeLayout } from '../../types/postRecipeLayout';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import { formatCompactNumber } from '../../utils/formatCompactNumber';
import { getRecipeDetailPath, getRecipeObjectId } from '../../utils/recipeIdentity';
import { normalizeProfileUsername } from '../../utils/profilePath';
import type { SharePayload } from '../../utils/share';

type ProfileStat = {
  label: string;
  value: number;
  clickable?: boolean;
  onClick?: () => void;
};

type IntroItem = {
  icon: LucideIcon;
  value: string;
};

type CreatePostActionKey = 'attachRecipe';

type CreatePostAction = {
  key: CreatePostActionKey;
  label: string;
  icon: LucideIcon;
};

type ProfileTabKey = 'posts' | 'recipes' | 'saved';
type PostSortKey = 'newest' | 'oldest' | 'featured';
type RecipeStatusFilter = 'all' | 'published' | 'draft';
type CollectionTypeFilter = 'all' | 'post' | 'recipe';

type ProfileTab = {
  key: ProfileTabKey;
  label: string;
  icon: LucideIcon;
};

type ProfileUserView = {
  _id: string;
  name: string;
  username: string;
  avatarUrl: string;
  bio: string;
  email: string;
  location: string;
  createdAt: string | null;
  stats: UserStats;
  premium?: { isActive: boolean; plan?: string };
};

type CreatePostBoxProps = {
  avatarUrl: string;
  avatarName?: string;
  isPremium?: boolean;
  onCreatePost: (intent?: CreatePostIntent) => void;
};

type RecipeFilterToolbarProps = {
  statusFilter: RecipeStatusFilter;
  searchTerm: string;
  onStatusFilterChange: (filter: RecipeStatusFilter) => void;
  onSearchTermChange: (term: string) => void;
};

type CollectionFilterChipsProps = {
  value: CollectionTypeFilter;
  onChange: (filter: CollectionTypeFilter) => void;
};

type CollectionEditPayload = {
  name: string;
  description: string;
  iconKey: string;
  colorKey: string;
  isPublic: boolean;
};

type ProfileTabsProps = {
  activeTab: ProfileTabKey;
  onChange: (tab: ProfileTabKey) => void;
  postSort: PostSortKey;
  onPostSortChange: (sort: PostSortKey) => void;
  showCollectionsTab: boolean;
};

const cardClass =
  'rounded-xl border border-slate-200/70 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_18px_42px_rgba(2,8,23,0.34)]';

const getDefaultProfileUser = (): ProfileUserView => ({
  _id: '',
  name: i18n.t('feed.userFallbackName'),
  username: '',
  avatarUrl: '',
  bio: '',
  email: '',
  location: '',
  createdAt: null,
  stats: { ...EMPTY_USER_STATS },
  premium: undefined,
});

const createPostActions: CreatePostAction[] = [
  { key: 'attachRecipe', label: i18n.t('feed.createActions.attachRecipe'), icon: ChefHat },
];

const profileTabs: ProfileTab[] = [
  { key: 'posts', label: i18n.t('profile.page.tabs.posts'), icon: BookOpen },
  { key: 'recipes', label: i18n.t('profile.page.tabs.recipes'), icon: ChefHat },
  { key: 'saved', label: i18n.t('profile.page.tabs.saved'), icon: Folder },
];

const postSortOptions: Array<{ key: PostSortKey; label: string }> = [
  { key: 'newest', label: i18n.t('profile.page.sort.newest') },
  { key: 'oldest', label: i18n.t('profile.page.sort.oldest') },
  { key: 'featured', label: i18n.t('profile.page.sort.featured') },
];

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toSafeCount = (value: unknown) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
};

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeDifficulty = (value: unknown) => {
  const text = toNonEmptyString(value).toLowerCase();
  if (text.includes('easy') || text.includes('dễ')) return 'Easy';
  if (text.includes('hard') || text.includes('khó')) return 'Hard';
  if (text.includes('medium') || text.includes('trung bình')) return 'Medium';
  return 'Medium';
};

const getPostTimestamp = (post: PostItem) => {
  const rawDate = toNonEmptyString(post.createdAt) || toNonEmptyString(post.updatedAt);
  const timestamp = rawDate ? new Date(rawDate).getTime() : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
};

const getPostFeaturedScore = (post: PostItem) => {
  return toFiniteNumber(post.likeCount);
};

const sortPosts = (items: PostItem[], sort: PostSortKey) => {
  return [...items].sort((left, right) => {
    if (sort === 'oldest') {
      return getPostTimestamp(left) - getPostTimestamp(right);
    }

    if (sort === 'featured') {
      const scoreDiff = getPostFeaturedScore(right) - getPostFeaturedScore(left);
      if (scoreDiff !== 0) return scoreDiff;
    }

    return getPostTimestamp(right) - getPostTimestamp(left);
  });
};

const getRecipeCategorySearchText = (categories: RecipeListItem['categories']) => {
  if (!Array.isArray(categories)) return [];

  return categories
    .map((category) => {
      if (typeof category === 'string') return category;
      if (!category || typeof category !== 'object') return '';
      return [
        toNonEmptyString(category.name),
        toNonEmptyString(category.slug),
      ]
        .filter(Boolean)
        .join(' ');
    })
    .filter(Boolean);
};

const getRecipeSearchText = (recipe: RecipeListItem) => {
  const ingredientText = Array.isArray(recipe.ingredientItems)
    ? recipe.ingredientItems
        .filter((item) => item?.type !== 'section')
        .flatMap((item) => [item?.ingredientName, item?.rawText])
    : [];

  const searchableValues = [
    recipe.title,
    recipe.shortId,
    ...(Array.isArray(recipe.tags) ? recipe.tags : []),
    ...ingredientText,
    ...getRecipeCategorySearchText(recipe.categories),
  ];

  return searchableValues.map((item) => toNonEmptyString(item).toLowerCase()).filter(Boolean).join(' ');
};

const recipeMatchesStatusFilter = (recipe: RecipeListItem, filter: RecipeStatusFilter) => {
  if (filter === 'published') return recipe.isPublic !== false;
  if (filter === 'draft') return recipe.isPublic === false;
  return true;
};

const filterRecipes = (
  items: RecipeListItem[],
  statusFilter: RecipeStatusFilter,
  searchTerm: string,
) => {
  const query = toNonEmptyString(searchTerm).toLowerCase();

  return items.filter((recipe) => {
    if (!recipeMatchesStatusFilter(recipe, statusFilter)) return false;
    if (!query) return true;
    return getRecipeSearchText(recipe).includes(query);
  });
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

  return [i18n.t('profile.page.defaultIngredient')];
};

const extractCategory = (tags: string[] | undefined) => {
  if (!Array.isArray(tags)) return '';
  const category = tags
    .map((item) => toNonEmptyString(item))
    .find((item) => item && !/\d+\s*kcal/i.test(item));
  return category || '';
};

const extractHashtags = (value: unknown) => {
  const text = toNonEmptyString(value);
  if (!text) return [];
  const matches = text.match(/#[^\s#]+/g) || [];
  return Array.from(
    new Set(matches.map((item) => item.trim().replace(/[.,!?;:]+$/, '')).filter(Boolean)),
  );
};

const toJoinLabel = (value: string | null) => {
  if (!value) return i18n.t('profile.page.notUpdated');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return i18n.t('profile.page.notUpdated');

  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  return i18n.t('profile.page.joinedMonth', { month: mm, year: yyyy });
};

const resolveLocation = (user: UserProfile | null) => {
  const locationValue = (user as (UserProfile & { location?: unknown }) | null)?.location;
  if (typeof locationValue === 'string') return toNonEmptyString(locationValue);
  if (locationValue && typeof locationValue === 'object') {
    const label = toNonEmptyString((locationValue as { label?: unknown }).label);
    if (label) return label;
  }
  return '';
};

const resolveStats = (user: UserProfile | null): UserStats => {
  if (!user) return { ...EMPTY_USER_STATS };

  const source = user as UserProfile & {
    postsCount?: unknown;
    recipesCount?: unknown;
    followersCount?: unknown;
    followingCount?: unknown;
    friendsCount?: unknown;
  };

  return {
    postsCount: toSafeCount(user.stats?.postsCount ?? source.postsCount),
    recipesCount: toSafeCount(user.stats?.recipesCount ?? source.recipesCount),
    followersCount: toSafeCount(user.stats?.followersCount ?? source.followersCount),
    followingCount: toSafeCount(user.stats?.followingCount ?? source.followingCount),
    friendsCount: toSafeCount(user.stats?.friendsCount ?? source.friendsCount),
  };
};

const toProfileUserView = (user: UserProfile | null): ProfileUserView => {
  if (!user) return getDefaultProfileUser();

  const uid = toNonEmptyString(user._id) || toNonEmptyString(user.id) || toNonEmptyString(user.uid);
  const displayName =
    toNonEmptyString(user.displayName) ||
    toNonEmptyString(user.name) ||
    getDefaultProfileUser().name;
  const avatarUrl = toNonEmptyString(user.avatarUrl) || toNonEmptyString(user.avatar);
  const username = toNonEmptyString(user.username).replace(/^@+/, '');

  return {
    _id: uid,
    name: displayName,
    username,
    avatarUrl,
    bio: toNonEmptyString(user.bio),
    email: toNonEmptyString(user.email),
    location: resolveLocation(user),
    createdAt: user.createdAt || null,
    stats: resolveStats(user),
    premium: user.premium as any,
  };
};

const mapRecipeToCard = (recipe: RecipeListItem): RecipeCardProps | null => {
  const id = getRecipeObjectId(recipe);
  if (!id) return null;

  const title = toNonEmptyString(recipe.title) || i18n.t('post.create.untitledRecipe');
  const description =
    toNonEmptyString(recipe.description) || i18n.t('profile.page.sharedByCommunity');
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
    i18n.t('profile.page.community');
  const authorId =
    toNonEmptyString(recipeAuthor?._id) ||
    toNonEmptyString(recipeAuthor?.id) ||
    toNonEmptyString(recipeAuthor?.uid);
  const authorAvatarUrl =
    toNonEmptyString(recipeAuthor?.avatarUrl) ||
    toNonEmptyString(recipeAuthor?.avatar) ||
    toNonEmptyString(recipe.authorAvatarUrl) ||
    toNonEmptyString(recipe.authorAvatar);
  const createdAt =
    toNonEmptyString(recipe.publishedAt) || toNonEmptyString(recipe.createdAt) || '';

  return {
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
    ingredients,
    cookTime: cookTimeText || undefined,
    servings: displayServings || undefined,
    isPublic: recipe.isPublic !== false,
    authorName,
    authorId,
    authorAvatarUrl,
    createdAt,
  };
};

const getPostAuthor = (authorField: unknown) => {
  if (!authorField || typeof authorField !== 'object') {
    return {
      id: '',
      name: i18n.t('feed.userFallbackName'),
      handle: toDisplayUsername('', ''),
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
    premium?: { isActive: boolean; plan?: string };
  };
  const uid = toNonEmptyString(author.uid || author._id || author.id);
  const name =
    toNonEmptyString(author.displayName || author.name) || i18n.t('feed.userFallbackName');

  return {
    id: uid,
    name,
    handle: toDisplayUsername(author.username, uid),
    avatarUrl: toNonEmptyString(author.avatarUrl),
    premium: author.premium,
  };
};

const getPostAttachments = (value: unknown) => {
  if (!Array.isArray(value))
    return [] as Array<{
      id: string;
      title: string;
      description: string;
      imageUrl: string;
      cookTimeMin: number;
      servings: number;
      difficulty: string;
      ingredients: string[];
      authorName: string;
      authorAvatar: string;
      authorHandle: string;
    }>;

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
          i18n.t('post.create.untitledRecipe'),
        description: toNonEmptyString(source.description),
        imageUrl:
          toNonEmptyString(source.coverImageUrl) ||
          (Array.isArray(source.images) ? toNonEmptyString(source.images[0]) : ''),
        cookTimeMin: toFiniteNumber(
          source.cookTimeMin ?? source.cookTime ?? source.cookingTime,
          NaN,
        ),
        servings: toFiniteNumber(source.servings, NaN),
        ingredients,
        authorName: recipeAuthor.name,
        authorAvatar: recipeAuthor.avatarUrl,
        authorHandle: recipeAuthor.handle,
      };
    })
    .filter(
      (
        item,
      ): item is {
        id: string;
        title: string;
        description: string;
        imageUrl: string;
        cookTimeMin: number;
        servings: number;
        difficulty: string;
        ingredients: string[];
        authorName: string;
        authorAvatar: string;
        authorHandle: string;
      } => Boolean(item),
    );
};

function ProfileHeaderInfoItem({ item }: { item: IntroItem }) {
  const Icon = item.icon;
  return (
    <li className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-full border border-slate-200/70 bg-slate-50/80 px-3 py-2 text-slate-600 dark:border-[#33415f] dark:bg-[#172237]/85 dark:text-[#dce6ff]">
      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#5146E8] shadow-sm dark:bg-[#101827] dark:text-[#b8c9ff]">
        <Icon size={14} />
      </span>
      <span className="min-w-0 truncate text-[14px] font-semibold">
        {item.value}
      </span>
    </li>
  );
}

function CreatePostBox({ avatarUrl, avatarName, isPremium, onCreatePost }: CreatePostBoxProps) {
  const { t } = useTranslation();
  const actionHandlers: Record<CreatePostActionKey, () => void> = {
    attachRecipe: () => onCreatePost('attachRecipe'),
  };

  return (
    <section className="mx-auto w-full max-w-[1000px] rounded-[15px] border border-[#E5E7EB] bg-white px-4 py-4 shadow-sm dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_16px_36px_rgba(2,8,23,0.28)] sm:px-5 sm:py-4">
      <div className="flex items-center gap-3">
        <UserAvatar src={avatarUrl} name={avatarName} size="lg" isPremium={isPremium} />

        <button
          type="button"
          onClick={() => onCreatePost()}
          className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-[#E2E8F0] bg-white px-3 text-left text-[13px] font-semibold text-[#94A3B8] transition hover:border-[#d9e1ec] hover:bg-[#F8FAFC] hover:text-[#64748B] dark:border-[#33415f] dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:border-[#52628a] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff] sm:min-h-[52px] sm:px-4 sm:text-[15px]"
        >
          <span className="block truncate">{t('profile.page.createPostPlaceholder')}</span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {createPostActions.map((action) => {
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

function RecipeFilterToolbar({
  statusFilter,
  searchTerm,
  onStatusFilterChange,
  onSearchTermChange,
}: RecipeFilterToolbarProps) {
  const { t } = useTranslation();
  const filterOptions: Array<{ key: RecipeStatusFilter; label: string }> = [
    {
      key: 'all',
      label: t('profile.page.recipeFilters.all', 'Tất cả các công thức'),
    },
    {
      key: 'published',
      label: t('profile.page.recipeFilters.published', 'Đã lên sóng'),
    },
    {
      key: 'draft',
      label: t('profile.page.recipeFilters.draft', 'Chưa lên sóng'),
    },
  ];

  return (
    <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 gap-2 overflow-x-auto pb-1 lg:pb-0">
        {filterOptions.map((item) => {
          const active = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onStatusFilterChange(item.key)}
              className={`shrink-0 rounded-full border px-4 py-2 text-[14px] font-extrabold transition ${
                active
                  ? 'border-transparent bg-[#5146E8] text-white shadow-[0_10px_22px_rgba(81,70,232,0.24)]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#b8adff] hover:bg-[#f8f7ff] hover:text-[#5146E8] dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:border-[#7c73ff] dark:hover:bg-[#202a4c]'
              }`}
              aria-pressed={active}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <label className="flex h-12 min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-4 text-slate-500 transition focus-within:border-[#8d7cff] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#8d7cff]/15 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#aebbd6] dark:focus-within:border-[#8da0da] dark:focus-within:bg-[#101827] lg:w-[380px]">
        <Search size={18} className="shrink-0" />
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => onSearchTermChange(event.target.value)}
          placeholder={t('profile.page.recipeSearchPlaceholder', 'Tìm kiếm công thức...')}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-slate-700 outline-none placeholder:text-slate-400 dark:text-[#eef4ff] dark:placeholder:text-[#7f90b4]"
        />
        {searchTerm ? (
          <button
            type="button"
            onClick={() => onSearchTermChange('')}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-[#24385c] dark:hover:text-[#eef4ff]"
            aria-label={t('search.clearSearch', 'Xóa tìm kiếm')}
          >
            <X size={15} />
          </button>
        ) : null}
      </label>
    </section>
  );
}

function CollectionFilterChips({ value, onChange }: CollectionFilterChipsProps) {
  const { t } = useTranslation();
  const options: Array<{ key: CollectionTypeFilter; label: string }> = [
    {
      key: 'all',
      label: t('profile.page.collectionFilters.all', 'Tất cả bộ sưu tập'),
    },
    {
      key: 'post',
      label: t('profile.page.collectionFilters.posts', 'Bộ sưu tập bài viết'),
    },
    {
      key: 'recipe',
      label: t('profile.page.collectionFilters.recipes', 'Bộ sưu tập công thức'),
    },
  ];

  return (
    <div className="flex min-w-0 gap-2 overflow-x-auto pb-1">
      {options.map((item) => {
        const active = value === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-[14px] font-extrabold transition ${
              active
                ? 'border-transparent bg-[#5146E8] text-white shadow-[0_10px_22px_rgba(81,70,232,0.24)]'
                : 'border-slate-200 bg-white text-slate-600 hover:border-[#b8adff] hover:bg-[#f8f7ff] hover:text-[#5146E8] dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:border-[#7c73ff] dark:hover:bg-[#202a4c]'
            }`}
            aria-pressed={active}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function EditCollectionDialog({
  collection,
  isSaving,
  onClose,
  onSave,
}: {
  collection: CollectionItem | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: CollectionEditPayload) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconKey, setIconKey] = useState('folder');
  const [colorKey, setColorKey] = useState('violet');
  const [isPublic, setIsPublic] = useState(false);

  useEffect(() => {
    if (!collection) return;
    setName(collection.name || '');
    setDescription(collection.description || '');
    setIconKey(getCollectionIcon(collection.iconKey).key);
    setColorKey(getCollectionColorOption(collection.colorKey).key);
    setIsPublic(Boolean(collection.isPublic));
  }, [collection]);

  if (!collection) return null;

  const namePlaceholder =
    collection.type === 'recipe'
      ? t('collections.modal.recipeNamePlaceholder', 'Ví dụ: Món cuối tuần')
      : t('collections.modal.postNamePlaceholder', 'Ví dụ: Bài viết muốn xem lại');
  const descriptionPlaceholder =
    collection.type === 'recipe'
      ? t(
          'collections.modal.recipeDescriptionPlaceholder',
          'Ví dụ: Các món nấu cuối tuần hoặc công thức đang muốn thử.',
        )
      : t(
          'collections.modal.postDescriptionPlaceholder',
          'Ví dụ: Những bài viết muốn tham khảo lại khi cần cảm hứng.',
        );

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) return;

    onSave({
      name: trimmedName,
      description: description.trim(),
      iconKey,
      colorKey,
      isPublic,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[121] flex items-center justify-center bg-slate-950/28 px-4 backdrop-blur-[2px] dark:bg-slate-950/60"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-edit-collection-title"
        className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-xl bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] dark:bg-slate-800 dark:shadow-[0_24px_80px_rgba(0,0,0,0.6)] sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="profile-edit-collection-title"
              className="text-[20px] font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white"
            >
              {t('collections.modal.editDialogTitle', 'Chỉnh sửa bộ sưu tập')}
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t(
                'collections.modal.editDialogDescription',
                'Cập nhật tên, mô tả, icon và màu của bộ sưu tập.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label={t('common.close', 'Đóng')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid gap-4">
          <div className="grid gap-2">
            <span className="text-[15px] font-bold text-slate-900 dark:text-white">
              {t('collections.modal.createLabel', 'Tên bộ sưu tập')}
            </span>
            <div className="relative">
              <CollectionAppearancePicker
                iconKey={iconKey}
                colorKey={colorKey}
                onIconChange={setIconKey}
                onColorChange={setColorKey}
                disabled={isSaving}
              />
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleSubmit();
                  }
                }}
                maxLength={60}
                disabled={isSaving}
                placeholder={namePlaceholder}
                className="peer w-full rounded-xl border border-line bg-surface py-3.5 pl-[82px] pr-4 text-[14px] font-semibold text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all focus:rounded-none focus:border-transparent focus:bg-transparent focus:shadow-none dark:shadow-none"
              />
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t(
                'collections.modal.appearanceHint',
                'Bấm vào biểu tượng để chọn icon và màu.',
              )}
            </p>
          </div>

          <label className="grid gap-2">
            <span className="text-[15px] font-bold text-slate-900 dark:text-white">
              {t('collections.modal.descriptionLabel', 'Mô tả')}
            </span>
            <div className="relative">
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={200}
                rows={2}
                disabled={isSaving}
                placeholder={descriptionPlaceholder}
                className="peer min-h-[72px] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-[14px] leading-[1.6] text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all focus:rounded-none focus:border-transparent focus:bg-transparent focus:shadow-none dark:shadow-none"
              />
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
            </div>
          </label>

          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            onClick={() => setIsPublic((previous) => !previous)}
            disabled={isSaving}
            className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-slate-700/50 dark:hover:border-white/20 dark:hover:bg-slate-700/80"
          >
            <span className="min-w-0">
              <span className="block text-[15px] font-bold text-slate-900 dark:text-white">
                {t('collections.modal.publicLabel', 'Công khai')}
              </span>
              <span className="mt-1 block text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                {t('collections.modal.publicHint', 'Người khác có thể xem bộ sưu tập này.')}
              </span>
            </span>
            <span
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                isPublic
                  ? 'border-[#4f46e5] bg-[#4f46e5] dark:border-[#6366f1] dark:bg-[#6366f1]'
                  : 'border-[#4f46e5]/20 bg-[#4f46e5]/10 dark:border-[#6366f1]/30 dark:bg-[#6366f1]/10'
              }`}
              aria-hidden="true"
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  isPublic ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
          >
            {t('common.cancel', 'Hủy')}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            disabled={isSaving || !name.trim()}
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            {t('collections.modal.updateButton', 'Cập nhật')}
          </Button>
        </div>
      </section>
    </div>
  );
}

function ProfileCollectionCard({
  collection,
  canManage,
  onEdit,
  onDelete,
}: {
  collection: CollectionItem;
  canManage: boolean;
  onEdit: (collection: CollectionItem) => void;
  onDelete: (collection: CollectionItem) => void;
}) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const iconOption = getCollectionIcon(collection.iconKey);
  const colorClasses = getCollectionColorClasses(collection.colorKey);
  const CollectionIcon = iconOption.icon;
  const displayName = collection.nameKey
    ? t(collection.nameKey, { defaultValue: collection.name })
    : collection.name;
  const typeLabel =
    collection.type === 'recipe'
      ? t('profile.page.collectionRecipeType', 'Công thức')
      : t('profile.page.collectionPostType', 'Bài viết');
  const canShowMenu = canManage && !collection.isSystem && !collection.isDefault;

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <article
      className={`group relative flex min-h-[168px] h-full flex-col rounded-xl border shadow-[0_10px_26px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(15,23,42,0.10)] ${colorClasses.card}`}
    >
      <Link
        to={`/collections/${encodeURIComponent(collection._id)}`}
        className="flex h-full flex-1 flex-col rounded-xl p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5146E8] focus-visible:ring-offset-2"
      >
        <div className="flex items-start justify-between gap-3">
          <span
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${colorClasses.iconBox}`}
          >
            <CollectionIcon size={23} />
          </span>
          <span
            className={`rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-bold shadow-sm dark:bg-[#101827]/75 ${colorClasses.text}`}
          >
            {typeLabel}
          </span>
        </div>

        <h3 className="mt-4 line-clamp-1 text-[17px] font-extrabold text-slate-950 dark:text-[#f4f7ff]">
          {displayName}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[40px] text-[13px] font-medium leading-5 text-slate-500 dark:text-[#aebbd6]">
          {collection.description ||
            t('profile.page.publicCollectionDescription', 'Bộ sưu tập trên CooKink.')}
        </p>
        <p className={`mt-auto pt-3 text-[13px] font-bold text-slate-500 dark:text-[#b7c7e6] ${canShowMenu ? 'pr-10' : ''}`}>
          {t('collections.modal.itemsSummary', {
            count: collection.itemCount || 0,
            defaultValue: `${collection.itemCount || 0} mục`,
          })}
        </p>
      </Link>

      {canShowMenu ? (
        <div ref={menuRef} className="absolute bottom-3 right-3 z-10">
          <button
            type="button"
            onClick={() => setMenuOpen((previous) => !previous)}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/70 bg-white/90 text-slate-500 shadow-sm transition hover:text-slate-900 dark:border-[#495a84] dark:bg-[#101827]/90 dark:text-[#b7c7e6] dark:hover:text-white"
            aria-label={t('profile.page.collectionActions', 'Tùy chọn bộ sưu tập')}
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={18} />
          </button>

          {menuOpen ? (
            <div className="absolute bottom-11 right-0 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_16px_38px_rgba(15,23,42,0.18)] dark:border-[#33415f] dark:bg-[#101827]">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(collection);
                }}
                className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-[14px] font-bold text-slate-700 transition hover:bg-slate-50 dark:text-[#dce6ff] dark:hover:bg-[#172237]"
              >
                <Pencil size={15} />
                {t('common.edit', 'Chỉnh sửa')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(collection);
                }}
                className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-[14px] font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
              >
                <Trash2 size={15} />
                {t('common.delete', 'Xóa')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function ProfileTabs({
  activeTab,
  onChange,
  postSort,
  onPostSortChange,
  showCollectionsTab,
}: ProfileTabsProps) {
  const { t } = useTranslation();
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);
  const visibleTabs = useMemo(
    () => (showCollectionsTab ? profileTabs : profileTabs.filter((tab) => tab.key !== 'saved')),
    [showCollectionsTab],
  );
  const selectedSort =
    postSortOptions.find((option) => option.key === postSort) || postSortOptions[0];

  useEffect(() => {
    if (!sortOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (sortRef.current && !sortRef.current.contains(target)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [sortOpen]);

  useEffect(() => {
    if (activeTab !== 'posts') {
      setSortOpen(false);
    }
  }, [activeTab]);

  return (
    <section className={`${cardClass} px-4 sm:px-5`}>
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-1 sm:gap-2">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onChange(tab.key)}
                className={`relative inline-flex h-14 items-center gap-2 rounded-xl px-3 text-[15px] font-semibold transition ${
                  isActive
                    ? 'text-[#5146E8] dark:text-[#b8c9ff]'
                    : 'text-slate-500 hover:text-slate-800 dark:text-[#aebbd6] dark:hover:text-[#eef4ff]'
                }`}
              >
                <Icon size={16} />
                {tab.label}
                {isActive ? (
                  <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#5146E8] dark:bg-[#b8c9ff]" />
                ) : null}
              </button>
            );
          })}
        </div>

        {activeTab === 'posts' ? (
          <div ref={sortRef} className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((prev) => !prev)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[15px] font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:border-[#6676a4] dark:hover:text-[#eef4ff]"
              aria-haspopup="menu"
              aria-expanded={sortOpen}
            >
              {selectedSort.label || t('profile.page.sort.newest')}
              <ChevronDown
                size={16}
                className={sortOpen ? 'rotate-180 transition' : 'transition'}
              />
            </button>
            {sortOpen ? (
              <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-[0_14px_34px_rgba(15,23,42,0.12)] dark:border-[#33415f] dark:bg-[#101827] dark:shadow-[0_18px_42px_rgba(2,8,23,0.42)]">
                {postSortOptions.map((option) => {
                  const isSelected = option.key === postSort;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onPostSortChange(option.key);
                        setSortOpen(false);
                      }}
                      className={`flex h-10 w-full items-center rounded-lg px-3 text-left text-[14px] font-semibold transition ${
                        isSelected
                          ? 'bg-indigo-50 text-[#5146E8] dark:bg-[#1b2a46] dark:text-[#b8c9ff]'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-[#dce6ff] dark:hover:bg-[#172237] dark:hover:text-[#eef4ff]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function EmptyStateCard({
  icon,
  title,
  subtitle,
  actions,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <EmptyContentCard
      icon={icon}
      title={title}
      description={subtitle}
      actions={actions}
      className={className}
    />
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { identifier } = useParams<{ identifier?: string }>();
  const { user: currentUser, token } = useAuth();
  const { error: showError, info, success, warning } = useToast();

  const currentUserId = currentUser?._id || currentUser?.id || currentUser?.uid || '';
  const rawProfileIdentifier = toNonEmptyString(identifier);
  const profileIdentifier = normalizeProfileUsername(rawProfileIdentifier);
  const shouldNormalizeProfileUrl =
    Boolean(rawProfileIdentifier) && rawProfileIdentifier !== profileIdentifier;

  const [profileUser, setProfileUser] = useState<ProfileUserView | null>(null);
  const [relationship, setRelationship] = useState<RelationshipStatus>({ ...EMPTY_RELATIONSHIP });
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [profileNotFound, setProfileNotFound] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isMessageLoading, setIsMessageLoading] = useState(false);
  const [isContentLoading, setIsContentLoading] = useState(false);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [recipes, setRecipes] = useState<RecipeListItem[]>([]);
  const [savedPosts, setSavedPosts] = useState<SaveItem[]>([]);
  const [profileCollections, setProfileCollections] = useState<CollectionItem[]>([]);

  const [activeTab, setActiveTab] = useState<ProfileTabKey>('posts');
  const [postSort, setPostSort] = useState<PostSortKey>('newest');
  const [recipeStatusFilter, setRecipeStatusFilter] = useState<RecipeStatusFilter>('all');
  const [recipeSearchTerm, setRecipeSearchTerm] = useState('');
  const [collectionTypeFilter, setCollectionTypeFilter] =
    useState<CollectionTypeFilter>('all');
  const [likingPostIds, setLikingPostIds] = useState<string[]>([]);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [createPostIntent, setCreatePostIntent] = useState<CreatePostIntent>('default');
  const [editingPost, setEditingPost] = useState<EditPostInitialData | null>(null);
  const [connectionsOpen, setConnectionsOpen] = useState(false);
  const [connectionsInitialTab, setConnectionsInitialTab] = useState<ConnectionTab>('followers');
  const [isFollowDropdownOpen, setIsFollowDropdownOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<CollectionItem | null>(null);
  const [deletingCollection, setDeletingCollection] = useState<CollectionItem | null>(null);
  const [isUpdatingCollection, setIsUpdatingCollection] = useState(false);
  const [isDeletingCollection, setIsDeletingCollection] = useState(false);
  const [refreshContentKey, setRefreshContentKey] = useState(0);

  useEffect(() => {
    const handleClickOutside = () => setIsFollowDropdownOpen(false);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!profileIdentifier || shouldNormalizeProfileUrl) {
      setProfileUser(null);
      setRelationship({ ...EMPTY_RELATIONSHIP });
      setIsProfileLoading(false);
      setProfileNotFound(false);
      return;
    }

    let cancelled = false;
    setIsProfileLoading(true);
    setProfileNotFound(false);

    const loadProfile = async () => {
      try {
        const response = await usersApi.getUserProfileByIdentifier(
          profileIdentifier,
          token || undefined,
        );
        if (cancelled) return;
        setProfileUser(toProfileUserView(response.user));
        setRelationship(response.relationship || { ...EMPTY_RELATIONSHIP });
      } catch (error: any) {
        if (cancelled) return;
        setProfileUser(null);
        setRelationship({ ...EMPTY_RELATIONSHIP });

        if (Number(error?.response?.status || 0) === 404) {
          setProfileNotFound(true);
          return;
        }

        showError({
          title: t('profile.page.loadProfileErrorTitle'),
          message:
            error?.response?.data?.message || error?.message || t('profile.page.tryAgainLater'),
        });
      } finally {
        if (!cancelled) setIsProfileLoading(false);
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [profileIdentifier, shouldNormalizeProfileUrl, showError, t, token]);

  const displayedProfileUser = profileUser || getDefaultProfileUser();
  const isOwnProfile = Boolean(currentUserId) && currentUserId === displayedProfileUser._id;
  const hasActivePremium = Boolean(displayedProfileUser.premium?.isActive);
  const effectiveRelationship: RelationshipStatus = isOwnProfile
    ? { ...EMPTY_RELATIONSHIP, isOwnProfile: true }
    : { ...EMPTY_RELATIONSHIP, ...relationship, isOwnProfile: false };

  useEffect(() => {
    setRecipeStatusFilter('all');
    setRecipeSearchTerm('');
    setCollectionTypeFilter('all');
  }, [displayedProfileUser._id]);

  useEffect(() => {
    let cancelled = false;

    const loadProfileContent = async () => {
      if (!displayedProfileUser?._id) {
        setPosts([]);
        setRecipes([]);
        setSavedPosts([]);
        setProfileCollections([]);
        return;
      }

      setIsContentLoading(true);
      try {
        const postPromise = isOwnProfile
          ? listPosts({ owner: 'me' }, token || undefined)
          : listPosts({}, token || undefined);

        const recipePromise = isOwnProfile
          ? listRecipes({ owner: 'me' }, token || undefined)
          : listRecipes({ author: displayedProfileUser._id }, token || undefined);

        const savedPostsPromise =
          isOwnProfile && token
            ? listSaves({ targetType: 'post', page: 1, limit: 200 }, token)
            : Promise.resolve(null);

        const profileCollectionsPromise = isOwnProfile
          ? token
            ? listCollections({}, token).then((data) => ({ data }))
            : Promise.resolve(null)
          : listUserPublicCollections(
              displayedProfileUser._id,
              { page: 1, limit: 100 },
              token || undefined,
            );

        const [postResponse, recipeResponse, savedPostsResponse, profileCollectionsResponse] =
          await Promise.all([
            postPromise,
            recipePromise,
            savedPostsPromise,
            profileCollectionsPromise,
          ]);

        if (cancelled) return;

        const rawPosts = postResponse.data || [];
        const filteredPosts = isOwnProfile
          ? rawPosts
          : rawPosts.filter((item) => {
              const author = item.authorId;
              if (!author) return false;
              if (typeof author === 'string')
                return toNonEmptyString(author) === displayedProfileUser._id;
              if (typeof author !== 'object') return false;
              const authorId =
                toNonEmptyString((author as { _id?: unknown; id?: unknown; uid?: unknown })._id) ||
                toNonEmptyString((author as { _id?: unknown; id?: unknown; uid?: unknown }).id) ||
                toNonEmptyString((author as { _id?: unknown; id?: unknown; uid?: unknown }).uid);
              return authorId === displayedProfileUser._id;
            });

        setPosts(filteredPosts);
        setRecipes(recipeResponse || []);

        setSavedPosts(savedPostsResponse?.data || []);
        setProfileCollections(profileCollectionsResponse?.data || []);
      } catch (error: any) {
        if (cancelled) return;
        setPosts([]);
        setRecipes([]);
        setSavedPosts([]);
        setProfileCollections([]);
        showError({
          title: t('profile.page.loadContentErrorTitle'),
          message:
            error?.response?.data?.message || error?.message || t('profile.page.tryAgainLater'),
        });
      } finally {
        if (!cancelled) setIsContentLoading(false);
      }
    };

    void loadProfileContent();

    return () => {
      cancelled = true;
    };
  }, [displayedProfileUser?._id, isOwnProfile, showError, t, token, refreshContentKey]);

  const profileStats: ProfileStat[] = [
    {
      label: t('profile.page.tabs.posts'),
      value: displayedProfileUser.stats.postsCount,
    },
    { label: t('profile.page.tabs.recipes'), value: displayedProfileUser.stats.recipesCount },
    {
      label: t('profile.page.stats.followers'),
      value: displayedProfileUser.stats.followersCount,
      clickable: true,
      onClick: () => openConnectionsModal('followers'),
    },
    {
      label: t('profile.page.stats.following'),
      value: displayedProfileUser.stats.followingCount,
      clickable: true,
      onClick: () => openConnectionsModal('following'),
    },
  ];

  const introItems: IntroItem[] = [
    ...(displayedProfileUser.email
      ? [{ icon: Mail, value: displayedProfileUser.email }]
      : []),
    { icon: CalendarDays, value: toJoinLabel(displayedProfileUser.createdAt) },
  ];

  const filteredRecipes = useMemo(
    () => filterRecipes(recipes, recipeStatusFilter, recipeSearchTerm),
    [recipeSearchTerm, recipeStatusFilter, recipes],
  );

  const mappedRecipeCards = useMemo(
    () =>
      filteredRecipes
        .map((item) => mapRecipeToCard(item))
        .filter((item): item is RecipeCardProps => Boolean(item)),
    [filteredRecipes],
  );

  const hasRecipeFilters =
    recipeStatusFilter !== 'all' || toNonEmptyString(recipeSearchTerm).length > 0;

  const savedPostIds = useMemo(
    () =>
      savedPosts
        .map((save) => {
          const target = save.target;
          if (target && typeof target === 'object') {
            return (
              toNonEmptyString((target as PostItem)._id) ||
              toNonEmptyString((target as PostItem).id)
            );
          }
          return toNonEmptyString(save.targetId);
        })
        .filter(Boolean),
    [savedPosts],
  );

  const patchPostState = (postId: string, patch: Partial<PostItem>) => {
    setPosts((prev) =>
      prev.map((item) => {
        const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
        return itemId === postId ? { ...item, ...patch } : item;
      }),
    );
    setSavedPosts((prev) =>
      prev.map((save) => {
        const target = save.target;
        if (!target || typeof target !== 'object') return save;
        const targetPost = target as PostItem;
        const targetId = toNonEmptyString(targetPost._id) || toNonEmptyString(targetPost.id);
        if (targetId !== postId) return save;
        return {
          ...save,
          target: {
            ...targetPost,
            ...patch,
          },
        };
      }),
    );
  };

  const getSavedPostTargetId = (save: SaveItem) => {
    const target = save.target;
    if (target && typeof target === 'object') {
      return (
        toNonEmptyString((target as PostItem)._id) || toNonEmptyString((target as PostItem).id)
      );
    }
    return toNonEmptyString(save.targetId);
  };

  const syncSavedPostEntry = (post: PostItem, saved: boolean) => {
    const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
    if (!postId) return;

    patchPostState(postId, { saved });
    setSavedPosts((prev) => {
      const hasSavedPost = prev.some((save) => getSavedPostTargetId(save) === postId);

      if (saved) {
        const nextTarget = { ...post, saved: true };
        if (hasSavedPost) {
          return prev.map((save) =>
            getSavedPostTargetId(save) === postId
              ? {
                  ...save,
                  target:
                    save.target && typeof save.target === 'object'
                      ? { ...(save.target as PostItem), saved: true }
                      : nextTarget,
                }
              : save,
          );
        }

        return [
          {
            _id: `local-post-save-${postId}`,
            targetType: 'post',
            targetId: postId,
            target: nextTarget,
          },
          ...prev,
        ];
      }

      return prev.filter((save) => getSavedPostTargetId(save) !== postId);
    });
  };

  const handleTogglePostLike = async (post: PostItem) => {
    const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
    if (!postId || likingPostIds.includes(postId)) return;

    if (!token) {
      warning({
        title: t('profile.page.needLoginTitle'),
        message: t('post.detail.needLoginLikePostMessage'),
      });
      return;
    }

    const previousLiked = Boolean(post.liked);
    const previousLikeCount = toFiniteNumber(post.likeCount);
    const optimisticLiked = !previousLiked;
    const optimisticLikeCount = Math.max(previousLikeCount + (optimisticLiked ? 1 : -1), 0);

    setLikingPostIds((prev) => [...prev, postId]);
    patchPostState(postId, {
      liked: optimisticLiked,
      likeCount: optimisticLikeCount,
    });

    try {
      const response = await togglePostLike(postId, token);
      patchPostState(postId, {
        liked: Boolean(response.liked),
        likeCount: toFiniteNumber(response.likeCount, optimisticLikeCount),
      });
    } catch (error: any) {
      patchPostState(postId, {
        liked: previousLiked,
        likeCount: previousLikeCount,
      });
      showError({
        title: t('post.detail.likePostFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setLikingPostIds((prev) => prev.filter((item) => item !== postId));
    }
  };

  const handlePostSavedChange = (
    post: PostItem,
    result: SaveToCollectionModalResult & { postId: string },
  ) => {
    syncSavedPostEntry(post, result.saved);
  };

  const handleSharePost = (post: PostItem, postModel: PostCardModel) => {
    const postId = postModel.id;
    const link =
      typeof window !== 'undefined'
        ? `${window.location.origin}${postModel.postHref || `/post/${postId}`}`
        : '';
    setSharePayload({
      type: 'post',
      id: postId,
      title: postModel.content?.slice(0, 80) || t('post.detail.defaultPostTitle'),
      description: postModel.content?.slice(0, 200),
      coverImage: postModel.authorAvatar,
      authorName: postModel.authorName,
      createdAt: postModel.createdAt,
      url: link,
    });
    setIsShareModalOpen(true);
  };

  const postCards = useMemo(() => {
    return sortPosts(posts, postSort)
      .map((post) => {
        const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
        if (!postId) return null;

        const author = getPostAuthor(post.authorId);
        const attachments = getPostAttachments(post.recipeIds);
        const createdAtRaw = toNonEmptyString(post.createdAt || post.updatedAt);
        const visibility = normalizePostVisibility(post.visibility, post.isPublic);

        const postModel: PostCardModel = {
          id: postId,
          authorId: author.id,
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
              Number.isFinite(item.servings) && item.servings > 0 ? item.servings : undefined,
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
            void handleTogglePostLike(post);
          },
          onSavedChange: (result) => {
            handlePostSavedChange(post, result);
          },
          onEdit: isOwnProfile
            ? () => {
                setEditingPost({
                  id: postId,
                  content: toNonEmptyString(post.content),
                  recipeIds: attachments.map((item) => item.id),
                  recipeLayout: normalizePostRecipeLayout(post.recipeLayout),
                  visibility,
                });
                setCreatePostIntent('default');
                setIsCreatePostOpen(true);
              }
            : undefined,
          onDelete: isOwnProfile
            ? () => {
                void handleDeletePost(postId);
              }
            : undefined,
        };
        postModel.onShare = () => handleSharePost(post, postModel);

        return postModel;
      })
      .filter((item): item is PostCardModel => Boolean(item));
  }, [isOwnProfile, likingPostIds, postSort, posts, savedPostIds, showError, t, token, warning]);

  const filteredProfileCollections = useMemo(
    () =>
      collectionTypeFilter === 'all'
        ? profileCollections
        : profileCollections.filter((collection) => collection.type === collectionTypeFilter),
    [collectionTypeFilter, profileCollections],
  );
  const showCollectionsTab =
    isOwnProfile || isProfileLoading || isContentLoading || profileCollections.length > 0;

  useEffect(() => {
    if (activeTab === 'saved' && !showCollectionsTab) {
      setActiveTab('posts');
    }
  }, [activeTab, showCollectionsTab]);

  const handleUpdateProfileCollection = async (payload: CollectionEditPayload) => {
    if (!token || !editingCollection || isUpdatingCollection) return;
    setIsUpdatingCollection(true);
    try {
      const updated = await updateCollection(editingCollection._id, payload, token);
      setProfileCollections((previous) =>
        previous.map((collection) => (collection._id === updated._id ? updated : collection)),
      );
      setEditingCollection(null);
      success({
        title: t('collections.modal.updatedTitle', 'Đã cập nhật bộ sưu tập'),
        message: t('collections.modal.updatedMessage', {
          name: updated.name,
          defaultValue: `Đã cập nhật ${updated.name}.`,
        }),
      });
    } catch (error: any) {
      showError({
        title: t('collections.modal.updateFailedTitle', 'Không thể cập nhật bộ sưu tập'),
        message:
          error?.response?.data?.message ||
          error?.message ||
          t('collections.modal.tryAgain', 'Vui lòng thử lại.'),
      });
    } finally {
      setIsUpdatingCollection(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!token) return;
    if (!window.confirm(t('post.detail.deletePostConfirm', 'Bạn có chắc chắn muốn xóa bài đăng này?'))) return;

    try {
      await deletePost(postId, token);
      setPosts((prev) => prev.filter((p) => (p._id || p.id) !== postId));
      setProfileUser((prev) => prev ? ({
        ...prev,
        stats: {
          ...prev.stats,
          postsCount: Math.max(0, prev.stats.postsCount - 1),
        },
      }) : null);
      success({ title: t('post.detail.deletePostSuccessTitle', 'Xóa bài đăng thành công') });
      setRefreshContentKey((prev) => prev + 1);
    } catch (err: any) {
      showError({
        title: t('post.detail.deletePostFailedTitle', 'Không thể xóa bài đăng'),
        message:
          err?.response?.data?.message || err?.message || t('post.detail.deletePostFailedMessage', 'Có lỗi xảy ra khi xóa bài đăng.'),
      });
    }
  };

  const handleDeleteProfileCollection = async () => {
    if (!token || !deletingCollection || isDeletingCollection) return;
    setIsDeletingCollection(true);
    try {
      await deleteCollection(deletingCollection._id, token);
      setProfileCollections((previous) =>
        previous.filter((collection) => collection._id !== deletingCollection._id),
      );
      success({
        title: t('profile.page.collectionDeletedTitle', 'Đã xóa bộ sưu tập'),
        message: t('profile.page.collectionDeletedDescription', {
          name: deletingCollection.name,
          defaultValue: `Đã xóa ${deletingCollection.name}.`,
        }),
      });
      setDeletingCollection(null);
    } catch (error: any) {
      showError({
        title: t('profile.page.collectionDeleteFailedTitle', 'Không thể xóa bộ sưu tập'),
        message:
          error?.response?.data?.message ||
          error?.message ||
          t('collections.modal.tryAgain', 'Vui lòng thử lại.'),
      });
    } finally {
      setIsDeletingCollection(false);
    }
  };

  const handleEditProfile = () => {
    navigate('/personal');
  };

  const handleOpenCreatePostModal = (intent: CreatePostIntent = 'default') => {
    setEditingPost(null);
    setCreatePostIntent(intent);
    setIsCreatePostOpen(true);
  };

  const handleClosePostModal = () => {
    setIsCreatePostOpen(false);
    setEditingPost(null);
  };

  const handleSubmitPost = async (payload: CreatePostPayload) => {
    if (!token) throw new Error('Missing token');

    if (editingPost) {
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
            authorId: item.authorId,
            recipeIds: payload.recipeIds,
            recipeLayout: payload.recipeLayout,
            visibility: payload.visibility,
            _id: updated._id || item._id,
            id: updated.id || item.id,
          };
        }),
      );

      setSavedPosts((prev) =>
        prev.map((save) => {
          const target = save.target;
          if (!target || typeof target !== 'object') return save;
          const postTarget = target as PostItem;
          const targetId = toNonEmptyString(postTarget._id) || toNonEmptyString(postTarget.id);
          if (targetId !== updatedId) return save;
          return {
            ...save,
            target: {
              ...postTarget,
              ...updated,
              _id: updated._id || postTarget._id,
              id: updated.id || postTarget.id,
            },
          };
        }),
      );
      return updated;
    } else {
      const created = await createPost(payload, token);
      setRefreshContentKey((prev) => prev + 1);
      setProfileUser((prev) =>
        prev
          ? {
              ...prev,
              stats: {
                ...prev.stats,
                postsCount: prev.stats.postsCount + 1,
              },
            }
          : null,
      );
      return created;
    }
  };

  const handleCreateRecipe = () => {
    navigate('/recipes/new');
  };

  const openConnectionsModal = (tab: ConnectionTab) => {
    if (!displayedProfileUser?._id) return;
    setConnectionsInitialTab(tab);
    setConnectionsOpen(true);
  };

  const handleConnectionCountsChange = ({
    followersCount,
    followingCount,
    friendsCount,
  }: {
    followersCount?: number;
    followingCount?: number;
    friendsCount?: number;
  }) => {
    setProfileUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        stats: {
          ...prev.stats,
          followersCount:
            typeof followersCount === 'number'
              ? Math.max(0, Math.floor(followersCount))
              : prev.stats.followersCount,
          followingCount:
            typeof followingCount === 'number'
              ? Math.max(0, Math.floor(followingCount))
              : prev.stats.followingCount,
          friendsCount:
            typeof friendsCount === 'number'
              ? Math.max(0, Math.floor(friendsCount))
              : prev.stats.friendsCount,
        },
      };
    });
  };

  const getFollowButtonLabel = () => {
    if (effectiveRelationship.isFriend) return t('profile.page.follow.friend');
    if (effectiveRelationship.isFollowing) return t('profile.page.follow.following');
    if (effectiveRelationship.isFollowedBy)
      return t('profile.page.follow.followBack', 'Follow lại');
    return t('profile.page.follow.follow');
  };

  const getFollowButtonIcon = () => {
    if (effectiveRelationship.isFriend) return <Users className="h-5 w-5" />;
    if (effectiveRelationship.isFollowing) return <Check className="h-5 w-5" />;
    if (effectiveRelationship.isFollowedBy) return <UserPlus className="h-5 w-5" />;
    return <Plus className="h-5 w-5" />;
  };

  const handleFollowToggle = async () => {
    if (!displayedProfileUser?._id || isOwnProfile || isFollowLoading) return;

    if (!token || !currentUserId) {
      info({
        title: t('profile.page.needLoginTitle'),
        message: t('profile.page.needLoginFollowMessage'),
      });
      navigate('/auth');
      return;
    }

    const wasFollowing = effectiveRelationship.isFollowing;
    const wasFriend = effectiveRelationship.isFriend;

    setIsFollowLoading(true);
    try {
      const response = wasFollowing
        ? await followApi.unfollowUser(displayedProfileUser._id, token)
        : await followApi.followUser(displayedProfileUser._id, token);

      const nextRelationship = response.relationship || {
        ...effectiveRelationship,
        isFollowing: !wasFollowing,
      };

      setRelationship(nextRelationship);

      const followersDelta = wasFollowing ? -1 : 1;
      const friendDelta =
        nextRelationship.isFriend === wasFriend ? 0 : nextRelationship.isFriend ? 1 : -1;

      setProfileUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stats: {
            ...prev.stats,
            followersCount: Math.max(0, prev.stats.followersCount + followersDelta),
            friendsCount: Math.max(0, prev.stats.friendsCount + friendDelta),
          },
        };
      });
    } catch (error: any) {
      showError({
        title: t('profile.page.followErrorTitle'),
        message:
          error?.response?.data?.message || error?.message || t('profile.page.tryAgainLater'),
      });
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleStartMessage = async () => {
    if (!displayedProfileUser?._id || isOwnProfile || isMessageLoading) return;

    if (!token || !currentUserId) {
      info({
        title: t('profile.page.needLoginTitle'),
        message: t('profile.page.needLoginFollowMessage'),
      });
      navigate('/auth');
      return;
    }

    if (!effectiveRelationship.isFriend) {
      info({
        title: 'Thông báo',
        message: 'Các bạn chưa phải là bạn bè trên CooKink.',
      });
      return;
    }

    setIsMessageLoading(true);
    try {
      const response = await conversationsApi.createDirectConversation(
        displayedProfileUser._id,
        token,
      );
      navigate(`/messages?conversationId=${encodeURIComponent(response.conversation._id)}`);
    } catch (error: any) {
      const status = Number(error?.response?.status || 0);
      showError({
        title:
          status === 403
            ? 'You can only message users who mutually follow you.'
            : t('profile.page.followErrorTitle'),
        message:
          status === 403
            ? undefined
            : error?.response?.data?.message || error?.message || t('profile.page.tryAgainLater'),
      });
    } finally {
      setIsMessageLoading(false);
    }
  };

  if (!profileIdentifier || profileNotFound) {
    return <Navigate to="/404" replace />;
  }

  if (shouldNormalizeProfileUrl) {
    return <Navigate to={`/profile/${encodeURIComponent(profileIdentifier)}`} replace />;
  }

  return (
    <div className="-mx-4 space-y-5 bg-[linear-gradient(180deg,var(--bg-1)_0%,var(--bg-2)_45%,var(--bg-3)_100%)] px-4 pb-8 pt-2 dark:bg-[linear-gradient(180deg,#0b1220_0%,#101827_45%,#172237_100%)] sm:-mx-6 sm:px-6">
      <section className={`${cardClass} p-5 md:p-7 lg:p-8`}>
        <div className="flex flex-col gap-7 xl:flex-row xl:items-start xl:justify-between">
          <div className="flex flex-1 flex-col gap-5 md:flex-row md:items-start">
            <UserAvatar
              src={displayedProfileUser.avatarUrl}
              name={
                displayedProfileUser._id
                  ? `${displayedProfileUser.name}|${displayedProfileUser._id}`
                  : displayedProfileUser.name || displayedProfileUser.username
              }
              size="xl"
              isPremium={displayedProfileUser.premium?.isActive}
            />

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <h1 className="min-w-0 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-[#f4f7ff] xl:text-4xl">
                  {displayedProfileUser.name}
                </h1>
                {hasActivePremium ? (
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-violet-300 bg-white/80 text-violet-600 shadow-sm dark:border-violet-400/50 dark:bg-[#101827]/80 dark:text-violet-300"
                    title="Tài khoản Premium"
                    aria-label="Tài khoản Premium"
                  >
                    <Crown size={17} />
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-lg font-bold text-slate-500 dark:text-[#aebbd6]">
                {displayedProfileUser.username
                  ? `@${displayedProfileUser.username}`
                  : t('profile.page.notUpdated')}
              </p>
              <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-slate-600 dark:text-[#dce6ff]">
                {displayedProfileUser.bio || t('profile.page.bioNotUpdated')}
              </p>
              <ul className="mt-4 flex max-w-4xl flex-wrap items-center gap-2.5">
                {introItems.map((item) => (
                  <ProfileHeaderInfoItem
                    key={`${item.value}-${item.icon.displayName || item.icon.name}`}
                    item={item}
                  />
                ))}
              </ul>
            </div>
          </div>

          <div className="w-full xl:w-auto xl:min-w-[560px]">
            <div className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:items-center sm:justify-end sm:gap-6">
              {profileStats.map((item, index) => (
                <div key={item.label} className="flex items-center gap-6">
                  {item.clickable ? (
                    <button
                      type="button"
                      onClick={item.onClick}
                      className="group min-w-[80px] cursor-pointer text-center"
                    >
                      <p className="text-2xl font-extrabold leading-none text-slate-950 transition group-hover:text-[#5146E8] dark:text-[#f4f7ff] dark:group-hover:text-[#aebdff]">
                        {formatCompactNumber(item.value)}
                      </p>
                      <p className="mt-2 text-[15px] font-semibold text-slate-500 transition group-hover:text-slate-700 dark:text-[#aebbd6] dark:group-hover:text-[#dce6ff]">
                        {item.label}
                      </p>
                    </button>
                  ) : (
                    <div className="min-w-[80px] text-center">
                      <p className="text-2xl font-extrabold leading-none text-slate-950 dark:text-[#f4f7ff]">
                        {formatCompactNumber(item.value)}
                      </p>
                      <p className="mt-2 text-[15px] font-semibold text-slate-500 dark:text-[#aebbd6]">
                        {item.label}
                      </p>
                    </div>
                  )}
                  {index < profileStats.length - 1 ? (
                    <div className="hidden h-12 w-px bg-slate-200 dark:bg-[#2f3b58] sm:block" />
                  ) : null}
                </div>
              ))}
            </div>

            {isOwnProfile ? (
              <div className="mt-7 grid gap-3 border-t border-slate-100 pt-6 dark:border-[#2f3b58] sm:ml-auto sm:max-w-[580px] sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleEditProfile}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-[15px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45]"
                >
                  <SquarePen className="h-5 w-5" />
                  {t('profile.page.editProfile')}
                </button>

                <button
                  type="button"
                  onClick={handleCreateRecipe}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D8DCF4] bg-[#EEF1FF] px-6 text-[15px] font-bold text-[#4F46E5] transition hover:bg-[#E4E9FF] dark:border-[#4e4b8f] dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:hover:bg-[#24385c]"
                >
                  <BookOpen className="h-5 w-5" />
                  {t('profile.page.createRecipeAction')}
                </button>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-2 gap-2 border-t border-slate-100 pt-6 dark:border-[#2f3b58] lg:flex lg:justify-end">
                <div className="relative col-span-2 lg:col-span-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      if (effectiveRelationship.isFriend) {
                        e.stopPropagation();
                        setIsFollowDropdownOpen((prev) => !prev);
                      } else {
                        void handleFollowToggle();
                      }
                    }}
                    disabled={isFollowLoading || isProfileLoading}
                    className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-8 text-[15px] font-bold transition ${
                      effectiveRelationship.isFriend
                        ? 'border border-purple-200 bg-purple-100 text-purple-700 hover:bg-purple-200 dark:border-purple-800 dark:bg-purple-900/50 dark:text-purple-300 dark:hover:bg-purple-900/70'
                        : effectiveRelationship.isFollowing
                          ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45]'
                          : 'bg-[#5146E8] text-white shadow-[0_12px_28px_rgba(81,70,232,0.25)] hover:bg-indigo-700 dark:shadow-[0_14px_30px_rgba(79,70,229,0.38)]'
                    } ${isFollowLoading || isProfileLoading ? 'cursor-not-allowed opacity-70' : ''}`}
                  >
                    {!isFollowLoading && getFollowButtonIcon()}
                    {isFollowLoading ? t('profile.page.processing') : getFollowButtonLabel()}
                    {!isFollowLoading && effectiveRelationship.isFriend && (
                      <Check className="h-4 w-4" />
                    )}
                  </button>

                  {isFollowDropdownOpen && effectiveRelationship.isFriend && (
                    <div className="absolute right-0 top-full z-10 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_10px_22px_rgba(15,23,42,0.12)] dark:border-[#33415f] dark:bg-[#172237]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsFollowDropdownOpen(false);
                          void handleFollowToggle();
                        }}
                        className="flex w-full items-center gap-2 px-4 py-3 text-left text-[14px] font-bold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <UserMinus className="h-4 w-4" />
                        {t('profile.page.follow.unfollow', 'Huỷ follow')}
                      </button>
                    </div>
                  )}
                </div>
                {effectiveRelationship.canMessage ? (
                  <button
                    type="button"
                    onClick={handleStartMessage}
                    disabled={isMessageLoading}
                    className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-8 text-[15px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45] ${
                      isMessageLoading ? 'cursor-not-allowed opacity-70' : ''
                    }`}
                  >
                    {!isMessageLoading && <MessageCircle className="h-5 w-5" />}
                    {isMessageLoading ? t('profile.page.processing') : t('profile.page.message')}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45] lg:w-12"
                >
                  <MoreHorizontal size={20} />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <ProfileTabs
          activeTab={activeTab}
          onChange={setActiveTab}
          postSort={postSort}
          onPostSortChange={setPostSort}
          showCollectionsTab={showCollectionsTab}
        />

          {isOwnProfile && activeTab === 'posts' ? (
            <CreatePostBox
              avatarUrl={
                displayedProfileUser.avatarUrl ||
                currentUser?.avatarUrl ||
                currentUser?.avatar ||
                ''
              }
              avatarName={
                displayedProfileUser._id
                  ? `${displayedProfileUser.name}|${displayedProfileUser._id}`
                  : displayedProfileUser.name || displayedProfileUser.username
              }
              isPremium={currentUser?.premium?.isActive}
              onCreatePost={handleOpenCreatePostModal}
            />
          ) : null}

          {activeTab === 'recipes' ? (
            <RecipeFilterToolbar
              statusFilter={recipeStatusFilter}
              searchTerm={recipeSearchTerm}
              onStatusFilterChange={setRecipeStatusFilter}
              onSearchTermChange={setRecipeSearchTerm}
            />
          ) : null}

          {activeTab === 'saved' ? (
            <CollectionFilterChips
              value={collectionTypeFilter}
              onChange={setCollectionTypeFilter}
            />
          ) : null}

          {isContentLoading ? (
            activeTab === 'posts' ? (
              <div className="space-y-6">
                {[...Array(2)].map((_, i) => (
                  <PostSkeleton key={i} hideOnMobile={i === 1} />
                ))}
              </div>
            ) : activeTab === 'saved' && !isOwnProfile ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="h-[168px] animate-pulse rounded-xl border border-slate-200 bg-white/70 dark:border-[#33415f] dark:bg-[#172237]"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {[...Array(6)].map((_, i) => (
                  <RecipeSkeleton key={i} />
                ))}
              </div>
            )
          ) : activeTab === 'posts' ? (
            postCards.length === 0 ? (
              <EmptyStateCard
                icon={<MessageCircle size={34} strokeWidth={2.1} />}
                title={
                  isOwnProfile
                    ? t('profile.page.empty.postsOwnTitle')
                    : t('profile.page.empty.postsOtherTitle')
                }
                subtitle={
                  isOwnProfile
                    ? t('profile.page.empty.postsOwnDescription')
                    : t('profile.page.empty.postsOtherDescription')
                }
                className="mx-auto w-full max-w-[1000px]"
                actions={
                  isOwnProfile ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenCreatePostModal()}
                        className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6f63ff] to-[#3ba4ff] px-5 text-[14px] font-extrabold text-white shadow-[0_14px_28px_rgba(79,70,229,0.24)] transition hover:brightness-105"
                      >
                        <SquarePen size={16} />
                        {t('profile.page.createFirstPost')}
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateRecipe}
                        className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full border border-[#b8adff] bg-surface px-5 text-[14px] font-extrabold text-[#6d5cff] shadow-sm transition hover:border-[#8d7cff] hover:bg-[#f8f7ff] dark:bg-[#111827] dark:hover:bg-[#1a2032]"
                      >
                        <ChefHat size={16} />
                        {t('profile.page.createFirstRecipe')}
                      </button>
                    </>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid gap-5">
                {postCards.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )
          ) : activeTab === 'recipes' ? (
            mappedRecipeCards.length === 0 ? (
              <EmptyStateCard
                icon={<ChefHat size={34} strokeWidth={2.1} />}
                title={
                  hasRecipeFilters
                    ? t('profile.page.empty.recipeSearchTitle', 'Không tìm thấy công thức phù hợp')
                    : isOwnProfile
                    ? t('profile.page.empty.recipesOwnTitle')
                    : t('profile.page.empty.recipesOtherTitle')
                }
                subtitle={
                  hasRecipeFilters
                    ? t(
                        'profile.page.empty.recipeSearchDescription',
                        'Hãy thử từ khóa hoặc bộ lọc khác.',
                      )
                    : isOwnProfile
                    ? t('profile.page.empty.recipesOwnDescription')
                    : t('profile.page.empty.recipesOtherDescription')
                }
                actions={
                  !hasRecipeFilters && isOwnProfile ? (
                    <button
                      type="button"
                      onClick={handleCreateRecipe}
                      className="inline-flex h-11 min-w-[168px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6f63ff] to-[#3ba4ff] px-5 text-[14px] font-extrabold text-white shadow-[0_14px_28px_rgba(79,70,229,0.24)] transition hover:brightness-105"
                    >
                      <ChefHat size={16} />
                      {t('profile.page.createFirstRecipe')}
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <RecipeGrid recipes={mappedRecipeCards} className="lg:grid-cols-3 xl:grid-cols-5" />
            )
          ) : filteredProfileCollections.length === 0 ? (
            <EmptyStateCard
              icon={<Folder size={34} strokeWidth={2.1} />}
              title={t(
                collectionTypeFilter === 'all'
                  ? isOwnProfile
                    ? 'profile.page.empty.collectionsOwnTitle'
                    : 'profile.page.empty.publicCollectionsTitle'
                  : 'profile.page.empty.filteredCollectionsTitle',
                collectionTypeFilter === 'all'
                  ? isOwnProfile
                    ? 'Chưa có bộ sưu tập'
                    : 'Chưa có bộ sưu tập công khai'
                  : 'Không có bộ sưu tập phù hợp',
              )}
              subtitle={t(
                collectionTypeFilter === 'all'
                  ? isOwnProfile
                    ? 'profile.page.empty.collectionsOwnDescription'
                    : 'profile.page.empty.publicCollectionsDescription'
                  : 'profile.page.empty.filteredCollectionsDescription',
                collectionTypeFilter === 'all'
                  ? isOwnProfile
                    ? 'Các bộ sưu tập bạn tạo sẽ xuất hiện tại đây.'
                    : 'Người dùng này chưa chia sẻ bộ sưu tập nào.'
                  : 'Chưa có bộ sưu tập thuộc loại đã chọn.',
              )}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProfileCollections.map((collection) => (
                <ProfileCollectionCard
                  key={collection._id}
                  collection={collection}
                  canManage={isOwnProfile}
                  onEdit={setEditingCollection}
                  onDelete={setDeletingCollection}
                />
              ))}
            </div>
          )}
      </section>

      <CreatePostModal
        open={isCreatePostOpen}
        onClose={handleClosePostModal}
        currentUser={currentUser}
        initialIntent={createPostIntent}
        initialPost={editingPost}
        onSubmit={handleSubmitPost}
      />
      <UserConnectionsModal
        open={connectionsOpen}
        onClose={() => setConnectionsOpen(false)}
        profileUserId={displayedProfileUser._id}
        profileUsername={displayedProfileUser.username}
        initialTab={connectionsInitialTab}
        followersCount={displayedProfileUser.stats.followersCount}
        followingCount={displayedProfileUser.stats.followingCount}
        friendsCount={displayedProfileUser.stats.friendsCount}
        currentUserId={currentUserId}
        onCountsChange={handleConnectionCountsChange}
      />
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />
      <EditCollectionDialog
        collection={editingCollection}
        isSaving={isUpdatingCollection}
        onClose={() => {
          if (!isUpdatingCollection) setEditingCollection(null);
        }}
        onSave={(payload) => void handleUpdateProfileCollection(payload)}
      />
      <ConfirmDialog
        open={Boolean(deletingCollection)}
        title={t('profile.page.deleteCollectionTitle', 'Xóa bộ sưu tập?')}
        description={t('profile.page.deleteCollectionDescription', {
          name: deletingCollection?.name || '',
          defaultValue: `Bộ sưu tập “${deletingCollection?.name || ''}” và các liên kết đã lưu bên trong sẽ bị xóa.`,
        })}
        confirmLabel={t('common.delete', 'Xóa')}
        cancelLabel={t('common.cancel', 'Hủy')}
        isLoading={isDeletingCollection}
        variant="danger"
        onConfirm={() => void handleDeleteProfileCollection()}
        onCancel={() => {
          if (!isDeletingCollection) setDeletingCollection(null);
        }}
      />
    </div>
  );
}
