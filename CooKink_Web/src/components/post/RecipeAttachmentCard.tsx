import React from 'react';
import { Bookmark, ChefHat, Clock3, Flame, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RecipeAttachment } from './types';
import UserAvatar from '../ui/UserAvatar';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { formatServings } from '../../utils/servingParser';

type RecipeAttachmentCardProps = {
  recipe: RecipeAttachment;
  variant?: 'horizontal' | 'grid' | 'featured';
  fillHeight?: boolean;
  largeHorizontal?: boolean;
  largeGrid?: boolean;
  overlayCount?: number;
  onClick?: (recipe: RecipeAttachment) => void;
  onOverlayClick?: () => void;
};

const toDisplayCookTime = (
  value: RecipeAttachment['cookingTime'],
  translate: (key: string, options?: Record<string, unknown>) => string,
) => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return translate('post.recipeAttachment.cookTimeMinutes', { count: Math.round(value) });
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  return translate('post.recipeAttachment.unknownCookTime');
};

const toIngredientNames = (value: RecipeAttachment['ingredients']) => {
  if (!Array.isArray(value)) return [];

  return Array.from(
    new Set(
      value
        .map((ingredient) => {
          if (typeof ingredient === 'string') return ingredient.trim();
          if (!ingredient || typeof ingredient !== 'object') return '';
          return (ingredient.ingredientName || ingredient.name || '').trim();
        })
        .filter(Boolean),
    ),
  );
};

