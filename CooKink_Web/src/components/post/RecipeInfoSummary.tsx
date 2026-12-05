import React, { useMemo } from 'react';
import { BookOpen, ChefHat, Clock3, Eye, Star, UserRound } from 'lucide-react';
import i18n from '../../i18n';
import { formatServings } from '../../utils/servingParser';
import type { RecipeAttachment } from './types';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { formatCompactNumber } from '../../utils/formatCompactNumber';

type RecipeInfoSummaryProps = {
  recipe: RecipeAttachment;
  onOpenRecipe?: (recipe: RecipeAttachment) => void;
};

const toDisplayRating = (value: RecipeAttachment['rating']) => {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed >= 0) return parsed.toFixed(1).replace(/\.0$/, '');
  if (typeof value === 'string' && value.trim()) return value.trim();
  return i18n.t('post.recipeInfo.unknownValue');
};

const toDisplayViews = (value: RecipeAttachment['views']) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return i18n.t('post.recipeInfo.unknownViews');
  return i18n.t('post.recipeInfo.views', { count: formatCompactNumber(parsed) });
};

const toDisplayCookTime = (value: RecipeAttachment['cookingTime']) => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return i18n.t('post.recipeInfo.cookTimeMinutes', { count: Math.round(value) });
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  return i18n.t('post.recipeInfo.unknownCookTime');
};

const toIngredientNames = (value: RecipeAttachment['ingredients']) => {
  if (!Array.isArray(value)) return [];
  const names = value
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (!item || typeof item !== 'object') return '';
      return (item.ingredientName || '').trim();
    })
    .filter(Boolean);

  return Array.from(new Set(names));
};

const RecipeInfoSummary: React.FC<RecipeInfoSummaryProps> = ({ recipe, onOpenRecipe }) => {
  const title =
    recipe.title?.trim() || recipe.name?.trim() || i18n.t('post.recipeInfo.untitledRecipe');
  const ingredientNames = toIngredientNames(recipe.ingredients);
  const hasIngredients = ingredientNames.length > 0;
  const ingredientText = useMemo(() => ingredientNames.join(' • '), [ingredientNames]);
  const hasImage = Boolean(recipe.image && recipe.image.trim());

  return (
    <div className="post-detail-recipe-summary rounded-[20px] border border-slate-200/70 bg-white/95 p-3.5 shadow-[0_14px_40px_rgba(99,102,241,0.14)] backdrop-blur dark:border-[#33415f] dark:bg-[#121b2f]/95 dark:shadow-[0_18px_46px_rgba(0,0,0,0.42)] sm:p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-indigo-50 dark:bg-indigo-500/15 sm:h-[76px] sm:w-[76px]">
            {hasImage ? (
              <img
                src={dishImageSrc(recipe.image, cloudinaryPresets.tile)}
                alt={title}
                className="h-full w-full object-cover"
                onError={handleDishImageError}
              />
            ) : (
              <ChefHat size={24} className="text-indigo-500" />
            )}
          </div>

          <div className="min-w-0 flex-1 text-left">
            <h3 className="line-clamp-1 text-[20px] font-extrabold leading-[1.2] tracking-[-0.01em] text-slate-900 dark:text-[#f4f7ff] sm:text-[22px]">
              {title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-500 dark:text-[#9cadcf]">
              <span className="inline-flex items-center gap-1.5">
                <Star size={15} className="text-[#8670ff] fill-current" />
                <span>{toDisplayRating(recipe.rating)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye size={15} />
                <span>{toDisplayViews(recipe.views)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={15} />
                <span>{toDisplayCookTime(recipe.cookingTime)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserRound size={15} />
                <span>{formatServings(recipe.servings)}</span>
              </span>
            </div>

            <div className="mt-1.5 flex items-center gap-2 text-[14px] leading-5 text-slate-800 dark:text-[#dce6ff]">
              <span className="shrink-0 font-semibold">
                {i18n.t('post.recipeInfo.ingredientsLabel')}
              </span>
              <span
                className="line-clamp-1 min-w-0 flex-1"
                title={
                  hasIngredients
                    ? ingredientText
                    : i18n.t('post.recipeInfo.ingredientsMissingTitle')
                }
              >
                {hasIngredients ? ingredientText : i18n.t('post.recipeInfo.ingredientsMissing')}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenRecipe?.(recipe)}
          className="inline-flex h-[50px] w-full items-center justify-center gap-1.5 rounded-[16px] bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-600 px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(99,102,241,0.35)] transition hover:-translate-y-[1px] hover:shadow-[0_14px_30px_rgba(99,102,241,0.42)] sm:w-auto sm:min-w-[200px]"
        >
          <BookOpen size={16} />
          {i18n.t('post.recipeInfo.openRecipe')}
        </button>
      </div>
    </div>
  );
};

export default RecipeInfoSummary;
