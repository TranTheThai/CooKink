import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2, Lock, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import UserAvatar from '../../components/ui/UserAvatar';
import BackButton from '../../components/navigation/BackButton';
import RecipeCard, { type RecipeCardProps } from '../../components/recipe/RecipeCard';
import {
  getCollectionItems,
  type CollectionEntry,
  type CollectionItem,
} from '../../services/collections';
import type { PostItem, PostRecipeAttachment } from '../../services/posts';
import type { RecipeListItem } from '../../services/recipes';
import type { UserProfile } from '../../services/userService';
import { usersApi } from '../../services/users';
import { useAuth } from '../../context/AuthContext';
import {
  getCollectionColorClasses,
  getCollectionIcon,
} from '../../constants/collectionAppearance';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { getRecipeDetailPath, getRecipeObjectId } from '../../utils/recipeIdentity';
import { getProfilePath } from '../../utils/profilePath';

const PAGE_LIMIT = 30;

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const getPostId = (post: PostItem) => toNonEmptyString(post._id) || toNonEmptyString(post.id);

const getPostThumbnail = (post: PostItem) => {
  const recipeAttachment = Array.isArray(post.recipeIds)
    ? post.recipeIds.find(
      (item): item is PostRecipeAttachment => Boolean(item && typeof item === 'object'),
    )
    : undefined;
  return toNonEmptyString(recipeAttachment?.coverImageUrl || recipeAttachment?.images?.[0]);
};

const mapRecipeToCardProps = (recipe: RecipeListItem): RecipeCardProps | null => {
  const recipeId = getRecipeObjectId(recipe);
  if (!recipeId) return null;
  const author = recipe.authorId || recipe.author || recipe.user || recipe.userId;
  const imageUrl =
    toNonEmptyString(recipe.coverImageUrl) ||
    (Array.isArray(recipe.images) ? toNonEmptyString(recipe.images[0]) : '');
  const ingredients = Array.isArray(recipe.ingredientItems)
    ? recipe.ingredientItems
      .filter((item) => item?.type !== 'section')
      .map((item) => toNonEmptyString(item?.ingredientName) || toNonEmptyString(item?.rawText))
      .filter(Boolean)
    : [];

  return {
    recipeId,
    to: getRecipeDetailPath(recipe) || `/recipe/${encodeURIComponent(recipeId)}`,
    title: toNonEmptyString(recipe.title),
    imageUrl,
    description: toNonEmptyString(recipe.description),
    tags: Array.isArray(recipe.tags) ? recipe.tags.filter(Boolean) : [],
    time: recipe.cookTimeMin || recipe.cookTime || null,
    likes: Number(recipe.saveCount || 0),
    views: Number(recipe.viewCount ?? recipe.views ?? 0),
    ingredients,
    servings: recipe.servings,
    rating: Number(recipe.averageRating ?? recipe.rating ?? 0),
    ratingCount: Number(recipe.ratingCount || 0),
    isPublic: recipe.isPublic !== false,
    authorName: toNonEmptyString(author?.displayName || author?.name),
    authorId:
      toNonEmptyString(author?._id) ||
      toNonEmptyString(author?.id) ||
      toNonEmptyString(author?.uid),
    authorAvatarUrl: toNonEmptyString(author?.avatarUrl || author?.avatar),
    createdAt: toNonEmptyString(recipe.publishedAt || recipe.createdAt),
  };
};

