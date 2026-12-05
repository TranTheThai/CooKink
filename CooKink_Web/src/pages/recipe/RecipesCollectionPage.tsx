import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  listRecipes,
  type RecipeIngredientItem,
  type RecipeListItem,
} from '../../services/recipes';
import { viewHistoryService } from '../../services/viewHistory';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import RecipeCardHorizontal, {
  type RecipeCardHorizontalProps,
} from '../../components/recipe/RecipeCardHorizontal';
import RecipeCardImage from '../../components/recipe/RecipeCardImage';
import SectionBlock from '../../components/recipe/SectionBlock';
import EmptyContentCard from '../../components/common/EmptyContentCard';
import InfiniteList from '../../components/common/InfiniteList';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../../components/collection/SaveToCollectionModal';
import BackButton from '../../components/navigation/BackButton';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { resolveRecipeSavedState, type RecipeSavedState } from '../../utils/recipeCollections';
import { getRecipeDetailPath, getRecipeObjectId } from '../../utils/recipeIdentity';
import { isPopularRecipe } from '../../utils/recipePopularity';
import { usePaginatedList } from '../../hooks/usePaginatedList';

export type CollectionType = 'recommended' | 'latest' | 'popular' | 'recently-viewed';

type RecipesCollectionPageProps = {
  collectionType: CollectionType;
};

const PAGE_LIMIT = 10;
const RECENTLY_VIEWED_LIMIT = 30;
const RELATED_RECIPE_LIMIT = 5;

type PaginatedCollectionType = 'recommended' | 'latest';

const COLLECTION_CONFIG = {
  recommended: {
    title: 'Đề xuất cho bạn',
    subtitle: 'Những công thức phù hợp với khẩu vị và hoạt động gần đây của bạn',
  },
  latest: {
    title: 'Vừa lên sóng',
    subtitle: 'Các công thức mới nhất từ cộng đồng',
  },
  popular: {
    title: 'Thịnh hành',
    subtitle: 'Những công thức đang được quan tâm nhiều nhất',
  },
  'recently-viewed': {
    title: 'Xem gần đây',
    subtitle: 'Những công thức bạn đã xem gần đây',
  },
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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

  return [];
};

type CollectionRecipeCardProps = RecipeCardHorizontalProps & {
  id: string;
};

const mapRecipeToCardProps = (recipe: RecipeListItem) => {
  const recipeId = getRecipeObjectId(recipe);
  const recipeAuthor = recipe.authorId || recipe.author || recipe.user || recipe.userId;
  const views = toFiniteNumber(recipe.viewCount ?? recipe.views);
  const saveCount = toFiniteNumber(recipe.saveCount);
  const tags = Array.isArray(recipe.tags)
    ? recipe.tags.map((item) => toNonEmptyString(item)).filter(Boolean)
    : [];

  return {
    id: recipeId,
    to: getRecipeDetailPath(recipe) || `/recipe/${recipeId}`,
    title: toNonEmptyString(recipe.title) || 'Công thức mới',
    imageUrl:
      toNonEmptyString(recipe.coverImageUrl) ||
      (Array.isArray(recipe.images) ? toNonEmptyString(recipe.images[0]) : ''),
    description: toNonEmptyString(recipe.description),
    time: toFiniteNumber(recipe.cookTimeMin, NaN) || toNonEmptyString(recipe.cookTime) || null,
    likes: saveCount,
    views,
    rating: toFiniteNumber(recipe.averageRating ?? recipe.rating),
    ratingCount: toFiniteNumber(recipe.ratingCount),
    tags,
    ingredients: collectIngredients(recipe.ingredientItems, tags),
    servings: recipe.servings,
    servingsText: toNonEmptyString(recipe.servingsText),
    authorName:
      toNonEmptyString(recipeAuthor?.displayName || recipeAuthor?.name) ||
      toNonEmptyString(recipe.authorName),
    authorAvatarUrl:
      toNonEmptyString(recipeAuthor?.avatarUrl) ||
      toNonEmptyString(recipeAuthor?.avatar) ||
      toNonEmptyString(recipe.authorAvatarUrl) ||
      toNonEmptyString(recipe.authorAvatar),
    createdAt: toNonEmptyString(recipe.publishedAt) || toNonEmptyString(recipe.createdAt),
    isPopular: isPopularRecipe(recipe),
  } satisfies CollectionRecipeCardProps;
};

