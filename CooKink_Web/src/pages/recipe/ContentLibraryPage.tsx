import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, MessageCircle, Search, Share2, ThumbsUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import Button from '../../components/ui/Button';
import RecipeCard from '../../components/recipe/RecipeCard';
import { useAIChat } from '../../context/AIChatContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { listPosts, type PostItem } from '../../services/posts';
import { listRecipes, type RecipeIngredientItem, type RecipeListItem } from '../../services/recipes';
import { listSaves, type SaveItem } from '../../services/saves';
import { toDisplayUsername } from '../../services/userService';
import i18n from '../../i18n';
import { resolveRecipeSavedState, type RecipeSavedState } from '../../utils/recipeCollections';
import { getRecipeDetailPath, getRecipeObjectId } from '../../utils/recipeIdentity';
import { isPopularRecipe } from '../../utils/recipePopularity';

type ContentTabKey = 'recipes' | 'posts' | 'saved-recipes' | 'saved-posts';

const TABS: Array<{ key: ContentTabKey; label: string }> = [
  { key: 'recipes', label: i18n.t('library.tab.myRecipes') },
  { key: 'posts', label: i18n.t('library.tab.myPosts') },
  { key: 'saved-recipes', label: i18n.t('library.tab.savedRecipes') },
  { key: 'saved-posts', label: i18n.t('library.tab.savedPosts') },
];

const TAB_LABEL: Record<ContentTabKey, string> = {
  recipes: i18n.t('library.tab.myRecipes'),
  posts: i18n.t('library.tab.myPosts'),
  'saved-recipes': i18n.t('library.tab.savedRecipesFull'),
  'saved-posts': i18n.t('library.tab.savedPostsFull'),
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const collectIngredients = (items: RecipeIngredientItem[] | undefined, tags: string[] | undefined) => {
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
    return Array.from(new Set(tags.map((item) => toNonEmptyString(item)).filter(Boolean))).slice(0, 6);
  }

  return [i18n.t('library.defaultIngredient')];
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

const mapRecipeToRecipeCard = (recipe: RecipeListItem) => {
  const recipeId = getRecipeObjectId(recipe);
  const title = toNonEmptyString(recipe.title) || i18n.t('library.newRecipe');
  const description =
    toNonEmptyString(recipe.description) || i18n.t('library.sharedByCommunity');
  const imageUrl =
    toNonEmptyString(recipe.coverImageUrl) ||
    (Array.isArray(recipe.images) ? toNonEmptyString(recipe.images[0]) : '');
  const servingsValue = toFiniteNumber(recipe.servings, NaN);
  const servingsText = toNonEmptyString((recipe as { servingsText?: unknown }).servingsText);
  const displayServings = Number.isFinite(servingsValue) ? String(servingsValue) : servingsText || '';
  const cookTimeMin = toFiniteNumber(recipe.cookTimeMin, NaN);
  const cookTimeText = toNonEmptyString(recipe.cookTime);
  const displayTime =
    Number.isFinite(cookTimeMin) && cookTimeMin > 0
      ? Math.round(cookTimeMin)
      : cookTimeText || null;
  const likes = toFiniteNumber(recipe.saveCount);
  const views = toFiniteNumber(recipe.viewCount ?? recipe.views);
  const rating = toFiniteNumber(recipe.averageRating ?? recipe.rating, 0);
  const ratingCount = toFiniteNumber(recipe.ratingCount);
  const category = extractCategory(recipe.tags);
  const ingredients = collectIngredients(recipe.ingredientItems, recipe.tags);
  const recipeAuthor = recipe.authorId || recipe.author || recipe.user || recipe.userId;
  const authorName =
    toNonEmptyString(recipeAuthor?.displayName || recipeAuthor?.name) ||
    toNonEmptyString(recipe.authorName) ||
    i18n.t('library.userFallbackName');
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
    id: recipeId,
    recipeId,
    to: getRecipeDetailPath(recipe) || `/recipe/${recipeId}`,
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
    ratingCount,
    ingredients,
    cookTime: cookTimeText || undefined,
    servings: displayServings || undefined,
    isPublic: recipe.isPublic !== false,
    authorName,
    authorId,
    authorAvatarUrl,
    createdAt,
    isPopular: isPopularRecipe(recipe),
  };
};

