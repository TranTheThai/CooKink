import { listPosts, type PostItem } from './posts';
import {
  listRecipes,
  type PaginatedListRecipesParams,
  type RecipeIngredientItem,
  type RecipeListItem,
} from './recipes';
import { usersApi } from './users';
import type { UserProfile } from './userService';
import i18n from '../i18n';
import { getRecipeObjectId, getRecipeUrlId } from '../utils/recipeIdentity';
import { isPopularRecipe } from '../utils/recipePopularity';

export type SearchTab = 'recipes' | 'users' | 'posts' | 'suggested' | 'newest';

export type SearchFilters = {
  time?: '<=15m' | '<=30m' | '>30m';
  category?: string;
};

export type SearchSort = 'newest' | 'popular';

export type SearchParams = {
  q: string;
  page?: number;
  limit?: number;
  filters?: SearchFilters;
  sort?: SearchSort;
  includeIngredients?: string;
  excludeIngredients?: string;
};

export type SearchRecipeItem = {
  id: string;
  urlId: string;
  title: string;
  description?: string;
  img: string;
  cookTime: string;
  cookTimeMin: number;
  rating: number;
  ratingCount: number;
  saveCount: number;
  views: number;
  tags: string[];
  categories: string[];
  ingredients: string[];
  servings?: string | number;
  authorId?: string;
  user: {
    id: string;
    name: string;
    avatar: string;
  };
  createdAt: string;
  isPopular: boolean;
};

export type SearchResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
};

const DEFAULT_RECIPE_IMAGE = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836';

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const collectIngredients = (items: RecipeIngredientItem[] | undefined, tags: string[] | undefined) => {
  const ingredientItems = Array.isArray(items)
    ? items
        .filter((item) => item?.type !== 'section')
        .map((item) => toNonEmptyString(item?.ingredientName) || toNonEmptyString(item?.rawText))
        .filter(Boolean)
    : [];

  if (ingredientItems.length > 0) {
    return Array.from(new Set(ingredientItems)).slice(0, 6);
  }

  if (Array.isArray(tags)) {
    return Array.from(new Set(tags.map((item) => toNonEmptyString(item)).filter(Boolean))).slice(
      0,
      6,
    );
  }

  return [];
};

const mapRecipeToSearchItem = (recipe: RecipeListItem): SearchRecipeItem => {
  const id = getRecipeObjectId(recipe);
  const urlId = getRecipeUrlId(recipe) || id;
  const cookTimeMin = toFiniteNumber(recipe.cookTimeMin);
  const saveCount = toFiniteNumber(recipe.saveCount);
  const views = toFiniteNumber(recipe.viewCount ?? recipe.views);
  const tags = Array.isArray(recipe.tags)
    ? recipe.tags.map((item) => toNonEmptyString(item)).filter(Boolean)
    : [];
  const servingsText = toNonEmptyString((recipe as { servingsText?: unknown }).servingsText);
  const servingsValue = toFiniteNumber(recipe.servings, NaN);
  const recipeAuthor = recipe.authorId || recipe.author || recipe.user || recipe.userId;
  const authorId =
    toNonEmptyString(recipeAuthor?._id) ||
    toNonEmptyString(recipeAuthor?.id) ||
    toNonEmptyString(recipeAuthor?.uid);

  return {
    id,
    urlId,
    title: toNonEmptyString(recipe.title) || i18n.t('search.newRecipe'),
    description: toNonEmptyString(recipe.description) || i18n.t('search.sharedByCommunity'),
    img:
      toNonEmptyString(recipe.coverImageUrl) ||
      (Array.isArray(recipe.images) ? toNonEmptyString(recipe.images[0]) : '') ||
      DEFAULT_RECIPE_IMAGE,
    cookTime: toNonEmptyString(recipe.cookTime) || (cookTimeMin > 0 ? `${cookTimeMin}m` : '15m'),
    cookTimeMin,
    rating: toFiniteNumber(recipe.averageRating ?? recipe.rating),
    ratingCount: toFiniteNumber(recipe.ratingCount),
    saveCount,
    views,
    tags,
    categories: Array.isArray(recipe.categories)
      ? recipe.categories.map((c: any) => (typeof c === 'string' ? c : c?._id || '')).filter(Boolean)
      : [],
    ingredients: collectIngredients(recipe.ingredientItems, tags),
    servings: Number.isFinite(servingsValue) && servingsValue > 0 ? servingsValue : servingsText,
    authorId,
    user: {
      id: authorId || '',
      name:
        toNonEmptyString(recipeAuthor?.displayName || recipeAuthor?.name) ||
        toNonEmptyString(recipe.authorName) ||
        toNonEmptyString(recipeAuthor?.username) ||
        i18n.t('feed.userFallbackName'),
      avatar:
        toNonEmptyString(recipeAuthor?.avatarUrl) ||
        toNonEmptyString(recipeAuthor?.avatar) ||
        toNonEmptyString(recipe.authorAvatarUrl) ||
        toNonEmptyString(recipe.authorAvatar),
    },
    createdAt: toNonEmptyString(recipe.createdAt) || new Date().toISOString(),
    isPopular: isPopularRecipe(recipe),
  };
};