export default function RecipesCollectionPage({ collectionType }: RecipesCollectionPageProps) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const {
    warning,
    success,
    error: showErrorToast,
  } = useToast();
  
  const [recentlyViewedRecipes, setRecentlyViewedRecipes] = useState<RecipeListItem[]>([]);
  const [isRecentlyViewedLoading, setIsRecentlyViewedLoading] = useState(false);
  const [recentlyViewedError, setRecentlyViewedError] = useState<string | null>(null);
  const [relatedRecipes, setRelatedRecipes] = useState<RecipeListItem[]>([]);
  const [isRelatedRecipesLoading, setIsRelatedRecipesLoading] = useState(false);
  const [recipeSavedStateById, setRecipeSavedStateById] = useState<
    Record<string, RecipeSavedState>
  >({});
  const [togglingFavoriteRecipeIds, setTogglingFavoriteRecipeIds] = useState<string[]>([]);
  const [collectionModalRecipeId, setCollectionModalRecipeId] = useState('');
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  
  const config = COLLECTION_CONFIG[collectionType];
  const recipeSort: PaginatedCollectionType | undefined =
    collectionType === 'recommended' || collectionType === 'latest' ? collectionType : undefined;
  const usesPaginatedRecipes = Boolean(recipeSort);

  const fetchPaginatedRecipes = useCallback(
    async ({ page = 1, limit = PAGE_LIMIT }: { page?: number; limit?: number }) => {
      if (!recipeSort) {
        return {
          items: [],
          pagination: { page, limit, total: 0, totalPages: 0, hasMore: false },
        };
      }

      const response = await listRecipes(
        { sort: recipeSort, page, limit },
        token || undefined,
      );

      return {
        items: response.data || response.items || [],
        pagination: response.pagination,
      };
    },
    [recipeSort, token],
  );

  const {
    items: paginatedRecipes,
    setItems: setPaginatedRecipes,
    isInitialLoading: isPaginatedInitialLoading,
    isLoadingMore,
    error: paginatedError,
    hasMore,
    loadMore,
    reset,
  } = usePaginatedList<RecipeListItem>({
    fetchPage: fetchPaginatedRecipes,
    mode: 'page',
    limit: PAGE_LIMIT,
    initialPage: 1,
    enabled: usesPaginatedRecipes,
    getItemId: getRecipeObjectId,
    resetKeys: [collectionType, token, recipeSort],
  });

  const fetchRecentlyViewedRecipes = useCallback(async () => {
    if (collectionType !== 'recently-viewed') {
      setRecentlyViewedRecipes([]);
      setRecentlyViewedError(null);
      setIsRecentlyViewedLoading(false);
      return;
    }

    setRecentlyViewedError(null);

    if (!token) {
      setRecentlyViewedRecipes([]);
      setIsRecentlyViewedLoading(false);
      return;
    }

    setIsRecentlyViewedLoading(true);

    try {
      const response = await viewHistoryService.getViewHistory(
        'recipe',
        RECENTLY_VIEWED_LIMIT,
        token,
      );
      const historyRecipes = response.data.items
        .map((item) => item.target as RecipeListItem)
        .filter((item): item is RecipeListItem => Boolean(item && getRecipeObjectId(item)));

      setRecentlyViewedRecipes(historyRecipes);
    } catch (err: any) {
      console.error('Failed to fetch recently viewed recipes', err);
      setRecentlyViewedError(err?.message || 'Đã có lỗi xảy ra');
      setRecentlyViewedRecipes([]);
    } finally {
      setIsRecentlyViewedLoading(false);
    }
  }, [collectionType, token]);

  useEffect(() => {
    void fetchRecentlyViewedRecipes();
  }, [fetchRecentlyViewedRecipes]);

  const relatedSectionType: 'recently-viewed' | 'recommended' =
    collectionType === 'recently-viewed' ? 'recommended' : 'recently-viewed';

  const fetchRelatedRecipes = useCallback(async () => {
    setRelatedRecipes([]);

    if (relatedSectionType === 'recently-viewed' && !token) {
      setIsRelatedRecipesLoading(false);
      return;
    }

    setIsRelatedRecipesLoading(true);

    try {
      if (relatedSectionType === 'recently-viewed') {
        const response = await viewHistoryService.getViewHistory(
          'recipe',
          RELATED_RECIPE_LIMIT,
          token as string,
        );
        const historyRecipes = response.data.items
          .map((item) => item.target as RecipeListItem)
          .filter((item): item is RecipeListItem => Boolean(item && getRecipeObjectId(item)));

        setRelatedRecipes(historyRecipes);
        return;
      }

      const response = await listRecipes(
        { sort: 'recommended', page: 1, limit: RELATED_RECIPE_LIMIT },
        token || undefined,
      );
      setRelatedRecipes(response.data || response.items || []);
    } catch (error) {
      console.error('Failed to fetch related recipes', error);
      setRelatedRecipes([]);
    } finally {
      setIsRelatedRecipesLoading(false);
    }
  }, [relatedSectionType, token]);

  useEffect(() => {
    void fetchRelatedRecipes();
  }, [fetchRelatedRecipes]);

  const recipes = useMemo(() => {
    if (collectionType === 'recently-viewed') return recentlyViewedRecipes;
    if (usesPaginatedRecipes) return paginatedRecipes;
    return [];
  }, [collectionType, paginatedRecipes, recentlyViewedRecipes, usesPaginatedRecipes]);

  const isInitialLoading = usesPaginatedRecipes
    ? isPaginatedInitialLoading
    : isRecentlyViewedLoading;
  const listError = usesPaginatedRecipes ? paginatedError : recentlyViewedError;
  const listHasMore = usesPaginatedRecipes ? hasMore : false;

  const recipeIds = useMemo(
    () =>
      Array.from(
        new Set(
          [...recipes, ...relatedRecipes]
            .map((item) => getRecipeObjectId(item))
            .filter(Boolean),
        ),
      ),
    [recipes, relatedRecipes],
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

  const updateRecipeSaveCount = (recipeId: string, delta: number) => {
    if (!delta) return;

    const updateItems = (items: RecipeListItem[]) =>
      items.map((item) => {
        const itemId = getRecipeObjectId(item);
        if (itemId !== recipeId) return item;

        return {
          ...item,
          saveCount: Math.max(toFiniteNumber(item.saveCount) + delta, 0),
        };
      });

    if (usesPaginatedRecipes) {
      setPaginatedRecipes(updateItems);
    } else if (collectionType === 'recently-viewed') {
      setRecentlyViewedRecipes(updateItems);
    }
    setRelatedRecipes(updateItems);
  };

  const handleToggleRecipeFavorite = async (recipeId: string) => {
    if (!recipeId) return;
    if (!token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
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

      success({
        title: t('recipe.detail.savedTitle'),
        message: t('recipe.detail.savedMessage'),
      });
    } catch (err: any) {
      if (err?.message !== 'Favorite collection not found') {
        void loadRecipeSavedState(recipeId);
      }
      showErrorToast({
        title: t('feed.favoriteRecipeFailedTitle'),
        message: err?.response?.data?.message || err?.message || t('recipe.detail.tryAgain'),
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

  const emptyStateTitle =
    collectionType === 'popular'
      ? 'Tính năng Thịnh hành đang được phát triển.'
      : 'Không tìm thấy công thức';
  const emptyStateDescription =
    collectionType === 'recently-viewed' && !token
      ? 'Đăng nhập để xem lại các công thức bạn đã mở gần đây.'
      : collectionType === 'popular'
        ? 'Danh sách này sẽ được mở khi backend hỗ trợ sắp xếp theo độ thịnh hành.'
        : 'Hiện chưa có công thức nào trong danh sách này.';
  const showEndMessage =
    usesPaginatedRecipes &&
    !isInitialLoading &&
    !isLoadingMore &&
    !listHasMore &&
    recipes.length > 0;
  const showRelatedSection = isRelatedRecipesLoading || relatedRecipes.length > 0;
  const relatedSectionTitle =
    relatedSectionType === 'recently-viewed' ? 'Vừa truy cập' : t('feed.recommendedTitle');
  const relatedSectionSubtitle =
    relatedSectionType === 'recently-viewed'
      ? 'Các công thức bạn đã xem gần đây'
      : t('feed.recommendedSubtitle');
  const relatedSectionActionTo =
    relatedSectionType === 'recently-viewed' ? '/recipes/recently-viewed' : '/recipes/recommended';

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-2 md:px-6 lg:px-8">
      <div className="mb-4">
        <BackButton fallbackTo="/?tab=recipes" />
      </div>

      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 lg:flex-1">
          <h1 className="bg-gradient-to-r from-[#8670ff] to-[#3ba4ff] bg-clip-text text-[28px] font-extrabold leading-[1.16] tracking-tight text-transparent dark:from-[#a394ff] dark:to-[#60b9ff] md:text-[34px]">
            {config.title}
          </h1>
          <p className="mt-2 max-w-[760px] text-[15px] leading-6 text-slate-500 md:text-[16px]">
            {config.subtitle}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto w-full max-w-[960px]">
        <div className="mb-5 flex items-center justify-between text-[14px] font-medium text-muted">
          <span>{recipes.length > 0 ? `${recipes.length} công thức` : ''}</span>
        </div>

        <InfiniteList
          items={recipes}
          renderItem={(item) => {
            const mapped = mapRecipeToCardProps(item);

            return (
              <RecipeCardHorizontal
                {...mapped}
                favorited={Boolean(recipeSavedStateById[mapped.id]?.hasSavedCollections)}
                isTogglingFavorite={togglingFavoriteRecipeIds.includes(mapped.id)}
                onToggleFavorite={() => {
                  void handleToggleRecipeFavorite(mapped.id);
                }}
              />
            );
          }}
          getItemKey={(item, index) => getRecipeObjectId(item) || index}
          isInitialLoading={isInitialLoading}
          isLoadingMore={isLoadingMore}
          hasMore={listHasMore}
          onLoadMore={loadMore}
          error={listError}
          onRetry={usesPaginatedRecipes ? reset : fetchRecentlyViewedRecipes}
          autoLoadMore={false}
          loadMoreLabel="Xem thêm công thức"
          listClassName="flex flex-col gap-5"
          initialLoadingState={
            <div className="flex flex-col gap-5">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-[4/3] w-full animate-pulse rounded-[20px] bg-slate-100 dark:bg-slate-800 sm:aspect-auto sm:h-[180px]" />
              ))}
            </div>
          }
          emptyState={
            <EmptyContentCard
              icon={<SlidersHorizontal className="h-12 w-12 text-slate-400" />}
              title={emptyStateTitle}
              description={emptyStateDescription}
            />
          }
        />

        {showEndMessage ? (
          <p className="mt-5 text-center text-[14px] text-muted">Đã xem hết danh sách</p>
        ) : null}
      </div>

      {showRelatedSection ? (
        <SectionBlock
          title={relatedSectionTitle}
          subtitle={relatedSectionSubtitle}
          actionLabel={t('feed.viewAllAction', 'Xem tất cả')}
          actionIcon={
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
          }
          actionTo={relatedSectionActionTo}
          className="mt-10"
        >
          {isRelatedRecipesLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {[...Array(RELATED_RECIPE_LIMIT)].map((_, index) => (
                <div
                  key={index}
                  className="aspect-[4/3] w-full animate-pulse rounded-[22px] bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {relatedRecipes.map((item) => {
                const mapped = mapRecipeToCardProps(item);

                return (
                  <RecipeCardImage
                    key={mapped.id || mapped.to}
                    recipeId={mapped.id}
                    to={mapped.to}
                    title={mapped.title}
                    imageUrl={mapped.imageUrl}
                    likes={mapped.likes}
                    authorName={mapped.authorName}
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
        </SectionBlock>
      ) : null}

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