function CollectionMediaTile({ entry }: { entry: CollectionEntry }) {
  const { t } = useTranslation();
  const isRecipe = entry.targetType === 'recipe';
  const target = entry.target;

  if (isRecipe) {
    const recipe = target as RecipeListItem;
    const cardProps = mapRecipeToCardProps(recipe);
    return cardProps ? <RecipeCard {...cardProps} size="auto" /> : null;
  }

  const post = target as PostItem;
  const postId = getPostId(post);
  if (!postId) return null;
  const title = toNonEmptyString(post.content) || t('post.detail.defaultPostTitle');

  return (
    <Link to={`/post/${encodeURIComponent(postId)}`} className="group min-w-0">
      <article>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[10px] bg-slate-100 dark:bg-[#172237]">
          <img
            src={dishImageSrc(getPostThumbnail(post), cloudinaryPresets.card)}
            alt={title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            onError={handleDishImageError}
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 to-transparent" />
          <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-1 text-[11px] font-bold text-white backdrop-blur">
            {t('profile.page.collectionPostType', 'Bài viết')}
          </span>
        </div>
        <h2 className="mt-2 line-clamp-2 text-[14px] font-bold leading-5 text-slate-900 dark:text-[#eef4ff]">
          {title}
        </h2>
      </article>
    </Link>
  );
}

function CollectionHeader({
  collection,
  author,
  total,
}: {
  collection: CollectionItem;
  author: UserProfile | null;
  total: number;
}) {
  const { t } = useTranslation();
  const iconOption = getCollectionIcon(collection.iconKey);
  const colorClasses = getCollectionColorClasses(collection.colorKey);
  const CollectionIcon: LucideIcon = iconOption.icon;
  const displayName = collection.nameKey
    ? t(collection.nameKey, { defaultValue: collection.name })
    : collection.name;
  const authorName =
    toNonEmptyString(author?.displayName || author?.name) ||
    t('feed.userFallbackName', 'Người dùng CooKink');
  const authorPath = getProfilePath(author, '');

  return (
    <section className="flex flex-col gap-6 border-b border-slate-200 pb-8 pt-2 dark:border-[#2f3b58] md:flex-row md:items-center">
      <div className="relative w-fit shrink-0">
        <UserAvatar
          src={author?.avatarUrl || author?.avatar}
          name={authorName}
          size="xl"
          isPremium={author?.premium?.isActive}
          className="!h-28 !w-28 !text-[36px] sm:!h-32 sm:!w-32"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span
            className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-slate-300 shadow-sm dark:border-white/20 sm:h-[68px] sm:w-[68px] ${colorClasses.iconBox}`}
          >
            <CollectionIcon size={32} className="sm:h-10 sm:w-10" />
          </span>
          <h1 className="min-w-0 break-words text-[24px] font-black leading-tight text-slate-950 dark:text-[#f4f7ff] sm:text-[32px]">
            {displayName}
          </h1>
          {!collection.isPublic ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-bold text-slate-600 dark:bg-[#172237] dark:text-[#b7c7e6]">
              <Lock size={13} />
              {t('profile.page.privateCollection', 'Riêng tư')}
            </span>
          ) : null}
        </div>

        <p className="mt-2 text-[16px] font-semibold text-slate-500 dark:text-[#aebbd6]">
          {t('profile.page.collectionItemCount', {
            count: total,
            defaultValue: `${total} mục`,
          })}
        </p>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-[#aebbd6]">
          {t('profile.page.createdBy', 'Được tạo bởi')}{' '}
          {authorPath ? (
            <Link to={authorPath} className="font-extrabold text-slate-900 hover:underline dark:text-[#eef4ff]">
              {authorName}
            </Link>
          ) : (
            <span className="font-extrabold text-slate-900 dark:text-[#eef4ff]">{authorName}</span>
          )}
        </p>
        {collection.description ? (
          <p className="mt-3 max-w-[760px] text-[14px] leading-6 text-slate-600 dark:text-[#b7c7e6]">
            {collection.description}
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default function CollectionDetailPage() {
  const { t } = useTranslation();
  const { collectionId = '' } = useParams<{ collectionId: string }>();
  const { token } = useAuth();
  const [collection, setCollection] = useState<CollectionItem | null>(null);
  const [author, setAuthor] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<CollectionEntry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!collectionId) {
      setError(t('profile.page.collectionNotFound', 'Không tìm thấy bộ sưu tập.'));
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setCollection(null);
    setAuthor(null);
    setItems([]);
    setPage(1);

    const loadCollection = async () => {
      try {
        const response = await getCollectionItems(
          collectionId,
          { page: 1, limit: PAGE_LIMIT },
          token || undefined,
        );
        if (cancelled) return;

        setCollection(response.collection);
        setItems(response.data || []);
        setTotal(response.pagination.total || response.collection.itemCount || 0);
        setTotalPages(Math.max(response.pagination.totalPages || 1, 1));

        try {
          const profileResponse = await usersApi.getUserProfile(
            response.collection.userId,
            token || undefined,
          );
          if (!cancelled) setAuthor(profileResponse.user);
        } catch {
          if (!cancelled) setAuthor(null);
        }
      } catch (loadError: any) {
        if (cancelled) return;
        const status = Number(loadError?.response?.status || 0);
        setError(
          status === 403
            ? t('profile.page.collectionForbidden', 'Bạn không có quyền xem bộ sưu tập này.')
            : t('profile.page.collectionNotFound', 'Không tìm thấy bộ sưu tập.'),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCollection();
    return () => {
      cancelled = true;
    };
  }, [collectionId, t, token]);

  const visibleItems = useMemo(
    () => items.filter((entry) => Boolean(entry?.target)),
    [items],
  );

  const handleLoadMore = async () => {
    if (!collectionId || loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const response = await getCollectionItems(
        collectionId,
        { page: nextPage, limit: PAGE_LIMIT },
        token || undefined,
      );
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item._id));
        return [...previous, ...response.data.filter((item) => !seen.has(item._id))];
      });
      setPage(nextPage);
      setTotalPages(Math.max(response.pagination.totalPages || 1, 1));
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 py-4">
        <div className="h-36 animate-pulse rounded-xl bg-slate-100 dark:bg-[#172237]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {[...Array(10)].map((_, index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-[10px] bg-slate-100 dark:bg-[#172237]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-black text-slate-950 dark:text-[#f4f7ff]">{error}</h1>
        <BackButton
          fallbackTo="/"
          label={t('common.back', 'Quay lại')}
          showLabel
          className="mt-5 !h-11 !px-5"
        />
      </div>
    );
  }

  return (
    <div className="pb-12 pt-2">
      <BackButton
        fallbackTo="/"
        label={t('common.back', 'Quay lại')}
        showLabel
        className="mb-5"
      />

      <CollectionHeader collection={collection} author={author} total={total} />

      {visibleItems.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
          <h2 className="text-xl font-black text-slate-900 dark:text-[#eef4ff]">
            {t('profile.page.emptyCollectionTitle', 'Bộ sưu tập chưa có nội dung')}
          </h2>
          <p className="mt-2 text-[14px] text-slate-500 dark:text-[#aebbd6]">
            {t('profile.page.emptyCollectionDescription', 'Các mục được thêm sẽ xuất hiện tại đây.')}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleItems.map((entry) => (
              <CollectionMediaTile key={entry._id} entry={entry} />
            ))}
          </div>

          {page < totalPages ? (
            <div className="mt-9 flex justify-center">
              <button
                type="button"
                onClick={() => void handleLoadMore()}
                disabled={loadingMore}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#5146E8] px-6 text-[14px] font-extrabold text-white shadow-[0_12px_24px_rgba(81,70,232,0.22)] disabled:opacity-60"
              >
                {loadingMore ? <Loader2 size={16} className="animate-spin" /> : null}
                {t('common.loadMore', 'Xem thêm')}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
