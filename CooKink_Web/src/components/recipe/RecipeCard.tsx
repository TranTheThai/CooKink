import { Link } from 'react-router-dom';
import { Clock3, Heart, Loader2, Lock, Users, Flag, Star, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { formatCompactNumber } from '../../utils/formatCompactNumber';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import ReportContentModal from '../report/ReportContentModal';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../collection/SaveToCollectionModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import { formatServings } from '../../utils/servingParser';
import type { Serving } from '../../services/recipes';
import i18n from '../../i18n';
import { useEffect, useState } from 'react';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { resolveRecipeSavedState, type RecipeSavedState } from '../../utils/recipeCollections';
import UserAvatar from '../ui/UserAvatar';

export type RecipeCardSize = 'auto' | 'sm';

export type RecipeCardProps = {
  recipeId?: string;
  to: string;
  title: string;
  imageUrl: string;
  description?: string;
  category?: string;
  tags?: string[];
  time?: number | string | null;
  likes?: number;
  views?: number;
  favorited?: boolean;
  isTogglingFavorite?: boolean;
  onToggleFavorite?: () => void;
  ingredients?: string[];
  cookTime?: string;
  servings?: Serving | string | number | null;
  servingsText?: string;
  rating?: number;
  ratingCount?: number;
  isPublic?: boolean;
  authorName?: string;
  authorId?: string;
  authorAvatarUrl?: string;
  createdAt?: string;
  isPopular?: boolean;
};

type RecipeCardComponentProps = RecipeCardProps & {
  size?: RecipeCardSize;
};

const toFiniteNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toDisplayCount = (value: unknown) => formatCompactNumber(Math.max(Number(value) || 0, 0));

const toDisplayTime = (time: unknown, cookTime: unknown) => {
  const parsedTime = toFiniteNumber(time);
  if (parsedTime !== null && parsedTime > 0) {
    return `${Math.round(parsedTime)}${i18n.t('recipe.card.minuteUnit')}`;
  }

  const textTime = typeof time === 'string' ? time.trim() : '';
  if (textTime) return textTime;

  const parsedCookTime = toFiniteNumber(cookTime);
  if (parsedCookTime !== null && parsedCookTime > 0) {
    return `${Math.round(parsedCookTime)} ${i18n.t('recipe.card.minuteUnit')}`;
  }

  const cookTimeText = typeof cookTime === 'string' ? cookTime.trim() : '';
  if (cookTimeText) return cookTimeText;
  return '--';
};

const RecipeCard: React.FC<RecipeCardComponentProps> = ({
  recipeId: recipeIdProp,
  to,
  title,
  imageUrl,
  description = '',
  category,
  tags,
  time,
  likes = 0,
  views = 0,
  favorited = false,
  isTogglingFavorite = false,
  onToggleFavorite,
  ingredients = [],
  cookTime,
  servings,
  servingsText,
  rating = 0,
  ratingCount = 0,
  isPublic,
  authorName,
  authorId,
  authorAvatarUrl,
  createdAt,
  isPopular = false,
  size = 'auto',
}) => {
  const { t } = useTranslation();
  const { user, token } = useAuth();
  const { success, warning, error: showErrorToast } = useToast();
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [localFavorited, setLocalFavorited] = useState(favorited);
  const [localLikes, setLocalLikes] = useState(likes);
  const [isLocalFavoriteLoading, setIsLocalFavoriteLoading] = useState(false);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [localSavedState, setLocalSavedState] = useState<RecipeSavedState>({
    favoriteCollectionId: '',
    hasSavedCollections: favorited,
    isFavoriteSaved: favorited,
  });
  const isSmall = size === 'sm';
  const recipeId = recipeIdProp || to.split('?')[0].split('/').filter(Boolean).pop() || '';
  const isUsingInternalFavoriteLogic = !onToggleFavorite;
  const currentFavorited = isUsingInternalFavoriteLogic ? localFavorited : favorited;
  const currentLikes = isUsingInternalFavoriteLogic ? localLikes : likes;
  const currentIsTogglingFavorite = isUsingInternalFavoriteLogic
    ? isLocalFavoriteLoading
    : isTogglingFavorite;

  const firstTag = Array.isArray(tags)
    ? tags.find((item) => item && !/\d+\s*kcal/i.test(item))
    : '';

  let finalDescriptionText = description.trim();
  if (firstTag) {
    if (!finalDescriptionText.includes(`#${firstTag}`)) {
      finalDescriptionText = finalDescriptionText
        ? `${finalDescriptionText} #${firstTag}`
        : `#${firstTag}`;
    }
  } else if (!finalDescriptionText) {
    finalDescriptionText =
      category || (Array.isArray(ingredients) && ingredients[0]) || t('recipe.card.defaultTag');
  }

  const displayDescription = finalDescriptionText;
  const displayTime = toDisplayTime(time, cookTime);
  const displayServings = servingsText || formatServings(servings);
  const displayAuthor = (authorName || '').trim() || t('recipe.card.communityAuthor');
  const timeAgo = createdAt ? formatTimeAgo(createdAt) : '';
  const safeRating = toFiniteNumber(rating) ?? 0;
  const safeRatingCount = toFiniteNumber(ratingCount) ?? 0;
  const authorMetaText = [t('recipe.card.views', { count: toDisplayCount(views) }), timeAgo]
    .filter(Boolean)
    .join(' - ');

  useEffect(() => {
    setLocalFavorited(favorited);
    setLocalSavedState((prev) => ({
      ...prev,
      hasSavedCollections: prev.hasSavedCollections || favorited,
      isFavoriteSaved: favorited,
    }));
  }, [favorited]);

  useEffect(() => {
    setLocalLikes(likes);
  }, [likes]);

  const loadRecipeSavedState = async () => {
    if (!recipeId || !token) return null;

    const response = await listCollections(
      { type: 'recipe', targetType: 'recipe', targetId: recipeId },
      token,
    );
    const nextState = resolveRecipeSavedState(response);
    setLocalSavedState(nextState);
    setLocalFavorited(nextState.hasSavedCollections);
    return nextState;
  };

  const handleInternalFavorite = async () => {
    if (!recipeId) return;
    if (!token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('feed.needLoginFavoriteRecipeMessage'),
      });
      return;
    }
    if (isLocalFavoriteLoading) return;

    setIsLocalFavoriteLoading(true);

    try {
      const shouldRefreshSavedState =
        !localSavedState.favoriteCollectionId &&
        !localSavedState.hasSavedCollections &&
        !localSavedState.isFavoriteSaved;
      const currentSavedState = shouldRefreshSavedState
        ? await loadRecipeSavedState()
        : localSavedState;

      if (currentSavedState?.hasSavedCollections) {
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

      setLocalSavedState({
        favoriteCollectionId: nextFavoriteCollectionId,
        hasSavedCollections: true,
        isFavoriteSaved: true,
      });
      setLocalFavorited(true);

      if (response.saveCreated) {
        setLocalLikes((prev) => prev + 1);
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
        title: t('feed.favoriteRecipeFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('recipe.detail.tryAgain'),
      });
    } finally {
      setIsLocalFavoriteLoading(false);
    }
  };

  const handleInternalCollectionSavedChange = (result: SaveToCollectionModalResult) => {
    const hadSavedCollections = localSavedState.hasSavedCollections;

    if (result.saveCreated) {
      setLocalLikes((prev) => prev + 1);
    }
    if (!result.saved && hadSavedCollections) {
      setLocalLikes((prev) => Math.max(prev - 1, 0));
    }

    void loadRecipeSavedState();
  };
  const cardClassName = [
    'group flex flex-col overflow-hidden border border-[#ececf5] bg-white shadow-[0_10px_22px_rgba(120,120,160,0.1)] transition duration-200 hover:border-[#8fa8ff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.22),0_18px_34px_rgba(108,99,255,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fa8ff]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-[#566792]/60 dark:bg-[#151f33] dark:shadow-[0_12px_28px_rgba(2,6,23,0.52)] dark:hover:border-[#8aa0d8] dark:hover:shadow-[0_0_0_2px_rgba(138,160,216,0.24),0_20px_36px_rgba(30,64,175,0.32)] dark:focus-visible:ring-[#8aa0d8]/55 dark:focus-visible:ring-offset-[#0f172a]',
    isSmall ? 'h-[360px] w-[260px] max-w-full rounded-2xl' : 'h-full w-full rounded-[22px]',
  ]
    .filter(Boolean)
    .join(' ');
  const draftBadgeClassName = [
    'absolute flex items-center rounded-md bg-[rgba(255,255,255,0.92)] font-bold text-ink shadow-sm backdrop-blur-md dark:bg-surface dark:text-[#e4e6eb]',
    isSmall
      ? 'left-2 top-2 gap-1 px-1.5 py-0.5 text-[12px]'
      : 'left-2.5 top-2.5 gap-1.5 px-2 py-1 text-[13px]',
  ]
    .filter(Boolean)
    .join(' ');
  const favoriteButtonClassName = [
    'absolute grid place-items-center rounded-full border shadow-[0_8px_18px_rgba(0,0,0,0.16)] backdrop-blur-sm transition disabled:cursor-not-allowed disabled:opacity-70',
    isSmall ? 'right-2.5 top-2.5 h-8 w-8' : 'right-3 top-3 h-9 w-9',
    currentFavorited
      ? 'border-[#fecaca] bg-[#fee2e2]/95 text-[#ef4444] dark:border-red-300/45 dark:bg-[rgba(239,68,68,0.24)] dark:text-[#fda4af]'
      : 'border-white/70 bg-white/90 text-muted hover:text-[#ef4444] dark:border-[#7d8ec0]/55 dark:bg-[rgba(14,23,41,0.9)] dark:text-[#9db0d6] dark:hover:text-[#fda4af]',
  ]
    .filter(Boolean)
    .join(' ');
  const reportButtonClassName = [
    'absolute grid place-items-center rounded-full border border-white/70 bg-white/90 text-muted opacity-0 shadow-[0_8px_18px_rgba(0,0,0,0.16)] backdrop-blur-sm transition hover:text-red-500 group-hover:opacity-100 dark:border-[#7d8ec0]/55 dark:bg-[rgba(14,23,41,0.9)] dark:text-[#9db0d6] dark:hover:text-red-400',
    isSmall ? 'bottom-2.5 right-2.5 h-8 w-8' : 'bottom-3 right-3 h-9 w-9',
  ]
    .filter(Boolean)
    .join(' ');
  const contentWrapperClassName = isSmall
    ? 'flex min-h-0 flex-1 flex-col gap-2 p-3.5'
    : 'flex min-h-0 flex-1 flex-col gap-2 p-4';
  const titleClassName = isSmall
    ? 'w-full truncate text-[18px] font-extrabold leading-[1.2] tracking-[-0.02em] text-ink'
    : 'w-full truncate text-[21px] font-extrabold leading-[1.2] tracking-[-0.02em] text-ink';
  const descriptionClassName = isSmall
    ? 'line-clamp-2 break-words text-[13px] leading-[1.5] text-[#6b7280] dark:text-[#9badcf]'
    : 'line-clamp-2 break-words text-[14px] leading-[1.5] text-[#6b7280] dark:text-[#9badcf]';
  const descriptionTagClassName = isSmall
    ? 'mx-0.5 inline-flex rounded-full bg-violet-50 px-1 py-0 text-[12px] font-semibold text-violet-600 dark:bg-violet-500/15 dark:text-violet-300'
    : 'mx-0.5 inline-flex rounded-full bg-violet-50 px-1.5 py-0 font-semibold text-violet-600 dark:bg-violet-500/15 dark:text-violet-300';
  const metaRowClassName = isSmall
    ? 'flex flex-wrap items-center gap-1.5 text-[12px] text-[#6b7280] dark:text-[#9badcf]'
    : 'flex flex-wrap items-center gap-2 text-[13px] text-[#6b7280] dark:text-[#9badcf]';
  const neutralMetaChipClassName = isSmall
    ? 'inline-flex items-center gap-1 rounded-full bg-[#f7f8ff] px-2 py-0.5 dark:bg-[rgba(148,163,184,0.16)]'
    : 'inline-flex items-center gap-1 rounded-full bg-[#f7f8ff] px-2.5 py-1 dark:bg-[rgba(148,163,184,0.16)]';
  const likesChipClassName = isSmall
    ? 'inline-flex items-center gap-1 rounded-full bg-[#f7f8ff] px-2 py-0.5 font-semibold dark:bg-[rgba(148,163,184,0.16)]'
    : 'inline-flex items-center gap-1 rounded-full bg-[#f7f8ff] px-2.5 py-1 font-semibold dark:bg-[rgba(148,163,184,0.16)]';
  const topBadgeOffsetClassName = isPublic === false ? (isSmall ? 'top-10' : 'top-12') : 'top-3';

  return (
    <>
      <Link to={to} className={cardClassName}>
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden">
          <img
            src={dishImageSrc(imageUrl, cloudinaryPresets.card)}
            alt={title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            onError={handleDishImageError}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[rgba(12,18,31,0.50)] via-[rgba(12,18,31,0.08)] to-transparent" />
          {isPublic === false && (
            <div className={draftBadgeClassName}>
              <Lock size={13} />
              {t('recipe.card.draftBadge')}
            </div>
          )}
          {isPopular ? (
            <div
              className={`absolute left-3 ${topBadgeOffsetClassName} inline-flex items-center gap-1 rounded-full border border-white/60 bg-[linear-gradient(135deg,rgba(244,240,255,0.96),rgba(230,238,255,0.94))] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6d5df6] shadow-[0_8px_18px_rgba(105,93,246,0.18)] backdrop-blur dark:border-white/12 dark:bg-[linear-gradient(135deg,rgba(91,75,214,0.30),rgba(59,130,246,0.24))] dark:text-[#c9c2ff] dark:shadow-[0_10px_22px_rgba(35,26,112,0.34)]`}
            >
              <Flame size={12} className="fill-current" />
              {t('search.popular')}
            </div>
          ) : null}
          {safeRating > 0 || safeRatingCount > 0 ? (
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-white/35 bg-[rgba(15,23,42,0.48)] px-2.5 py-1 text-[12px] font-bold text-white shadow-sm backdrop-blur">
              <Star size={12} className="fill-current text-[#8670ff]" />
              {safeRating > 0 ? safeRating.toFixed(1) : '0.0'}
              {safeRatingCount > 0 ? (
                <span className="text-[11px] text-white/80">
                  ({toDisplayCount(safeRatingCount)})
                </span>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            disabled={currentIsTogglingFavorite}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (onToggleFavorite) {
                onToggleFavorite();
                return;
              }
              void handleInternalFavorite();
            }}
            className={favoriteButtonClassName}
            aria-label={
              currentFavorited ? t('recipe.card.manageSaveAria') : t('recipe.card.favoriteAria')
            }
          >
            {currentIsTogglingFavorite ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Heart size={15} className={currentFavorited ? 'fill-current text-[#ef4444]' : ''} />
            )}
          </button>

          {user && authorId && user.uid !== authorId && (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setReportModalOpen(true);
              }}
              className={reportButtonClassName}
              title={t('recipe.card.reportTitle')}
            >
              <Flag size={15} />
            </button>
          )}
        </div>

        <div className={contentWrapperClassName}>
          <h3 className={titleClassName}>{title}</h3>

          {displayDescription ? (
            <p className={descriptionClassName}>
              {(() => {
                const parts = displayDescription.split(/(#[\p{L}\p{N}_]+)/gu);
                return parts.map((part, index) => {
                  if (part.startsWith('#')) {
                    return (
                      <span key={index} className={descriptionTagClassName}>
                        {part}
                      </span>
                    );
                  }
                  return <span key={index}>{part}</span>;
                });
              })()}
            </p>
          ) : null}

          <div className="mt-auto flex min-w-0 items-center gap-2.5 pt-1">
            <UserAvatar
              src={authorAvatarUrl}
              name={displayAuthor}
              size="sm"
              className="h-10 w-10 border border-white/70 ring-1 ring-[#dfe7ff] dark:border-[#31415e] dark:ring-[#2a3958]"
            />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-ink">{displayAuthor}</p>
              <p className="truncate text-[11px] text-[#7b86a3] dark:text-[#8ea3ca]">
                {authorMetaText}
              </p>
            </div>
          </div>
        </div>
      </Link>

      <ReportContentModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        reportTargetType="recipe"
        reportTargetId={recipeId}
      />
      {isUsingInternalFavoriteLogic ? (
        <SaveToCollectionModal
          open={isCollectionModalOpen && Boolean(recipeId)}
          onClose={() => setIsCollectionModalOpen(false)}
          targetType="recipe"
          targetId={recipeId}
          onSavedChange={handleInternalCollectionSavedChange}
        />
      ) : null}
    </>
  );
};

export default RecipeCard;
