import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Clock3,
  Ellipsis,
  FolderPlus,
  Globe,
  Heart,
  Loader2,
  Lock,
  Pencil,
  Printer,
  Share2,
  Star,
  Users,
  Flag,
  Sparkles,
  Copy,
  X,
  CalendarCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAIChat } from '../../context/AIChatContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  createRecipeRatingReply,
  getRecipe,
  updateRecipe,
  rateRecipe,
  removeRecipeRating,
  removeRecipeRatingReply,
  listRecipeRatings,
  toggleRecipeRatingLike,
  trackRecipeView,
  updateRecipeRatingReply,
  type RecipeRatingItem,
  type RecipeIngredientItem,
  type RecipeListItem,
} from '../../services/recipes';
import { pinRecipeToMealPlan } from '../../services/mealPlan';
import RecipeRatingItemCard from '../../components/recipe/RecipeRatingItemCard';
import Button from '../../components/ui/Button';
import UserAvatar from '../../components/ui/UserAvatar';
import PremiumAvatarFrame from '../../components/ui/PremiumAvatarFrame';
import ImagePreviewModal, {
  type ImagePreviewItem,
} from '../../components/create-recipe/ImagePreviewModal';
import CooKinkImageCarousel, {
  type CarouselImage,
} from '../../components/media/CooKinkImageCarousel';
import ReportContentModal from '../../components/report/ReportContentModal';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ShareModal from '../../components/share/ShareModal';
import { type SharePayload } from '../../utils/share';
import {
  addTargetToCollections,
  listCollections,
  type CollectionItem,
} from '../../services/collections';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { buildIngredientViewModel } from '../../utils/ingredientParser';
import { formatServings } from '../../utils/servingParser';
import { formatCompactNumber } from '../../utils/formatCompactNumber';
import { getRecipeDetailPath } from '../../utils/recipeIdentity';
import { getProfilePath } from '../../utils/profilePath';
import RatingSkeleton from '../../components/ui/skeletons/RatingSkeleton';
import RecipeDetailSkeleton from '../../components/ui/skeletons/RecipeDetailSkeleton';
import BackButton from '../../components/navigation/BackButton';
import i18n from '../../i18n';

type RecipeDetailIngredient = {
  id: string;
  kind: 'section' | 'ingredient';
  text: string;
  amountText?: string;
  ingredientName?: string;
};

type RecipeDetailStep = {
  id: string;
  order: number;
  title: string;
  description: string;
  stepImages: string[];
};

type RecipeDetailView = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  imageUrls: string[];
  cookTimeText: string;
  servingsText: string;
  difficultyText: string;
  authorId: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  premium?: { isActive: boolean; plan?: string };
  rating: number;
  ratingCount: number;
  viewerRating: number;
  viewCount: number;
  saveCount: number;
  ingredientItems: RecipeDetailIngredient[];
  steps: RecipeDetailStep[];
  notes: string;
  tags: string[];
  isPublic: boolean;
  shortId?: string;
  categories?: { _id: string; name: string; slug: string }[];
};

type RecipeApiRecord = RecipeListItem & {
  authorId?: unknown;
  difficulty?: unknown;
  notes?: unknown;
  servingsText?: unknown;
  ingredients?: unknown[];
  steps?: Array<{
    id?: unknown;
    _id?: unknown;
    order?: unknown;
    title?: unknown;
    text?: unknown;
    description?: unknown;
    stepImages?: unknown;
  }>;
  views?: unknown;
  viewCount?: unknown;
  saveCount?: unknown;
  ratingCount?: unknown;
  viewerRating?: unknown;
  shortId?: unknown;
  categories?: { _id: string; name: string; slug: string }[];
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
const isPresent = <T,>(value: T | null | undefined): value is T => value != null;

const toNumber = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toDisplayUsername = (value: unknown) => {
  const normalized = toNonEmptyString(value).replace(/^@+/, '');
  return normalized ? `@${normalized}` : '';
};

const toEntityIdString = (value: unknown): string => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (!value || typeof value !== 'object') return '';

  const record = value as { _id?: unknown; id?: unknown; uid?: unknown; toString?: () => string };
  const direct =
    toNonEmptyString(record._id) || toNonEmptyString(record.id) || toNonEmptyString(record.uid);
  if (direct) return direct;

  if (typeof record.toString === 'function') {
    const raw = record.toString();
    return raw && raw !== '[object Object]' ? raw : '';
  }
  return '';
};

const toFallbackDisplayUsername = (seed: unknown) => {
  const safeSeed = toEntityIdString(seed).slice(0, 6).toLowerCase();
  return safeSeed ? `@user_${safeSeed}` : '';
};

const normalizeEntityId = (value: unknown) => {
  if (!value || typeof value !== 'object') return '';
  const record = value as Record<string, unknown>;
  return toEntityIdString(record._id) || toEntityIdString(record.id);
};

const resolveAuthorIds = (authorField: unknown) => {
  if (typeof authorField === 'string') {
    return { authorId: toNonEmptyString(authorField), authorUid: '' };
  }
  if (!authorField || typeof authorField !== 'object') {
    return { authorId: '', authorUid: '' };
  }

  const author = authorField as { _id?: unknown; id?: unknown; uid?: unknown };
  return {
    authorId: toEntityIdString(author._id) || toEntityIdString(author.id),
    authorUid: toEntityIdString(author.uid),
  };
};

const formatRatingDate = (value: string | undefined) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
};

const formatCookTime = (recipe: RecipeApiRecord) => {
  const cook = toNumber(recipe.cookTimeMin);

  if (cook && cook > 0) {
    if (cook >= 60) {
      const hour = Math.floor(cook / 60);
      const minute = cook % 60;
      return minute > 0
        ? i18n.t('recipe.detail.hoursMinutes', { hours: hour, minutes: minute })
        : i18n.t('recipe.detail.hoursOnly', { hours: hour });
    }
    return i18n.t('recipe.detail.minutesOnly', { minutes: cook });
  }

  return toNonEmptyString(recipe.cookTime) || i18n.t('recipe.detail.notUpdated');
};

const toDisplayServings = (recipe: Pick<RecipeListItem, 'servings' | 'servingsText'>) => {
  return formatServings(recipe.servings);
};

const resolveAuthor = (authorField: unknown) => {
  const fallback = {
    name: i18n.t('recipe.detail.userFallbackName'),
    username: '',
    avatar: '',
    premium: undefined as { isActive: boolean; plan?: string } | undefined,
  };

  if (authorField && typeof authorField === 'object') {
    const author = authorField as {
      _id?: unknown;
      id?: unknown;
      uid?: unknown;
      displayName?: unknown;
      name?: unknown;
      username?: unknown;
      avatarUrl?: unknown;
      avatar?: unknown;
      location?: unknown;
      premium?: { isActive: boolean; plan?: string };
    };

    const authorId =
      toEntityIdString(author._id) || toEntityIdString(author.id) || toEntityIdString(author.uid);
    const authorName = toNonEmptyString(author.displayName) || toNonEmptyString(author.name);
    const authorUsername =
      toDisplayUsername(author.username) || toFallbackDisplayUsername(authorId);
    const authorAvatar = toNonEmptyString(author.avatarUrl) || toNonEmptyString(author.avatar);

    if (authorName || authorUsername || authorAvatar) {
      return {
        name: authorName || authorUsername || fallback.name,
        username: authorUsername,
        avatar: authorAvatar,
        premium: author.premium,
      };
    }
  }

  return fallback;
};