const RecipeAttachmentCard: React.FC<RecipeAttachmentCardProps> = ({
  recipe,
  variant = 'grid',
  fillHeight = true,
  largeHorizontal = false,
  largeGrid = false,
  overlayCount = 0,
  onClick,
  onOverlayClick,
}) => {
  const { t } = useTranslation();
  const title = recipe.title?.trim() || t('post.recipeAttachment.untitledRecipe');
  const description = recipe.description?.trim() || '';
  const difficulty = recipe.difficulty?.trim() || t('search.easy');
  const cookTime = toDisplayCookTime(recipe.cookingTime, t);
  const servings = formatServings(recipe.servings);
  const displayServings = servings === '-- phần' ? null : servings;
  const authorName = recipe.authorName?.trim() || t('post.recipeAttachment.unknownAuthor');
  const authorHandle = recipe.authorHandle?.trim() || '';
  const ingredientNames = toIngredientNames(recipe.ingredients);
  const ingredientSummary =
    ingredientNames.length > 0
      ? ingredientNames.slice(0, 6).join(' • ')
      : t('post.recipeAttachment.ingredientsMissing');
  const isHorizontal = variant === 'horizontal';
  const isFeatured = variant === 'featured';
  const hasOverlay = overlayCount > 0;

  const content = isHorizontal ? (
    <div className={largeHorizontal ? 'flex min-h-[220px] flex-col sm:flex-row' : 'flex'}>
      <div
        className={
          largeHorizontal
            ? 'relative aspect-[16/10] w-full shrink-0 overflow-hidden sm:h-[220px] sm:w-[330px] md:h-[240px] md:w-[380px]'
            : 'relative h-[140px] w-[180px] shrink-0 overflow-hidden'
        }
      >
        <img
          src={dishImageSrc(recipe.image, cloudinaryPresets.card)}
          alt={title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          onError={handleDishImageError}
        />
      </div>
      <div
        className={
          largeHorizontal
            ? 'flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-5'
            : 'flex min-w-0 flex-1 flex-col p-3'
        }
      >
        <div
          className={
            largeHorizontal
              ? 'line-clamp-2 text-[18px] font-extrabold leading-[1.25] text-ink md:text-[22px]'
              : 'line-clamp-2 text-[15px] font-extrabold leading-[1.3] text-ink md:text-[16px]'
          }
        >
          {title}
        </div>
        <div
          className={
            largeHorizontal
              ? 'mt-3 flex flex-wrap items-center gap-3 text-[13px] font-semibold text-muted md:text-[14px]'
              : 'mt-2 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-muted'
          }
        >
          <span className="inline-flex items-center gap-1">
            <Clock3 size={13} />
            {cookTime}
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame size={13} />
            {difficulty}
          </span>
          {displayServings ? (
            <div className="flex items-center gap-1.5">
              <Users size={16} className="text-muted-foreground/80" />
              {displayServings}
            </div>
          ) : null}
        </div>
        {description ? (
          <p
            className={
              largeHorizontal
                ? 'mt-3 line-clamp-3 text-[13px] leading-[1.55] text-muted md:text-[14px]'
                : 'mt-2 line-clamp-2 text-[12px] leading-[1.4] text-muted'
            }
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  ) : isFeatured ? (
    <div className={fillHeight ? 'flex h-full flex-col' : 'flex flex-col'}>
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden">
        <img
          src={dishImageSrc(recipe.image, cloudinaryPresets.card)}
          alt={title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          onError={handleDishImageError}
        />
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <div className="line-clamp-2 text-[17px] font-extrabold leading-[1.25] text-ink md:text-[19px]">
          {title}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] font-semibold text-muted md:text-[13px]">
          <span className="inline-flex items-center gap-1">
            <Clock3 size={14} />
            {cookTime}
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame size={14} />
            {difficulty}
          </span>
          {displayServings ? (
            <div className="flex items-center gap-1">
              <Users size={14} className="opacity-70" />
              {displayServings}
            </div>
          ) : null}
        </div>
        {description ? (
          <p className="mt-2 line-clamp-1 text-[12px] leading-[1.5] text-muted md:text-[13px]">
            {description}
          </p>
        ) : null}
        <div className="mt-3 grid gap-2 text-[12px] font-semibold text-muted md:text-[13px]">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar
              src={recipe.authorAvatar}
              name={authorHandle ? `${authorName}|${authorHandle}` : authorName}
              size="sm"
              className="!h-9 !w-9 text-[11px]"
            />
            <div className="min-w-0">
              <div className="truncate text-[13px] font-extrabold leading-tight text-ink">
                {authorName}
              </div>
              <div className="mt-0.5 truncate text-[12px] font-semibold leading-tight text-muted">
                {authorHandle || t('post.recipeAttachment.authorLabel')}
              </div>
            </div>
          </div>
          <div className="flex min-w-0 items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
            <ChefHat size={14} className="mt-0.5 shrink-0 text-[#6C63FF]" />
            <span className="shrink-0">{t('post.recipeAttachment.ingredientsLabel')}</span>
            <span className="min-w-0 line-clamp-1 text-ink">{ingredientSummary}</span>
          </div>
        </div>
      </div>
    </div>
  ) : (
    <>
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        <img
          src={dishImageSrc(recipe.image, cloudinaryPresets.tile)}
          alt={title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          onError={handleDishImageError}
        />
      </div>
      <div className={largeGrid ? 'p-4' : 'p-3'}>
        <div
          className={
            largeGrid
              ? 'line-clamp-2 text-[17px] font-extrabold leading-[1.25] text-ink md:text-[20px]'
              : 'line-clamp-2 text-[14px] font-extrabold leading-[1.3] text-ink md:text-[15px]'
          }
        >
          {title}
        </div>
        <div
          className={
            largeGrid
              ? 'mt-3 flex flex-wrap items-center gap-3 text-[12px] font-semibold text-muted md:text-[13px]'
              : 'mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted md:text-[12px]'
          }
        >
          <span className="inline-flex items-center gap-1">
            <Clock3 size={12} />
            {cookTime}
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame size={12} />
            {difficulty}
          </span>
        </div>
      </div>
    </>
  );

  const overlay = hasOverlay ? (
    onOverlayClick ? (
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onOverlayClick();
        }}
        className="absolute inset-0 grid place-items-center bg-[rgba(15,23,42,0.55)] backdrop-blur-[1.5px] transition hover:bg-[rgba(15,23,42,0.62)]"
        aria-label={t('post.recipeAttachment.openPostAria')}
      >
        <span className="text-center text-white">
          <span className="block text-[34px] font-bold leading-none">+{overlayCount}</span>
          <span className="mt-1 block text-[12px] font-semibold tracking-wide">{t('post.recipeAttachment.moreRecipes')}</span>
        </span>
      </button>
    ) : (
      <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[rgba(15,23,42,0.55)] backdrop-blur-[1.5px]">
        <span className="text-center text-white">
          <span className="block text-[34px] font-bold leading-none">+{overlayCount}</span>
          <span className="mt-1 block text-[12px] font-semibold tracking-wide">{t('post.recipeAttachment.moreRecipes')}</span>
        </span>
      </div>
    )
  ) : null;

  const bookmarkBadge = recipe.saved ? (
    <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/92 text-[#7f67ff] shadow-[0_8px_16px_rgba(15,23,42,0.2)]">
      <Bookmark size={14} />
    </span>
  ) : null;

  const baseClass =
    'group relative block overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white shadow-[0_8px_18px_rgba(120,120,160,0.08)] transition-[transform,box-shadow,border-color] duration-250 ease-out hover:-translate-y-0.5 hover:border-[#8fa8ff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.2),0_16px_30px_rgba(108,99,255,0.18)] dark:border-[#5f6f98]/55 dark:bg-[#18233a] dark:shadow-[0_10px_24px_rgba(2,6,23,0.5)] dark:hover:border-[#8aa0d8] dark:hover:shadow-[0_0_0_2px_rgba(138,160,216,0.22),0_18px_34px_rgba(30,64,175,0.28)]';
  const cardClass = `${baseClass}${isFeatured && fillHeight ? ' h-full' : ''}`;

  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onClick(recipe)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onClick(recipe);
          }
        }}
        className={`${cardClass} w-full cursor-pointer text-left`}
      >
        {content}
        {bookmarkBadge}
        {overlay}
      </div>
    );
  }

  if (recipe.href) {
    return (
      <Link to={recipe.href} className={cardClass}>
        {content}
        {bookmarkBadge}
        {overlay}
      </Link>
    );
  }

  return (
    <div className={cardClass}>
      {content}
      {bookmarkBadge}
      {overlay}
    </div>
  );
};

export default RecipeAttachmentCard;