export const searchRecipes = async (
  params: SearchParams,
): Promise<SearchResponse<SearchRecipeItem>> => {
  const { q, page = 1, limit = 10, filters, sort = 'newest', includeIngredients, excludeIngredients } = params;
  const query = q.trim();

  try {
    const queryParams: PaginatedListRecipesParams = {
      page,
      limit,
      sort,
    };
    if (query && query !== 'all') queryParams.search = query;
    if (includeIngredients) queryParams.includeIngredients = includeIngredients;
    if (excludeIngredients) queryParams.excludeIngredients = excludeIngredients;
    if (filters?.category) queryParams.categoryId = filters.category;
    if (filters?.time === '<=15m') queryParams.cookTimeMin = 15;
    if (filters?.time === '<=30m') queryParams.cookTimeMin = 30;
    if (filters?.time === '>30m') queryParams.cookTimeGt = 30;

    const response = await listRecipes(queryParams);
    const responseItems = Array.isArray(response) ? response : response.data || response.items || [];
    const data = responseItems.map(mapRecipeToSearchItem).filter((recipe) => Boolean(recipe.id));
    const pagination = Array.isArray(response) ? undefined : response.pagination;

    return {
      data,
      total: pagination?.total ?? data.length,
      page: pagination?.page ?? page,
      limit: pagination?.limit ?? limit,
      hasMore: Boolean(pagination?.hasMore),
    };
  } catch (error) {
    console.error('Error fetching search recipes:', error);
    return {
      data: [],
      total: 0,
      page,
      limit,
      hasMore: false,
    };
  }
};

export const searchUsers = async (
  params: SearchParams,
): Promise<SearchResponse<UserProfile>> => {
  const { q, page = 1, limit = 10 } = params;

  try {
    const data = await usersApi.searchUsers(q.trim());
    const start = (page - 1) * limit;
    const paginatedData = data.slice(start, start + limit);

    return {
      data: paginatedData,
      total: data.length,
      page,
      limit,
      hasMore: start + limit < data.length,
    };
  } catch (error) {
    console.error('Error fetching search users:', error);
    return {
      data: [],
      total: 0,
      page,
      limit,
      hasMore: false,
    };
  }
};

export const searchPosts = async (
  params: SearchParams,
): Promise<SearchResponse<PostItem>> => {
  const { q, page = 1, limit = 10, sort = 'newest' } = params;
  const query = q.trim();

  try {
    const response = await listPosts({
      search: query === 'all' ? undefined : query,
      page,
      limit,
      feedType: sort === 'popular' ? 'trending' : 'latest',
    });
    const data = response.data || response.items || [];
    const pagination = response.pagination;

    return {
      data,
      total: pagination?.total ?? data.length,
      page: pagination?.page ?? page,
      limit: pagination?.limit ?? limit,
      hasMore: Boolean(response.hasMore ?? pagination?.hasMore),
    };
  } catch (error) {
    console.error('Error fetching search posts:', error);
    return {
      data: [],
      total: 0,
      page,
      limit,
      hasMore: false,
    };
  }
};