const extractPostAuthor = (authorField: unknown) => {
  if (!authorField || typeof authorField !== 'object') {
    return { name: i18n.t('library.userFallbackName'), handle: toDisplayUsername('', '') };
  }

  const author = authorField as {
    _id?: string;
    id?: string;
    uid?: string;
    displayName?: string;
    name?: string;
    username?: string;
  };
  const uid = toNonEmptyString(author.uid || author._id || author.id);
  const name = toNonEmptyString(author.displayName || author.name) || i18n.t('library.userFallbackName');
  const handle = toDisplayUsername(author.username, uid);

  return { name, handle };
};

const mapSaveTargetsToRecipes = (items: SaveItem[]) =>
  items
    .map((item) => item.target)
    .filter((target): target is RecipeListItem => Boolean(target && typeof target === 'object'));

const mapSaveTargetsToPosts = (items: SaveItem[]) =>
  items
    .map((item) => item.target)
    .filter((target): target is PostItem => Boolean(target && typeof target === 'object'));

export default function ContentLibraryPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { setScreenContext } = useAIChat();
  const { token, isAuthenticated } = useAuth();
  const {
    warning,
    success,
    error: showErrorToast,
  } = useToast();
  const rawTab = params.get('tab');
  const tabKey: ContentTabKey = TABS.some((tab) => tab.key === rawTab)
    ? (rawTab as ContentTabKey)
    : 'recipes';

  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [recipes, setRecipes] = useState<RecipeListItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [recipeSavedStateById, setRecipeSavedStateById] = useState<
    Record<string, RecipeSavedState>
  >({});
  const [togglingFavoriteRecipeIds, setTogglingFavoriteRecipeIds] = useState<string[]>([]);
  const [collectionModalRecipeId, setCollectionModalRecipeId] = useState('');
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);

  const isRecipeTab = tabKey === 'recipes' || tabKey === 'saved-recipes';
  const isPostTab = tabKey === 'posts' || tabKey === 'saved-posts';

  useEffect(() => {
    setScreenContext({
      screen: 'saved_recipes',
      route: '/library',
      hints: {
        tab: tabKey,
        contentType: isRecipeTab ? 'recipe' : 'post',
      },
    });
  }, [isRecipeTab, setScreenContext, tabKey]);

  useEffect(() => {
    let cancelled = false;

    const loadTabData = async () => {
      if (!isAuthenticated || !token) {
        setRecipes([]);
        setPosts([]);
        setLoadError('');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError('');

      try {
        if (tabKey === 'recipes') {
          const response = await listRecipes({ owner: 'me' }, token);
          if (!cancelled) {
            setRecipes(response);
            setPosts([]);
          }
          return;
        }

        if (tabKey === 'saved-recipes') {
          const response = await listSaves({ targetType: 'recipe' }, token);
          if (!cancelled) {
            setRecipes(mapSaveTargetsToRecipes(response.data));
            setPosts([]);
          }
          return;
        }

        if (tabKey === 'posts') {
          const response = await listPosts({ owner: 'me' }, token);
          if (!cancelled) {
            setPosts(response.data);
            setRecipes([]);
          }
          return;
        }

        const response = await listSaves({ targetType: 'post' }, token);
        if (!cancelled) {
          setPosts(mapSaveTargetsToPosts(response.data));
          setRecipes([]);
        }
      } catch (error: any) {
        if (!cancelled) {
          setLoadError(
            error?.response?.data?.message || error?.message || t('library.loadError'),
          );
          setRecipes([]);
          setPosts([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadTabData();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, tabKey, token]);

  const recipeIds = useMemo(
    () =>
      Array.from(
        new Set(
          recipes
            .map((item) => toNonEmptyString(item._id) || toNonEmptyString(item.id))
            .filter(Boolean),
        ),
      ),
    [recipes],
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

  useEffect(() => {
    if (!isAuthenticated || !token) {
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
  }, [isAuthenticated, recipeIds, recipeSavedStateById, token]);

  const updateRecipeSaveCount = (recipeId: string, delta: number) => {
    if (!delta) return;

    setRecipes((prev) =>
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
    if (!isAuthenticated || !token) {
      warning({
        title: i18n.t('library.needLoginTitle'),
        message: i18n.t('feed.needLoginFavoriteRecipeMessage'),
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

      success({
        title: t('recipe.detail.savedTitle'),
        message: t('recipe.detail.savedMessage'),
      });
    } catch (error: any) {
      if (error?.message !== 'Favorite collection not found') {
        void loadRecipeSavedState(recipeId);
      }
      showErrorToast({
        title: i18n.t('feed.favoriteRecipeFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('library.loadError'),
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
      if (tabKey === 'saved-recipes') {
        setRecipes((prev) =>
          prev.filter((item) => {
            const itemId = toNonEmptyString(item._id) || toNonEmptyString(item.id);
            return itemId !== collectionModalRecipeId;
          }),
        );
      }
    }

    void loadRecipeSavedState(collectionModalRecipeId);
  };

  const filteredRecipes = useMemo(() => {
    const q = normalize(searchTerm.trim());
    if (!q) return recipes;

    return recipes.filter((item) => {
      const haystack = [
        toNonEmptyString(item.title),
        toNonEmptyString(item.description),
        collectIngredients(item.ingredientItems, item.tags).join(' '),
      ].join(' ');
      return normalize(haystack).includes(q);
    });
  }, [recipes, searchTerm]);

  const filteredPosts = useMemo(() => {
    const q = normalize(searchTerm.trim());
    if (!q) return posts;

    return posts.filter((post) => {
      const caption = toNonEmptyString(post.content);
      const author = extractPostAuthor(post.authorId).name;
      return normalize(`${caption} ${author}`).includes(q);
    });
  }, [posts, searchTerm]);

  const itemCount = isRecipeTab ? filteredRecipes.length : filteredPosts.length;
  const itemLabel = isRecipeTab ? t('library.itemLabelRecipe') : t('library.itemLabelPost');
  const tabBase =
    'inline-flex items-center rounded-full border border-line px-4 py-2 text-[14px] font-semibold transition';
  const tabActive = 'bg-primary text-white border-primary';
  const tabIdle = 'bg-surface text-ink hover:bg-soft';

  return (
    <div>
      <div className="mt-4 flex w-full justify-center">
        <div className="flex w-full max-w-[1120px] flex-wrap items-center gap-3">
          <div className="flex min-w-[240px] flex-1 items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3 shadow-app">
            <Search size={20} className="text-primary" />
            <input
              placeholder={isRecipeTab ? t('library.searchRecipesPlaceholder') : t('library.searchPostsPlaceholder')}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
            />
          </div>
          <Button variant="primary" size="sm" className="min-w-[180px]" type="button">
            {t('common.search')}
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              to={`/library?tab=${tab.key}`}
              className={`${tabBase} ${tabKey === tab.key ? tabActive : tabIdle}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3>{TAB_LABEL[tabKey]}</h3>
          <span className="text-muted">
            {itemCount} {itemLabel}
          </span>
        </div>

        {!isAuthenticated && (
          <div className="mt-4 rounded-[24px] border border-line bg-surface p-5 text-center shadow-app">
            <div className="text-[18px] font-bold">{t('library.needLoginTitle')}</div>
            <div className="mt-1 text-muted">{t('library.needLoginMessage')}</div>
          </div>
        )}

        {isAuthenticated && isLoading && (
          <div className="mt-4 rounded-[16px] border border-line bg-surface px-4 py-5 text-[14px] text-muted shadow-app">
            {t('library.loadingContent')}
          </div>
        )}

        {isAuthenticated && !isLoading && loadError && (
          <div className="mt-4 rounded-[16px] border border-red-200 bg-red-50 px-4 py-5 text-[14px] text-red-700 shadow-app">
            {loadError}
          </div>
        )}

        {isAuthenticated && !isLoading && !loadError && isRecipeTab && filteredRecipes.length === 0 && (
          <div className="mt-4 rounded-[24px] border border-white/70 bg-glass p-5 text-center shadow-[0_20px_45px_rgba(28,40,70,0.12)] backdrop-blur">
            <div className="text-[18px] font-bold">{t('library.noRecipesTitle')}</div>
            <div className="mt-1 text-muted">{t('library.noRecipesMessage')}</div>
          </div>
        )}

        {isAuthenticated && !isLoading && !loadError && isPostTab && filteredPosts.length === 0 && (
          <div className="mt-4 rounded-[24px] border border-white/70 bg-glass p-5 text-center shadow-[0_20px_45px_rgba(28,40,70,0.12)] backdrop-blur">
            <div className="text-[18px] font-bold">{t('library.noPostsTitle')}</div>
            <div className="mt-1 text-muted">{t('library.noPostsMessage')}</div>
          </div>
        )}

        {isAuthenticated && !isLoading && !loadError && isRecipeTab && filteredRecipes.length > 0 && (
          <div className="card-grid mt-4">
            {filteredRecipes.map((item) => {
              const mapped = mapRecipeToRecipeCard(item);
              return (
                <RecipeCard
                  key={mapped.id}
                  recipeId={mapped.recipeId}
                  to={mapped.to}
                  title={mapped.title}
                  imageUrl={mapped.imageUrl}
                  description={mapped.description}
                  category={mapped.category}
                  tags={mapped.tags}
                  time={mapped.time}
                  likes={mapped.likes}
                  views={mapped.views}
                  ingredients={mapped.ingredients}
                  cookTime={mapped.cookTime}
                  servings={mapped.servings}
                  rating={mapped.rating}
                  ratingCount={mapped.ratingCount}
                  isPublic={mapped.isPublic}
                  authorName={mapped.authorName}
                  authorId={mapped.authorId}
                  authorAvatarUrl={mapped.authorAvatarUrl}
                  createdAt={mapped.createdAt}
                  isPopular={mapped.isPopular}
                  favorited={Boolean(recipeSavedStateById[mapped.id]?.hasSavedCollections)}
                  isTogglingFavorite={togglingFavoriteRecipeIds.includes(mapped.id)}
                  onToggleFavorite={() => {
                    void handleToggleRecipeFavorite(mapped.id);
                  }}
                />
              );
            })}
          </div>
        )}

        {isAuthenticated && !isLoading && !loadError && isPostTab && filteredPosts.length > 0 && (
          <div className="mt-4 grid gap-3.5">
            {filteredPosts.map((post) => {
              const postId = toNonEmptyString(post._id) || toNonEmptyString(post.id);
              const author = extractPostAuthor(post.authorId);
              return (
                <Link
                  key={postId}
                  to={`/post/${postId}`}
                  className="rounded-[18px] border border-line bg-surface p-4 shadow-app transition hover:-translate-y-0.5 hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[16px] font-bold text-ink">{author.name}</div>
                      <div className="truncate text-[13px] text-muted">{author.handle}</div>
                    </div>
                    <span className="rounded-full border border-line bg-soft px-2.5 py-1 text-[12px] font-semibold text-muted">
                      {t('library.attachedRecipesCount', {
                        count: Array.isArray(post.recipeIds) ? post.recipeIds.length : 0,
                      })}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-ink/90">
                    {toNonEmptyString(post.content)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-[13px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ThumbsUp size={15} />
                      {toFiniteNumber(post.likeCount)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle size={15} />
                      {toFiniteNumber(post.commentCount)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bookmark size={15} />
                      {toFiniteNumber(post.saveCount)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Share2 size={15} />
                      0
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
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
