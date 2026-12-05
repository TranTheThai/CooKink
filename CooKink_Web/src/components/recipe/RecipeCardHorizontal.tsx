import { Link } from 'react-router-dom';
import { Clock3, Heart, Loader2, Star, Users, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import UserAvatar from '../ui/UserAvatar';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { formatCompactNumber } from '../../utils/formatCompactNumber';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import { formatServings } from '../../utils/servingParser';
import type { Serving } from '../../services/recipes';

export type RecipeCardHorizontalProps = {
  to: string;
  title: string;
  imageUrl: string;
  description?: string;
  time?: number | string | null;
  likes?: number;
  views?: number;
  rating?: number;
  ratingCount?: number;
  favorited?: boolean;
  isTogglingFavorite?: boolean;
  onToggleFavorite?: () => void;
  tags?: string[];
  ingredients?: string[];
  servings?: Serving | string | number | null;
  servingsText?: string;
  authorName?: string;
  authorAvatarUrl?: string;
  createdAt?: string;
  isPopular?: boolean;
};

const toFiniteNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const clampText = (value: string, maxLength = 180) => {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
};

const toDisplayCount = (value: unknown) => formatCompactNumber(Math.max(Number(value) || 0, 0));

const toDisplayTime = (value: unknown, minuteUnit: string) => {
  const parsed = toFiniteNumber(value);
  if (parsed !== null && parsed > 0) {
    return `${Math.round(parsed)} ${minuteUnit}`;
  }

  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return '--';

  const minuteMatch = text.match(/^(\d+)\s*(m|min|mins|minute|minutes)$/i);
  if (minuteMatch) {
    return `${minuteMatch[1]} ${minuteUnit}`;
  }

  return text;
};

const normalizeKeyword = (value: string) =>
  value
    .trim()
    .replace(/^#+/, '')
    .replace(/[.,!?;:]+$/, '');

const filterKeyword = (value: string) => {
  const normalized = normalizeKeyword(value);
  return normalized.length > 0 && !/\d+\s*kcal/i.test(normalized);
};

const RecipeCardHorizontal: React.FC<RecipeCardHorizontalProps> = ({
  to,
  title,
  imageUrl,
  description = '',
  time,
  likes = 0,
  views = 0,
  rating = 0,
  ratingCount = 0,
  favorited = false,
  isTogglingFavorite = false,
  onToggleFavorite,
  tags = [],
  ingredients = [],
  servings,
  servingsText,
  authorName,
  authorAvatarUrl,
  createdAt,
  isPopular = false,
}) => {
  const { t } = useTranslation();
  const displayTime = toDisplayTime(time, t('recipe.card.minuteUnit'));
  const displayServings = servingsText || formatServings(servings);
  const displayAuthor = (authorName || '').trim() || t('recipe.card.communityAuthor');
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
      (Array.isArray(ingredients) && ingredients[0]) || t('recipe.card.defaultTag');
  }
  const displayDescription = clampText(finalDescriptionText, 180);
  const timeAgo = createdAt ? formatTimeAgo(createdAt) : '';
  const safeRating = toFiniteNumber(rating) ?? 0;
  const safeRatingCount = toFiniteNumber(ratingCount) ?? 0;
  const authorMetaText = [t('recipe.card.views', { count: toDisplayCount(views) }), timeAgo]
    .filter(Boolean)
    .join(' - ');
  const popularBadgeClassName =
    'absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/60 bg-[linear-gradient(135deg,rgba(244,240,255,0.96),rgba(230,238,255,0.94))] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6d5df6] shadow-[0_8px_18px_rgba(105,93,246,0.18)] backdrop-blur dark:border-white/12 dark:bg-[linear-gradient(135deg,rgba(91,75,214,0.30),rgba(59,130,246,0.24))] dark:text-[#c9c2ff] dark:shadow-[0_10px_22px_rgba(35,26,112,0.34)]';

  return (
    <Link
      to={to}
      className="group block overflow-hidden rounded-[24px] border border-[#ececf5] bg-[linear-gradient(180deg,#ffffff_0%,#fbfcff_100%)] shadow-[0_10px_22px_rgba(120,120,160,0.1)] transition duration-200 hover:-translate-y-1 hover:border-[#8fa8ff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.22),0_18px_34px_rgba(108,99,255,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fa8ff]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-[#566792]/60 dark:bg-[linear-gradient(180deg,#131d31_0%,#10192b_100%)] dark:shadow-[0_12px_28px_rgba(2,6,23,0.52)] dark:hover:border-[#8aa0d8] dark:hover:shadow-[0_0_0_2px_rgba(138,160,216,0.24),0_20px_36px_rgba(30,64,175,0.32)] dark:focus-visible:ring-[#8aa0d8]/55 dark:focus-visible:ring-offset-[#0f172a]"
    >
      <div className="flex items-stretch sm:h-[180px]">
        <div className="relative hidden h-full shrink-0 overflow-hidden bg-[#e9eefb] dark:bg-[#17243a] sm:block sm:aspect-[4/3]">
          <img
            src={dishImageSrc(imageUrl, cloudinaryPresets.card)}
            alt={title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            onError={handleDishImageError}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[rgba(12,18,31,0.50)] via-[rgba(12,18,31,0.08)] to-transparent" />

          {isPopular ? (
            <div className={popularBadgeClassName}>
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
        </div>

        <div className="flex min-h-[124px] min-w-0 flex-1 flex-col gap-2 p-3 sm:h-full sm:overflow-hidden sm:gap-2.5 sm:p-3.5 lg:p-4">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[17px] font-extrabold leading-[1.16] tracking-[-0.02em] text-ink sm:text-[18px] lg:text-[19px]">
                {title}
              </h3>
            </div>

            <button
              type="button"
              disabled={isTogglingFavorite}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onToggleFavorite?.();
              }}
              className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border shadow-[0_8px_18px_rgba(0,0,0,0.16)] backdrop-blur-sm transition disabled:cursor-not-allowed disabled:opacity-70 ${
                favorited
                  ? 'border-[#fecaca] bg-[#fee2e2]/95 text-[#ef4444] dark:border-red-300/45 dark:bg-[rgba(239,68,68,0.24)] dark:text-[#fda4af]'
                  : 'border-[#eef1f8] bg-white/95 text-[#94a3b8] hover:text-[#ef4444] dark:border-[#7d8ec0]/55 dark:bg-[rgba(14,23,41,0.9)] dark:text-[#9db0d6] dark:hover:text-[#fda4af]'
              }`}
              aria-label={
                favorited ? t('recipe.card.manageSaveAria') : t('recipe.card.favoriteAria')
              }
            >
              {isTogglingFavorite ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Heart size={15} className={favorited ? 'fill-current text-[#ef4444]' : ''} />
              )}
            </button>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[#e9eefb] dark:bg-[#17243a] sm:hidden">
            <img
              src={dishImageSrc(imageUrl, cloudinaryPresets.card)}
              alt={title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
              loading="lazy"
              onError={handleDishImageError}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[rgba(12,18,31,0.50)] via-[rgba(12,18,31,0.08)] to-transparent" />

            {isPopular ? (
              <div className={popularBadgeClassName}>
                <Flame size={12} className="fill-current" />
                {t('search.popular')}
              </div>
            ) : null}

            {safeRating > 0 || safeRatingCount > 0 ? (
              <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-white/35 bg-[rgba(15,23,42,0.48)] px-2.5 py-1 text-[12px] font-bold text-white shadow-sm backdrop-blur">
                <Star size={12} className="fill-current text-[#8670ff]" />
                {safeRating > 0 ? safeRating.toFixed(1) : '0.0'}
                {safeRatingCount > 0 ? (
                  <span className="text-white/80">({toDisplayCount(safeRatingCount)})</span>
                ) : null}
              </div>
            ) : null}
          </div>

          <p className="line-clamp-2 text-[12px] leading-[1.45] text-[#5f6c86] dark:text-[#9fb0d0] sm:text-[13px]">
            {(() => {
              const parts = displayDescription.split(/(#[\p{L}\p{N}_]+)/gu);
              return parts.map((part, index) => {
                if (part.startsWith('#')) {
                  return (
                    <span
                      key={index}
                      className="mx-0.5 inline-flex rounded-full bg-violet-50 px-1.5 py-0 font-semibold text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"
                    >
                      {part}
                    </span>
                  );
                }
                return <span key={index}>{part}</span>;
              });
            })()}
          </p>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f6f8ff] px-2 py-0.5 text-[10px] font-semibold text-[#5f6c86] dark:bg-[rgba(148,163,184,0.14)] dark:text-[#aebbd6] sm:text-[11px]">
              <Clock3 size={12} />
              {displayTime}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f6f8ff] px-2 py-0.5 text-[10px] font-semibold text-[#5f6c86] dark:bg-[rgba(148,163,184,0.14)] dark:text-[#aebbd6] sm:text-[11px]">
              <Users size={12} />
              {displayServings}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fff2f2] px-2 py-0.5 text-[10px] font-semibold text-[#d94b4b] dark:bg-[rgba(239,68,68,0.16)] dark:text-[#fda4af] sm:text-[11px]">
              <Heart size={12} />
              {toDisplayCount(likes)}
            </span>
          </div>

          <div className="mt-auto flex min-w-0 items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar
                src={authorAvatarUrl}
                name={displayAuthor}
                size="sm"
                className="border border-white/70 dark:border-[#31415e]"
              />
              <div className="min-w-0">
                <p className="truncate text-[12px] font-bold text-ink sm:text-[13px]">
                  {displayAuthor}
                </p>
                <p className="truncate text-[11px] text-[#7b86a3] dark:text-[#8ea3ca]">
                  {authorMetaText}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default RecipeCardHorizontal;