const mapIngredients = (recipe: RecipeApiRecord): RecipeDetailIngredient[] => {
  const fromIngredientItems = Array.isArray(recipe.ingredientItems)
    ? recipe.ingredientItems
        .map((item: RecipeIngredientItem, index): RecipeDetailIngredient | null => {
          if (!item || typeof item !== 'object') return null;

          if (item.type === 'section') {
            const sectionTitle = toNonEmptyString(item.title);
            if (!sectionTitle) return null;
            return {
              id: toNonEmptyString(item.id) || `ingredient-section-${index + 1}`,
              kind: 'section' as const,
              text: sectionTitle,
            };
          }

          const amountText = toNonEmptyString(item.amountText);
          const ingredientName = toNonEmptyString(item.ingredientName);
          const rawText = toNonEmptyString(item.rawText);
          const ingredientText =
            amountText && ingredientName
              ? `${amountText} ${ingredientName}`.trim()
              : rawText || [amountText, ingredientName].filter(Boolean).join(' ').trim();

          if (!ingredientText) return null;
          return {
            id: toNonEmptyString(item.id) || `ingredient-${index + 1}`,
            kind: 'ingredient' as const,
            text: ingredientText,
            amountText: amountText && ingredientName ? amountText : '',
            ingredientName: amountText && ingredientName ? ingredientName : '',
          };
        })
        .filter(isPresent)
    : [];

  if (fromIngredientItems.length > 0) return fromIngredientItems;

  const legacyIngredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
        .map((item, index): RecipeDetailIngredient | null => {
          if (typeof item === 'string') {
            const text = toNonEmptyString(item);
            if (!text) return null;
            return {
              id: `legacy-ingredient-${index + 1}`,
              kind: 'ingredient' as const,
              text,
            };
          }

          if (!item || typeof item !== 'object') return null;
          const record = item as Record<string, unknown>;
          const text =
            toNonEmptyString(record.rawText) ||
            toNonEmptyString(record.text) ||
            [
              toNonEmptyString(record.quantity),
              toNonEmptyString(record.amountText),
              toNonEmptyString(record.unit),
              toNonEmptyString(record.name),
              toNonEmptyString(record.ingredientName),
            ]
              .filter(Boolean)
              .join(' ')
              .trim();

          if (!text) return null;
          return {
            id: normalizeEntityId(record) || `legacy-ingredient-${index + 1}`,
            kind: 'ingredient' as const,
            text,
          };
        })
        .filter(isPresent)
    : [];

  return legacyIngredients;
};

const mapSteps = (recipe: RecipeApiRecord): RecipeDetailStep[] => {
  if (!Array.isArray(recipe.steps)) return [];

  return recipe.steps
    .map((step, index) => {
      const description = toNonEmptyString(step?.text) || toNonEmptyString(step?.description);
      if (!description) return null;

      const order = toNumber(step?.order) || index + 1;
      return {
        id: toNonEmptyString(step?.id) || toNonEmptyString(step?._id) || `step-${index + 1}`,
        order,
        title: toNonEmptyString(step?.title) || i18n.t('recipe.detail.stepNumber', { order }),
        description,
        stepImages: Array.isArray(step?.stepImages)
          ? step.stepImages.map(toNonEmptyString).filter(Boolean)
          : [],
      };
    })
    .filter((step): step is RecipeDetailStep => Boolean(step))
    .sort((a, b) => a.order - b.order)
    .map((step, index) => ({
      ...step,
      order: index + 1,
    }));
};

const mapApiRecipeToView = (input: unknown): RecipeDetailView => {
  const recipe = (input && typeof input === 'object' ? input : {}) as RecipeApiRecord;
  const author = resolveAuthor(recipe.authorId);
  const { authorId, authorUid } = resolveAuthorIds(recipe.authorId);
  const ingredientItems = mapIngredients(recipe);
  const steps = mapSteps(recipe);
  const rating = toNumber(recipe.averageRating ?? recipe.rating) ?? 0;
  const views = toNumber(recipe.viewCount ?? recipe.views) ?? 0;
  const saveCount = toNumber(recipe.saveCount) ?? 0;
  const ratingCount = toNumber(recipe.ratingCount) ?? 0;
  const viewerRating = toNumber(recipe.viewerRating) ?? 0;
  const tags = Array.isArray(recipe.tags)
    ? recipe.tags.map((item) => toNonEmptyString(item)).filter(Boolean)
    : [];
  const coverImage = toNonEmptyString(recipe.coverImageUrl);
  const galleryImages = Array.isArray(recipe.images)
    ? recipe.images.map((item) => toNonEmptyString(item)).filter(Boolean)
    : [];
  const imageUrls = Array.from(new Set([coverImage, ...galleryImages].filter(Boolean)));
  const primaryImageUrl = imageUrls[0] || '';

  return {
    id: toNonEmptyString(recipe._id) || toNonEmptyString(recipe.id),
    title: toNonEmptyString(recipe.title) || i18n.t('recipe.detail.newRecipe'),
    description: toNonEmptyString(recipe.description) || i18n.t('recipe.detail.sharedByCommunity'),
    imageUrl: primaryImageUrl,
    imageUrls,
    cookTimeText: formatCookTime(recipe),
    servingsText: formatServings(recipe.servings),
    difficultyText: toNonEmptyString(recipe.difficulty) || i18n.t('recipe.detail.mediumDifficulty'),
    authorId,
    authorUid,
    authorName: author.name,
    authorUsername: author.username,
    authorAvatar: author.avatar,
    premium: author.premium,
    rating,
    ratingCount,
    viewerRating,
    viewCount: views,
    saveCount,
    ingredientItems,
    steps,
    notes: toNonEmptyString(recipe.notes),
    tags,
    isPublic: recipe.isPublic !== false,
    shortId: toNonEmptyString(recipe.shortId),
    categories: Array.isArray(recipe.categories) ? recipe.categories : undefined,
  };
};

const copyToClipboard = async (text: string) => {
  if (!text) return;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'absolute';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
};

const RECIPE_FAVORITES_NAME_KEY = 'collections.system.recipeFavorites';

type RecipeSavedState = {
  favoriteCollectionId: string;
  hasSavedCollections: boolean;
  isFavoriteSaved: boolean;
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

export default function RecipeDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user } = useAuth();
  const { setScreenContext } = useAIChat();
  const { success, warning, info, error: showErrorToast } = useToast();

  const [recipe, setRecipe] = useState<RecipeDetailView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [favoriteCollectionId, setFavoriteCollectionId] = useState('');
  const [hasSavedCollections, setHasSavedCollections] = useState(false);
  const [isSaveLoading, setIsSaveLoading] = useState(false);
  const [isPinningToMealPlan, setIsPinningToMealPlan] = useState(false);
  const [collectionModalRecipeId, setCollectionModalRecipeId] = useState('');
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [isRatingLoading, setIsRatingLoading] = useState(false);
  const [ratingDraft, setRatingDraft] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [ratings, setRatings] = useState<RecipeRatingItem[]>([]);
  const [isLoadingRatings, setIsLoadingRatings] = useState(false);
  const [ratingsPage, setRatingsPage] = useState(1);
  const [hasMoreRatings, setHasMoreRatings] = useState(false);
  const [isLoadingMoreRatings, setIsLoadingMoreRatings] = useState(false);
  const [isAllRatingsModalOpen, setIsAllRatingsModalOpen] = useState(false);
  const [ratingSort, setRatingSort] = useState<'popular' | 'newest' | 'oldest'>('popular');
  const [isEditingUserRating, setIsEditingUserRating] = useState(false);

  useEffect(() => {
    if (isAllRatingsModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAllRatingsModalOpen]);

  const [replyDraftByRating, setReplyDraftByRating] = useState<Record<string, string>>({});
  const [openReplyBoxRatingId, setOpenReplyBoxRatingId] = useState('');
  const [likingRatingIds, setLikingRatingIds] = useState<string[]>([]);
  const [replyingRatingIds, setReplyingRatingIds] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [previewStepImage, setPreviewStepImage] = useState<{
    url: string;
    allImages: string[];
  } | null>(null);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const trackedViewRecipeIdsRef = React.useRef<Record<string, boolean>>({});
  const ratingFormRef = React.useRef<HTMLDivElement>(null);
  const recipeActionId = recipe?.id || '';
  const recipeUrlId = recipe?.shortId || recipe?.id || id || '';
  const recipeDetailBasePath = location.pathname.startsWith('/recipes/') ? '/recipes' : '/recipe';
  const recipeDetailPath =
    (recipe
      ? getRecipeDetailPath(
          { _id: recipe.id, shortId: recipe.shortId, title: recipe.title },
          recipeDetailBasePath,
        )
      : '') ||
    (recipeUrlId ? `${recipeDetailBasePath}/${encodeURIComponent(recipeUrlId)}` : '');

  const topRatings = useMemo(() => {
    return [...ratings].slice(0, 2);
  }, [ratings]);

  const handleLoadMoreRatings = async () => {
    if (!recipeActionId || isLoadingMoreRatings || !hasMoreRatings) return;
    setIsLoadingMoreRatings(true);
    try {
      const nextPage = ratingsPage + 1;
      const response = await listRecipeRatings(
        recipeActionId,
        { page: nextPage, limit: 10, sort: ratingSort },
        token || undefined,
      );
      setRatings((prev) => [...prev, ...(response.data || [])]);
      setRatingsPage(nextPage);
      if (response.pagination) {
        setHasMoreRatings(response.pagination.page < response.pagination.totalPages);
      }
    } catch (error) {
      console.error('Failed to load more ratings:', error);
    } finally {
      setIsLoadingMoreRatings(false);
    }
  };

  useEffect(() => {
    if (!id || !recipe || !recipeDetailPath) return;
    const decodedPathname = decodeURI(location.pathname);
    const decodedRecipePath = decodeURI(recipeDetailPath);
    if (decodedPathname === decodedRecipePath) return;
    navigate(`${recipeDetailPath}${location.search}`, { replace: true });
  }, [id, location.pathname, location.search, navigate, recipeDetailPath, recipe]);

  const handleEditRatingRequest = (itemToEdit: RecipeRatingItem) => {
    setIsAllRatingsModalOpen(false);
    setIsEditingUserRating(true);
    setRatingDraft(itemToEdit.rating);
    setRatingComment(itemToEdit.content || '');
    setTimeout(() => {
      ratingFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      const textarea = ratingFormRef.current?.querySelector('textarea');
      if (textarea) textarea.focus();
    }, 100);
  };

  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const optionsRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) {
        setIsOptionsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const ingredientCount = useMemo(
    () => recipe?.ingredientItems.filter((item) => item.kind === 'ingredient').length ?? 0,
    [recipe],
  );

  const reactionCounts = useMemo(() => {
    const wow = Math.max(1, Math.round((recipe?.rating ?? 0) * 1.2));
    const love = Math.max(1, Math.round((recipe?.saveCount ?? 0) / 2));
    const clap = Math.max(1, Math.round((recipe?.viewCount ?? 0) / 1000));
    return { wow, love, clap };
  }, [recipe?.rating, recipe?.saveCount, recipe?.viewCount]);

  useEffect(() => {
    if (!id) {
      setLoadError(t('recipe.detail.notFoundError'));
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const fetchRecipeDetail = async () => {
      setIsLoading(true);
      setLoadError('');

      try {
        const response = await getRecipe(id, token || undefined);
        if (cancelled) return;
        setRecipe(mapApiRecipeToView(response));
      } catch (error: any) {
        if (cancelled) return;
        setRecipe(null);
        setLoadError(
          error?.response?.data?.message || error?.message || t('recipe.detail.loadError'),
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void fetchRecipeDetail();
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  useEffect(() => {
    if (!recipeActionId || trackedViewRecipeIdsRef.current[recipeActionId] || !recipe?.isPublic) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled || trackedViewRecipeIdsRef.current[recipeActionId]) return;
      trackedViewRecipeIdsRef.current[recipeActionId] = true;
      try {
        const response = await trackRecipeView(recipeActionId, token || undefined);
        if (cancelled) return;
        if (typeof response?.viewCount === 'number') {
          setRecipe((prev) => (prev ? { ...prev, viewCount: response.viewCount } : prev));
        }
      } catch {
        delete trackedViewRecipeIdsRef.current[recipeActionId];
        // silent - không chặn trải nghiệm xem chi tiết
      }
    }, 1200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [recipeActionId, token, recipe?.isPublic]);

  useEffect(() => {
    setRatingDraft(recipe?.viewerRating ?? 0);
  }, [recipe?.viewerRating]);

  useEffect(() => {
    if (!recipeActionId) return;
    let cancelled = false;
    const fetchRatings = async () => {
      setIsLoadingRatings(true);
      try {
        const response = await listRecipeRatings(recipeActionId, { page: 1, limit: 10, sort: ratingSort }, token || undefined);
        if (!cancelled) {
          setRatings(response.data || []);
          setRatingsPage(1);
          if (response.pagination) {
            setHasMoreRatings(response.pagination.page < response.pagination.totalPages);
          }
        }
      } catch {
        if (!cancelled) setRatings([]);
      } finally {
        if (!cancelled) setIsLoadingRatings(false);
      }
    };
    void fetchRatings();
    return () => {
      cancelled = true;
    };
  }, [recipeActionId, token, ratingSort]);

  useEffect(() => {
    if (!recipeActionId || !token) {
      setIsSaved(false);
      setFavoriteCollectionId('');
      setHasSavedCollections(false);
      return;
    }

    let cancelled = false;

    const syncSavedState = async () => {
      try {
        const response = await listCollections(
          { type: 'recipe', targetType: 'recipe', targetId: recipeActionId },
          token,
        );
        if (cancelled) return;

        const nextState = resolveRecipeSavedState(response);
        setFavoriteCollectionId(nextState.favoriteCollectionId);
        setHasSavedCollections(nextState.hasSavedCollections);
        setIsSaved(nextState.hasSavedCollections);
      } catch {
        // silent
      }
    };

    void syncSavedState();
    return () => {
      cancelled = true;
    };
  }, [recipeActionId, token]);

  const loadRecipeSavedState = async () => {
    if (!recipeActionId || !token) {
      setIsSaved(false);
      setFavoriteCollectionId('');
      setHasSavedCollections(false);
      return null;
    }

    const response = await listCollections(
      { type: 'recipe', targetType: 'recipe', targetId: recipeActionId },
      token,
    );
    const nextState = resolveRecipeSavedState(response);
    setFavoriteCollectionId(nextState.favoriteCollectionId);
    setHasSavedCollections(nextState.hasSavedCollections);
    setIsSaved(nextState.hasSavedCollections);
    return nextState;
  };

  useEffect(() => {
    const route = recipeDetailPath || (id ? `/recipe/${id}` : '/recipe');
    setScreenContext({
      screen: 'recipe_detail',
      route,
      hints: {
        recipeId: recipeActionId || id || '',
        recipeTitle: recipe?.title || '',
        ingredientCount,
        stepCount: recipe?.steps.length || 0,
      },
    });
  }, [id, ingredientCount, recipe, recipeActionId, recipeDetailPath, setScreenContext]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [recipe?.id]);

  const recipeImages = useMemo<ImagePreviewItem[]>(() => {
    if (!recipe) return [];
    const sourceImages =
      recipe.imageUrls.length > 0 ? recipe.imageUrls : recipe.imageUrl ? [recipe.imageUrl] : [];
    return sourceImages.map((url, index) => ({
      id: `recipe-image-${index + 1}`,
      url,
      alt: `${recipe.title} - ${t('recipe.create.imageNumber', { number: index + 1 })}`,
    }));
  }, [recipe, t]);

  const carouselImages = useMemo<CarouselImage[]>(
    () =>
      recipeImages.map((item) => ({
        id: item.id,
        url: item.url,
        alt: item.alt,
      })),
    [recipeImages],
  );

  const safeActiveImageIndex = recipeImages.length
    ? Math.min(activeImageIndex, recipeImages.length - 1)
    : 0;
  const activeRecipeImage = recipeImages[safeActiveImageIndex];

  useEffect(() => {
    if (activeImageIndex < recipeImages.length) return;
    setActiveImageIndex(0);
  }, [activeImageIndex, recipeImages.length]);

  const handleOpenCollectionModal = (targetRecipeId = recipeActionId) => {
    if (!targetRecipeId) return;
    if (!token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('recipe.detail.collection.needLoginMessage'),
      });
      return;
    }

    setCollectionModalRecipeId(targetRecipeId);
    setIsCollectionModalOpen(true);
  };

  const handleCollectionSavedChange = (result: SaveToCollectionModalResult) => {
    const hadSavedCollections = hasSavedCollections;

    setHasSavedCollections(result.saved);
    setIsSaved(
      favoriteCollectionId ? result.collectionIds.includes(favoriteCollectionId) : result.saved,
    );
    setRecipe((prev) => {
      if (!prev) return prev;
      if (result.saveCreated) {
        return { ...prev, saveCount: prev.saveCount + 1 };
      }
      if (!result.saved && hadSavedCollections) {
        return { ...prev, saveCount: Math.max(prev.saveCount - 1, 0) };
      }
      return prev;
    });
    void loadRecipeSavedState();
  };
  const handleCookToday = async () => {
    if (!token) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!recipeActionId) return;

    setIsPinningToMealPlan(true);
    try {
      await pinRecipeToMealPlan(recipeActionId, undefined, token);
      success({
        title: t('recipe.detail.cookTodaySuccessTitle', 'Thành công'),
        message: t('recipe.detail.cookTodaySuccess', 'Đã thêm vào Kế hoạch hôm nay.'),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.cookTodayErrorTitle', 'Lỗi'),
        message: error?.response?.data?.message || t('recipe.detail.cookTodayError', 'Không thể thêm vào Kế hoạch.'),
      });
    } finally {
      setIsPinningToMealPlan(false);
    }
  };

  const handleToggleSave = async () => {
    const targetRecipeId = recipeActionId;
    if (!targetRecipeId) return;
    if (!token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('recipe.detail.needLoginSaveMessage'),
      });
      return;
    }

    if (isSaveActive) {
      handleOpenCollectionModal(targetRecipeId);
      return;
    }

    setIsSaveLoading(true);
    try {
      const currentSavedState = await loadRecipeSavedState();

      if (currentSavedState?.hasSavedCollections) {
        handleOpenCollectionModal(targetRecipeId);
        return;
      }

      const nextFavoriteCollectionId =
        currentSavedState?.favoriteCollectionId || favoriteCollectionId || '';

      if (!nextFavoriteCollectionId) {
        throw new Error('Favorite collection not found');
      }

      const response = await addTargetToCollections(
        {
          targetType: 'recipe',
          targetId: targetRecipeId,
          collectionIds: [nextFavoriteCollectionId],
        },
        token,
      );
      setFavoriteCollectionId(nextFavoriteCollectionId);
      setIsSaved(true);
      setHasSavedCollections(true);
      if (response.saveCreated) {
        setRecipe((prev) => (prev ? { ...prev, saveCount: prev.saveCount + 1 } : prev));
      }

      success({
        title: t('recipe.detail.savedTitle'),
        message: t('recipe.detail.savedMessage'),
      });
    } catch (error: any) {
      if (error?.message !== 'Favorite collection not found') {
        void loadRecipeSavedState();
      }
      showErrorToast({
        title: t('recipe.detail.saveStatusUpdateFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('recipe.detail.tryAgain'),
      });
    } finally {
      setIsSaveLoading(false);
    }
  };

  const handleShare = async () => {
    if (!recipe) return;
    const link = typeof window !== 'undefined' ? window.location.href : '';
    setSharePayload({
      type: 'recipe',
      id: recipeActionId || recipeUrlId,
      title: recipe.title,
      description: recipe.description,
      coverImage: recipe.imageUrl,
      authorName: recipe.authorName,
      url: link,
    });
    setIsShareModalOpen(true);
  };

  const handlePublish = async () => {
    if (!recipeActionId || !token || !recipe) return;
    try {
      setIsPublishing(true);
      await updateRecipe(recipeActionId, { isPublic: true } as any, token);
      setRecipe((prev) => (prev ? { ...prev, isPublic: true } : null));
      setPublishConfirmOpen(false);
      success({ title: t('common.success'), message: t('recipe.detail.publishSuccess') });
    } catch (err: any) {
      showErrorToast({
        title: t('common.error'),
        message: err?.response?.data?.message || err?.message || t('recipe.detail.publishFailed'),
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleRateRecipe = async () => {
    if (!recipeActionId) return;
    if (!token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('recipe.detail.needLoginSaveMessage'),
      });
      return;
    }
    if (isRatingLoading || ratingDraft < 1 || ratingDraft > 5) return;

    setIsRatingLoading(true);
    try {
      const response = await rateRecipe(
        recipeActionId,
        { rating: ratingDraft, content: ratingComment.trim() || undefined },
        token,
      );
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              viewerRating: response.rating,
              rating: Number(response.averageRating || 0),
              ratingCount: Number(response.ratingCount || prev.ratingCount),
            }
          : prev,
      );
      success({
        title: t('recipe.detail.ratings.submittedTitle'),
        message: t('recipe.detail.ratings.submittedMessage'),
      });
      setIsEditingUserRating(false);
      try {
        const ratingsResponse = await listRecipeRatings(recipeActionId, { page: 1, limit: 20 }, token);
        setRatings(ratingsResponse.data || []);
      } catch {
        // silent
      }
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.ratings.errorTitle'),
        message: error?.response?.data?.message || error?.message || t('recipe.detail.tryAgain'),
      });
    } finally {
      setIsRatingLoading(false);
    }
  };

  const handleRemoveRating = async () => {
    if (!recipeActionId || !token || isRatingLoading) return;

    setIsRatingLoading(true);
    try {
      const response = await removeRecipeRating(recipeActionId, token);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              viewerRating: 0,
              rating: Number(response.averageRating ?? prev.rating),
              ratingCount: Number(response.ratingCount ?? prev.ratingCount),
            }
          : prev,
      );
      success({
        title: t('recipe.detail.ratings.deleteRatingTitle'),
        message: t('recipe.detail.ratings.deletedRatingMessage'),
      });
      setRatingDraft(0);
      setRatingComment('');
      try {
        const ratingsResponse = await listRecipeRatings(recipeActionId, { page: 1, limit: 20 }, token);
        setRatings(ratingsResponse.data || []);
      } catch {
        // silent
      }
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.ratings.errorTitle'),
        message: error?.response?.data?.message || error?.message || t('recipe.detail.tryAgain'),
      });
    } finally {
      setIsRatingLoading(false);
    }
  };

  const handleToggleLike = async (ratingId: string) => {
    if (!recipeActionId || !token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('recipe.detail.needLoginSaveMessage'),
      });
      return;
    }
    if (likingRatingIds.includes(ratingId)) return;

    setLikingRatingIds((prev) => [...prev, ratingId]);
    try {
      const res = await toggleRecipeRatingLike(recipeActionId, ratingId, token);
      setRatings((prev) =>
        prev.map((r) => {
          if (r._id === ratingId) {
            return { ...r, liked: res.liked, likeCount: res.likeCount };
          }
          if (r.replies && r.replies.some((rep) => rep._id === ratingId)) {
            return {
              ...r,
              replies: r.replies.map((rep) =>
                rep._id === ratingId ? { ...rep, liked: res.liked, likeCount: res.likeCount } : rep
              ),
            };
          }
          return r;
        }),
      );
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.ratings.errorTitle'),
        message: error?.response?.data?.message || t('recipe.detail.ratings.errorLike'),
      });
    } finally {
      setLikingRatingIds((prev) => prev.filter((rId) => rId !== ratingId));
    }
  };

  const handleReply = async (rootRatingId: string, targetRatingId: string) => {
    if (!recipeActionId || !token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('recipe.detail.needLoginSaveMessage'),
      });
      return;
    }
    const content = replyDraftByRating[rootRatingId]?.trim();
    if (!content) return;
    if (replyingRatingIds.includes(rootRatingId)) return;

    setReplyingRatingIds((prev) => [...prev, rootRatingId]);
    try {
      await createRecipeRatingReply(recipeActionId, targetRatingId, content, token);
      success({
        title: t('recipe.detail.ratings.replySentTitle'),
        message: t('recipe.detail.ratings.replySentMessage'),
      });
      setReplyDraftByRating((prev) => ({ ...prev, [rootRatingId]: '' }));
      setOpenReplyBoxRatingId('');
      try {
        const ratingsResponse = await listRecipeRatings(recipeActionId, { page: 1, limit: 20 }, token);
        setRatings(ratingsResponse.data || []);
      } catch {
        // silent
      }
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.ratings.errorTitle'),
        message: error?.response?.data?.message || t('recipe.detail.ratings.errorReply'),
      });
    } finally {
      setReplyingRatingIds((prev) => prev.filter((rId) => rId !== rootRatingId));
    }
  };

  const handleDeleteReply = async (ratingId: string, replyId: string) => {
    if (!recipeActionId || !token) return;
    if (!window.confirm(t('recipe.detail.ratings.deleteReplyConfirm'))) return;

    try {
      await removeRecipeRatingReply(recipeActionId, ratingId, replyId, token);
      setRatings((prev) =>
        prev.map((r) =>
          r._id === ratingId
            ? { ...r, replies: r.replies?.filter((rep) => rep._id !== replyId) }
            : r,
        ),
      );
      success({
        title: t('recipe.detail.ratings.deletedTitle'),
        message: t('recipe.detail.ratings.deletedReplyMessage'),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.ratings.errorTitle'),
        message: error?.response?.data?.message || t('recipe.detail.ratings.errorDeleteReply'),
      });
    }
  };

  const handleEditReply = async (ratingId: string, replyId: string, content: string) => {
    if (!recipeActionId || !token) throw new Error('Missing token');
    try {
      const updatedReply = await updateRecipeRatingReply(recipeActionId, ratingId, replyId, content, token);
      setRatings((prev) =>
        prev.map((r) =>
          r._id === ratingId
            ? {
                ...r,
                replies: r.replies?.map((rep) =>
                  rep._id === replyId ? { ...rep, content: updatedReply.content } : rep,
                ),
              }
            : r,
        ),
      );
      success({
        title: t('recipe.detail.ratings.editReplySuccessTitle'),
        message: t('recipe.detail.ratings.editReplySuccess'),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('recipe.detail.ratings.errorTitle'),
        message: error?.response?.data?.message || t('recipe.detail.ratings.errorEditReply'),
      });
      throw error;
    }
  };

  if (isLoading) {
    return (
      <div className="grid gap-4">
        <BackButton fallbackTo="/?tab=recipes" />
        <RecipeDetailSkeleton />
      </div>
    );
  }

  if (!recipe || loadError) {
    return (
      <div className="grid gap-4">
        <BackButton fallbackTo="/?tab=recipes" />
        <section className="rounded-[22px] border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-5 py-6 text-red-700 dark:text-red-400 shadow-app">
          <div className="text-[20px] font-bold">{t('recipe.detail.loadRecipeFailedTitle')}</div>
          <div className="mt-1 text-[14px]">
            {loadError || t('recipe.detail.recipeMissingOrDeleted')}
          </div>
        </section>
      </div>
    );
  }

  const userRatingItem = ratings.find(
    (r) => r.userId?._id === user?.id || r.userId?.uid === user?.id,
  );
  const hasRated = (recipe?.viewerRating || 0) > 0 || !!userRatingItem;
  const currentUserIds = [toNonEmptyString(user?.id), toNonEmptyString(user?.uid)].filter(Boolean);
  const authorIds = [recipe.authorId, recipe.authorUid].filter(Boolean);
  const isRecipeOwner = currentUserIds.some((currentId) => authorIds.includes(currentId));
  const authorProfileId = recipe.authorId || recipe.authorUid;
  const authorProfileHref = getProfilePath({
    username: recipe.authorUsername,
    _id: authorProfileId,
  });
  const authorAvatarName = authorProfileId
    ? `${recipe.authorName}|${authorProfileId}`
    : recipe.authorName || recipe.authorUsername;
  const authorAvatar = (
    <PremiumAvatarFrame
      isPremium={recipe.premium?.isActive}
      className="relative inline-flex h-11 w-11 shrink-0 rounded-full"
    >
      <UserAvatar
        src={recipe.authorAvatar}
        name={authorAvatarName}
        size="lg"
        className="border border-line"
      />
    </PremiumAvatarFrame>
  );
  const isSaveActive = isSaved || hasSavedCollections;

  const actionBtnClass =
    'inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-line bg-white dark:bg-surface px-4 text-[14px] font-semibold text-ink transition hover:bg-soft active:scale-[0.98]';

  return (
    <div className="grid gap-4">
      <BackButton fallbackTo="/?tab=recipes" />
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-app">
        <div className="grid gap-5 px-4 py-5 sm:px-6">
          <section className="grid items-stretch gap-5 xl:grid-cols-[480px_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[480px] self-start">
            <CooKinkImageCarousel
              images={carouselImages}
              aspectRatio="recipe"
              currentIndex={safeActiveImageIndex}
              onIndexChange={setActiveImageIndex}
              onImageClick={() => setIsImagePreviewOpen(true)}
            />
          </div>

          <div className="flex h-full flex-col">
            <h1 className="text-[34px] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink max-[1300px]:text-[24px] max-[900px]:text-[25px]">
              {recipe.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-[14px] text-muted">
              {recipe.isPublic && (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f0ff] dark:bg-[#8670ff]/15 px-3 py-1 font-semibold text-[#8670ff] dark:text-[#a18aff]">
                    <Star size={14} className="fill-current" />
                    {recipe.rating.toFixed(1)}
                  </span>
                  <span>•</span>
                  <span>
                    {t('recipe.detail.viewsCount', {
                      count: formatCompactNumber(Math.max(recipe.viewCount, 0)),
                    })}
                  </span>
                  <span>•</span>
                </>
              )}
              {recipe.isPublic ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f4ea] dark:bg-[#34a853]/15 px-3 py-1 font-semibold text-[#1e8e3e] dark:text-[#81c995]">
                  <Globe size={14} />
                  {t('recipe.detail.status.published')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fce8e6] dark:bg-[#ea4335]/15 px-3 py-1 font-semibold text-[#d93025] dark:text-[#f28b82]">
                  <Lock size={14} />
                  {t('recipe.detail.status.draft')}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-center gap-3">
              {authorProfileHref ? (
                <Link
                  to={authorProfileHref}
                  className="shrink-0"
                  aria-label={t('recipe.detail.viewAuthorProfileAria', { name: recipe.authorName })}
                >
                  {authorAvatar}
                </Link>
              ) : (
                authorAvatar
              )}
              <div className="min-w-0 flex flex-col">
                {authorProfileHref ? (
                  <Link
                    to={authorProfileHref}
                    className="block truncate text-[20px] font-bold text-ink hover:underline decoration-1 underline-offset-2 max-[1200px]:text-[17px]"
                  >
                    {recipe.authorName}
                  </Link>
                ) : (
                  <div className="truncate text-[20px] font-bold text-ink max-[1200px]:text-[17px]">
                    {recipe.authorName}
                  </div>
                )}
                {recipe.authorUsername && recipe.authorUsername !== recipe.authorName ? (
                  authorProfileHref ? (
                    <Link
                      to={authorProfileHref}
                      className="mt-0.5 block truncate text-[15px] text-muted hover:underline decoration-1 underline-offset-2 max-[1200px]:text-[13px]"
                    >
                      {recipe.authorUsername}
                    </Link>
                  ) : (
                    <div className="mt-0.5 truncate text-[15px] text-muted max-[1200px]:text-[13px]">
                      {recipe.authorUsername}
                    </div>
                  )
                ) : null}
              </div>
            </div>

            <p className="mt-4 text-[15px] leading-[1.58] text-ink max-[1200px]:text-[15px]">
              {(() => {
                const text = recipe.description || '';
                if (!text) return null;
                const parts = text.split(/(#[\p{L}\p{N}_]+)/gu);

                return parts.map((part, index) => {
                  if (part.startsWith('#')) {
                    return (
                      <span
                        key={index}
                        className="inline-flex rounded-full bg-violet-50 px-2.5 py-0.5 text-[18px] font-semibold text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 max-[1200px]:text-[15px]"
                      >
                        {part}
                      </span>
                    );
                  }
                  return (
                    <span key={index} style={{ whiteSpace: 'pre-wrap' }}>
                      {part}
                    </span>
                  );
                });
              })()}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {recipe.shortId && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(recipe.shortId || recipe.id || '');
                    success({
                      title: t('recipe.detail.copyShortIdSuccess', 'Đã sao chép mã công thức'),
                    });
                  }}
                  className="cursor-pointer inline-flex items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f9fafb] hover:bg-gray-100 transition px-3 py-1.5 text-[13px] font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-300"
                  title={t('recipe.detail.clickToCopy', 'Nhấn để sao chép')}
                >
                  <span className="opacity-70 mr-1">
                    {t('recipe.detail.shortId', 'Mã công thức:')}
                  </span>
                  <span className="font-bold tracking-wide flex items-center gap-2">
                    {recipe.shortId} <Copy size={15} />
                  </span>
                </button>
              )}
            </div>

            <div className="mt-auto pt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCookToday}
                disabled={isPinningToMealPlan}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-[#fed7aa] bg-[#fff7ed] px-4 text-[14px] font-semibold text-[#c2410c] transition hover:bg-[#ffedd5] active:scale-[0.98] dark:border-orange-500/35 dark:bg-orange-500/10 dark:text-orange-400 dark:hover:bg-orange-500/20"
              >
                {isPinningToMealPlan ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CalendarCheck size={16} />
                )}
                {t('recipe.detail.cookToday', 'Nấu hôm nay')}
              </button>
              <button
                type="button"
                onClick={handleToggleSave}
                disabled={isSaveLoading}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border px-4 text-[14px] font-semibold transition active:scale-[0.98] ${
                  isSaveActive
                    ? 'border-[#fca5a5] bg-[#fef2f2] text-[#ef4444] dark:border-red-500/50 dark:bg-red-500/10 dark:text-red-400'
                    : 'border-line bg-white dark:bg-surface text-ink hover:bg-soft'
                }`}
              >
                {isSaveLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Heart size={16} className={isSaveActive ? 'fill-current' : ''} />
                )}
                {isSaveActive ? t('recipe.detail.saved') : t('recipe.detail.save')}
              </button>
              <button
                type="button"
                onClick={() => handleOpenCollectionModal()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-[#b7d4c4] bg-[#f0fbf5] px-4 text-[14px] font-semibold text-[#16784d] transition hover:bg-[#e2f7eb] active:scale-[0.98] dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                <FolderPlus size={16} />
                {t('recipe.detail.addToCollection')}
              </button>
              {isRecipeOwner ? (
                <button
                  type="button"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-[#d9cdfd] dark:border-[#a18aff]/35 bg-[#f3eeff] dark:bg-[#a18aff]/15 px-4 text-[14px] font-semibold text-[#6550d9] dark:text-[#bca4ff] transition hover:bg-[#ece4ff] dark:hover:bg-[#a18aff]/25 active:scale-[0.98]"
                  onClick={() => navigate(`/recipes/${recipeActionId}/edit`)}
                >
                  <Pencil size={16} />
                  {t('recipe.detail.editRecipe')}
                </button>
              ) : null}
              {!recipe.isPublic && isRecipeOwner ? (
                <Button
                  type="button"
                  variant="primary"
                  disabled={isPublishing}
                  className="!h-11 !rounded-[12px] !px-4 !text-[14px]"
                  onClick={() => setPublishConfirmOpen(true)}
                >
                  {isPublishing ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Globe size={16} />
                  )}
                  {t('recipe.detail.publishNow')}
                </Button>
              ) : null}
              <div className="relative" ref={optionsRef}>
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-line bg-white dark:bg-surface text-ink transition hover:bg-soft"
                  onClick={() => setIsOptionsOpen((prev) => !prev)}
                  aria-label={t('recipe.detail.moreOptionsTitle')}
                >
                  <Ellipsis size={18} />
                </button>

                {isOptionsOpen && (
                  <div className="absolute right-0 top-full z-10 mt-2 w-48 overflow-hidden rounded-[14px] border border-line bg-surface py-1 shadow-lg">
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] font-medium text-ink transition hover:bg-soft"
                      onClick={() => {
                        setIsOptionsOpen(false);
                        void handleShare();
                      }}
                    >
                      <Share2 size={16} className="text-muted" />
                      {t('recipe.detail.share')}
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] font-medium text-ink transition hover:bg-soft"
                      onClick={() => {
                        setIsOptionsOpen(false);
                        if (typeof window !== 'undefined') window.print();
                      }}
                    >
                      <Printer size={16} className="text-muted" />
                      {t('recipe.detail.print')}
                    </button>
                    {!isRecipeOwner && (
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] font-medium text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                        onClick={() => {
                          setIsOptionsOpen(false);
                          setReportModalOpen(true);
                        }}
                      >
                        <Flag size={16} className="text-red-500" />
                        {t('recipe.detail.report')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-7 border-t border-line pt-4 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-24">
          <aside>
            <h2 className="text-[24px] font-bold tracking-[-0.025em] text-ink max-[1200px]:text-[24px]">
              {t('recipe.detail.ingredients')}
            </h2>
            <div className="mt-2 inline-flex items-center gap-2 text-[16px] font-semibold text-ink/90 max-[1200px]:text-[15px]">
              <Users size={16} />
              {recipe.servingsText}
            </div>

            {recipe.ingredientItems.length === 0 ? (
              <div className="mt-4 rounded-[14px] border border-dashed border-line bg-soft px-4 py-5 text-[14px] text-muted">
                {t('recipe.detail.noIngredientsInfo')}
              </div>
            ) : (
              <div className="mt-4">
                {recipe.ingredientItems.map((item) => {
                  if (item.kind === 'section') {
                    return (
                      <div
                        key={item.id}
                        className="pb-3 pt-5 text-[18px] font-bold text-ink first:pt-0"
                      >
                        {item.text}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="border-b border-dashed border-line py-2.5 text-[16px] leading-[1.5] text-ink max-[1200px]:text-[15px]"
                    >
                      {item.amountText && item.ingredientName ? (
                        <>
                          <strong>{item.amountText}</strong> {item.ingredientName}
                        </>
                      ) : (
                        item.text
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </aside>

          <div>
            <h2 className="text-[24px] font-bold tracking-[-0.025em] text-ink max-[1200px]:text-[24px]">
              {t('recipe.detail.cookingInstructions')}
            </h2>
            <div className="mt-2 inline-flex items-center gap-2 text-[16px] font-semibold text-ink/90 max-[1200px]:text-[15px]">
              <Clock3 size={16} />
              {recipe.cookTimeText}
            </div>

            {recipe.steps.length === 0 ? (
              <div className="mt-4 rounded-[14px] border border-dashed border-line bg-soft px-4 py-5 text-[14px] text-muted">
                {t('recipe.detail.noStepsInfo')}
              </div>
            ) : (
              <div className="mt-4 grid gap-3">
                {recipe.steps.map((step) => (
                  <div key={step.id} className="rounded-[12px] px-1 py-1 text-left">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4b4f57] dark:bg-white text-[14px] font-bold text-white dark:text-[#111111]">
                        {step.order}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] leading-[1.55] text-ink max-[1200px]:text-[15px]">
                          {step.description}
                        </p>
                        {step.stepImages && step.stepImages.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {step.stepImages.map((url, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() =>
                                  setPreviewStepImage({ url, allImages: step.stepImages || [] })
                                }
                                className="block aspect-[4/3] w-full max-w-[260px] rounded-[12px] border border-line focus:outline-none focus-visible:ring-2 focus-visible:ring-primary max-[1200px]:max-w-full"
                              >
                                <img
                                  src={dishImageSrc(url, cloudinaryPresets.step)}
                                  alt={`${step.title} - ${i + 1}`}
                                  className="h-full w-full rounded-[12px] object-cover"
                                  onError={handleDishImageError}
                                />
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {recipe.notes ? (
              <section className="mt-6 border-t border-line pt-5">
                <h3 className="text-[24px] font-bold tracking-[-0.02em] text-ink">
                  {t('recipe.detail.notes')}
                </h3>
                <p className="mt-2 text-[16px] leading-[1.65] text-ink/90 max-[1200px]:text-[15px]">
                  {recipe.notes}
                </p>
              </section>
            ) : null}
          </div>
        </section>

        {recipe.isPublic && (
          <>
            <section className="mx-auto mt-8 max-w-[1200px] border-t border-line pt-8 pb-6">
              <div className="text-center">
                <h2 className="text-[24px] font-bold text-[#292f4c] dark:text-[#e4e6eb]">
                  {t('recipe.detail.ratings.customerReviews')}
                </h2>

                <div className="mt-4 flex w-max mx-auto items-center justify-center gap-4 rounded-[100px] bg-[#f8f9fa] dark:bg-soft py-2.5 px-6">
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= Math.round(recipe.rating);
                      return (
                        <Star
                          key={star}
                          size={24}
                          className={
                            filled
                              ? 'fill-[#8670ff] text-[#8670ff] dark:fill-[#a18aff] dark:text-[#a18aff]'
                              : 'fill-[#e5e7eb] text-[#e5e7eb] dark:fill-[#3e4042] dark:text-[#3e4042]'
                          }
                        />
                      );
                    })}
                  </div>
                  <div className="text-[16px] font-semibold text-[#292f4c] dark:text-[#e4e6eb]">
                    {recipe.rating.toFixed(1)} <span className="font-normal text-muted">/ 5</span>
                  </div>
                </div>

                <p className="mt-3 text-[14px] text-muted">
                  {recipe.ratingCount} {t('recipe.detail.ratings.customerRatings')}
                </p>
              </div>
            </section>

            <section className="grid gap-4 border-t border-line pt-5 xl:grid-cols-[minmax(320px,0.44fr)_minmax(0,0.56fr)]">
              {hasRated && !isEditingUserRating ? (
                <div>
                  <div className="rounded-[20px] border border-line bg-white dark:bg-surface p-5 shadow-sm text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e5ddff] text-[#8670ff] dark:bg-[#d4ccf5] dark:text-[#a18aff] mb-3">
                      <Star size={28} className="fill-current" />
                    </div>
                    <h3 className="text-[20px] font-bold text-ink">
                      {t('recipe.detail.ratings.thankYouTitle')}
                    </h3>
                    <p className="mt-2 text-[14px] text-muted">
                      {t('recipe.detail.ratings.thankYouSubtitle')}
                    </p>
                  </div>
                  {userRatingItem && (
                    <div className="mt-4">
                      <RecipeRatingItemCard
                        item={userRatingItem}
                        user={user}
                        recipeAuthorId={recipe.authorId || recipe.authorUid}
                        likingRatingIds={likingRatingIds}
                        replyingRatingIds={replyingRatingIds}
                        openReplyBoxRatingId={openReplyBoxRatingId}
                        replyDraft={replyDraftByRating[userRatingItem._id] || ''}
                        onSetReplyDraft={(val) =>
                          setReplyDraftByRating((prev) => ({ ...prev, [userRatingItem._id]: val }))
                        }
                        onToggleLike={handleToggleLike}
                        onToggleReplyBox={(ratingId) =>
                          setOpenReplyBoxRatingId(openReplyBoxRatingId === ratingId ? '' : ratingId)
                        }
                        onReply={handleReply}
                        onRemoveRating={handleRemoveRating}
                        onRemoveReply={handleDeleteReply}
                        onEditReply={handleEditReply}
                        onEditRatingRequest={() => handleEditRatingRequest(userRatingItem)}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="rounded-[20px] border border-line bg-white dark:bg-surface p-5 shadow-sm"
                  ref={ratingFormRef}
                >
                  <h3 className="text-[20px] font-bold text-ink">
                    {t('recipe.detail.ratings.title')}
                  </h3>
                  <p className="mt-2 text-[14px] text-muted">
                    {t('recipe.detail.ratings.subtitle')}
                  </p>

                  <div className="mt-6 flex items-center gap-4">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= ratingDraft;
                      return (
                        <button
                          key={star}
                          type="button"
                          disabled={isRatingLoading}
                          onClick={() => setRatingDraft(star)}
                          className="inline-flex transition disabled:cursor-not-allowed disabled:opacity-70"
                          aria-label={t('recipe.detail.ratings.chooseStar', { count: star })}
                        >
                          <Star
                            size={36}
                            strokeWidth={1.5}
                            className={
                              filled
                                ? 'fill-[#8670ff] text-[#8670ff] dark:fill-[#a18aff] dark:text-[#a18aff]'
                                : 'text-[#a1a1aa] dark:text-[#6d6f7b] hover:text-[#8670ff] dark:hover:text-[#a18aff] hover:scale-110 transition-transform'
                            }
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6">
                    <textarea
                      value={ratingComment}
                      onChange={(event) => setRatingComment(event.target.value)}
                      placeholder={t('recipe.detail.ratings.placeholder')}
                      className="w-full resize-y rounded-[12px] border border-line bg-white dark:bg-surface px-4 py-3 text-[14px] text-ink outline-none transition focus:border-[#622af2] dark:focus:border-[#8670ff] focus:ring-1 focus:ring-[#622af2] dark:focus:ring-[#8670ff]"
                      rows={4}
                      maxLength={300}
                    />
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={isRatingLoading}
                      onClick={() => {
                        setRatingDraft(recipe?.viewerRating || 0);
                        setRatingComment('');
                        if (isEditingUserRating) setIsEditingUserRating(false);
                      }}
                      className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line bg-white dark:bg-surface px-4 text-[15px] font-bold text-ink transition hover:bg-soft disabled:opacity-60"
                    >
                      {t('recipe.detail.ratings.cancel')}
                    </button>

                    <button
                      type="button"
                      disabled={isRatingLoading || ratingDraft < 1}
                      onClick={() => void handleRateRecipe()}
                      className="inline-flex h-12 items-center justify-center rounded-[10px] bg-[#622af2] dark:bg-[#8670ff] px-4 text-[15px] font-bold text-white transition hover:bg-[#5021c7] dark:hover:bg-[#7252ff] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isRatingLoading ? <Loader2 size={16} className="mr-2 animate-spin" /> : null}
                      {t('recipe.detail.ratings.submit')}
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-[14px] border border-line bg-white dark:bg-surface p-3">
                <div className="flex items-center justify-between px-1 pb-2">
                  <h3 className="text-[18px] font-bold text-ink">
                    {t('recipe.detail.ratings.userRatingsTitle')}
                  </h3>
                  {ratings.length > 2 && (
                    <button
                      onClick={() => setIsAllRatingsModalOpen(true)}
                      className="text-[14px] font-medium text-[#622af2] dark:text-[#8670ff] hover:underline"
                    >
                      {t('recipe.detail.ratings.viewAll', 'Xem tất cả')}
                    </button>
                  )}
                </div>
                <div className="max-h-[420px] space-y-3 overflow-auto pr-1">
                  {isLoadingRatings ? (
                    <div className="space-y-3">
                      {[...Array(2)].map((_, i) => (
                        <RatingSkeleton key={i} />
                      ))}
                    </div>
                  ) : topRatings.length === 0 ? (
                    <div className="rounded-[10px] border border-dashed border-line bg-soft px-3 py-4 text-[14px] text-muted">
                      {t('recipe.detail.ratings.noRatings')}
                    </div>
                  ) : (
                    topRatings.map((item) => (
                      <RecipeRatingItemCard
                        key={item._id}
                        item={item}
                        user={user}
                        recipeAuthorId={recipe.authorId || recipe.authorUid}
                        likingRatingIds={likingRatingIds}
                        replyingRatingIds={replyingRatingIds}
                        openReplyBoxRatingId={openReplyBoxRatingId}
                        replyDraft={replyDraftByRating[item._id] || ''}
                        onSetReplyDraft={(val) =>
                          setReplyDraftByRating((prev) => ({ ...prev, [item._id]: val }))
                        }
                        onToggleLike={handleToggleLike}
                        onToggleReplyBox={(ratingId) =>
                          setOpenReplyBoxRatingId(openReplyBoxRatingId === ratingId ? '' : ratingId)
                        }
                        onReply={handleReply}
                        onRemoveRating={handleRemoveRating}
                        onRemoveReply={handleDeleteReply}
                        onEditReply={handleEditReply}
                        onEditRatingRequest={() => handleEditRatingRequest(item)}
                      />
                    ))
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
      {/* Modals */}
      <SaveToCollectionModal
        open={isCollectionModalOpen && Boolean(collectionModalRecipeId)}
        onClose={() => setIsCollectionModalOpen(false)}
        targetId={collectionModalRecipeId}
        targetType="recipe"
        onSavedChange={handleCollectionSavedChange}
      />
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />
      <ImagePreviewModal
        imageUrl={isImagePreviewOpen ? activeRecipeImage?.url || recipe.imageUrl : null}
        images={recipeImages}
        activeImageId={activeRecipeImage?.id}
        onImageChange={(_, index) => setActiveImageIndex(index)}
        showThumbnails
        imageAlt={recipe.title}
        onClose={() => setIsImagePreviewOpen(false)}
      />
      {previewStepImage && (
        <ImagePreviewModal
          imageUrl={previewStepImage.url}
          images={previewStepImage.allImages.map((url, i) => ({ id: `step-img-${i}`, url }))}
          activeImageId={`step-img-${previewStepImage.allImages.indexOf(previewStepImage.url)}`}
          showThumbnails={previewStepImage.allImages.length > 1}
          imageAlt={t('recipe.create.previewImageAlt')}
          onClose={() => setPreviewStepImage(null)}
        />
      )}
      <ReportContentModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        reportTargetId={recipeActionId}
        reportTargetType="recipe"
      />
      <ConfirmDialog
        open={publishConfirmOpen}
        icon={<Sparkles size={20} />}
        title={t('recipe.detail.publishConfirmTitle')}
        description={t('recipe.detail.publishConfirmDescription')}
        confirmLabel={t('recipe.detail.publishNow')}
        variant="primary"
        isLoading={isPublishing}
        onConfirm={() => void handlePublish()}
        onCancel={() => setPublishConfirmOpen(false)}
      />

      {/* All Ratings Modal */}
      {isAllRatingsModalOpen && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-900/40 p-4 backdrop-blur-sm transition-opacity dark:bg-slate-900/60"
          onMouseDown={() => setIsAllRatingsModalOpen(false)}
          role="presentation"
        >
          <div
            className="relative mt-[80px] flex w-full max-w-2xl flex-col h-[85vh] overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-surface"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-[20px] font-bold text-ink">
                {t('recipe.detail.ratings.allRatingsTitle', 'Tất cả đánh giá')}
              </h2>
              <button
                onClick={() => setIsAllRatingsModalOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-soft hover:text-ink transition-colors"
                aria-label={t('recipe.detail.ratings.closeAllRatingsAria', 'Đóng')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex items-center justify-between px-6 py-3 border-b border-line/50 bg-soft/10">
              <span className="text-[14px] font-medium text-muted">
                {t('recipe.detail.ratings.filterBy', 'Sắp xếp theo:')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRatingSort('popular')}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition ${
                    ratingSort === 'popular'
                      ? 'bg-ink text-white dark:bg-white dark:text-ink'
                      : 'bg-soft text-muted hover:text-ink'
                  }`}
                >
                  {t('recipe.detail.ratings.sortPopular', 'Nổi bật')}
                </button>
                <button
                  onClick={() => setRatingSort('newest')}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition ${
                    ratingSort === 'newest'
                      ? 'bg-ink text-white dark:bg-white dark:text-ink'
                      : 'bg-soft text-muted hover:text-ink'
                  }`}
                >
                  {t('recipe.detail.ratings.sortNewest', 'Mới nhất')}
                </button>
                <button
                  onClick={() => setRatingSort('oldest')}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition ${
                    ratingSort === 'oldest'
                      ? 'bg-ink text-white dark:bg-white dark:text-ink'
                      : 'bg-soft text-muted hover:text-ink'
                  }`}
                >
                  {t('recipe.detail.ratings.sortOldest', 'Cũ nhất')}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {recipe && (
                <div className="mb-6 flex flex-col items-center justify-center rounded-2xl bg-soft/50 py-4 dark:bg-soft/20">
                  <div className="text-[36px] font-bold text-ink leading-none">
                    {recipe.rating.toFixed(1)}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={20}
                        className={
                          star <= Math.round(recipe.rating)
                            ? 'fill-[#8670ff] text-[#8670ff] dark:fill-[#a18aff] dark:text-[#a18aff]'
                            : 'fill-[#e5e7eb] text-[#e5e7eb] dark:fill-[#3e4042] dark:text-[#3e4042]'
                        }
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 text-[14px] text-muted">
                    {recipe.ratingCount} {t('recipe.detail.ratings.customerRatings')}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {ratings.map((item) => (
                  <RecipeRatingItemCard
                    key={item._id}
                    item={item}
                    user={user}
                    likingRatingIds={likingRatingIds}
                    replyingRatingIds={replyingRatingIds}
                    openReplyBoxRatingId={openReplyBoxRatingId}
                    replyDraft={replyDraftByRating[item._id] || ''}
                    onSetReplyDraft={(val) =>
                      setReplyDraftByRating((prev) => ({ ...prev, [item._id]: val }))
                    }
                    onToggleLike={handleToggleLike}
                    onToggleReplyBox={(ratingId) =>
                      setOpenReplyBoxRatingId(openReplyBoxRatingId === ratingId ? '' : ratingId)
                    }
                    onReply={handleReply}
                    onRemoveRating={handleRemoveRating}
                    onRemoveReply={handleDeleteReply}
                    onEditReply={handleEditReply}
                    onEditRatingRequest={() => handleEditRatingRequest(item)}
                  />
                ))}

                {hasMoreRatings && (
                  <div className="pt-4 text-center">
                    <button
                      onClick={() => void handleLoadMoreRatings()}
                      disabled={isLoadingMoreRatings}
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-soft px-5 text-[14px] font-semibold text-ink transition hover:bg-soft/80 disabled:opacity-50"
                    >
                      {isLoadingMoreRatings ? (
                        <Loader2 size={16} className="mr-2 animate-spin" />
                      ) : null}
                      {t('recipe.detail.ratings.loadMore', 'Xem thêm')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
