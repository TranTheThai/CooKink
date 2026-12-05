import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import CarouselArrowButton from '../carousel/CarouselArrowButton';
import CarouselCountBadge from '../carousel/CarouselCountBadge';
import CarouselDots from '../carousel/CarouselDots';
import { useCarousel } from '../carousel/useCarousel';
import RecipeInfoSummary from '../post/RecipeInfoSummary';
import type { RecipeAttachment } from '../post/types';

type AttachedRecipeCarouselProps = {
  recipes: RecipeAttachment[];
  initialRecipeId?: string;
  onOpenRecipe?: (recipe: RecipeAttachment) => void;
  className?: string;
  showCountBadge?: boolean;
  showDots?: boolean;
};

const AttachedRecipeCarousel: React.FC<AttachedRecipeCarouselProps> = ({
  recipes,
  initialRecipeId,
  onOpenRecipe,
  className,
  showCountBadge = true,
  showDots = true,
}) => {
  const { t } = useTranslation();
  const recipeList = Array.isArray(recipes) ? recipes : [];
  const initialIndex = useMemo(() => {
    if (recipeList.length === 0) return 0;
    if (!initialRecipeId) return 0;
    const found = recipeList.findIndex(
      (item) => item.id === initialRecipeId || item.shortId === initialRecipeId,
    );
    return found >= 0 ? found : 0;
  }, [initialRecipeId, recipeList]);

  const { currentIndex, hasMultiple, next, previous, goTo } = useCarousel(recipeList.length, initialIndex);

  useEffect(() => {
    if (!initialRecipeId || recipeList.length === 0) return;
    goTo(initialIndex);
  }, [goTo, initialIndex, initialRecipeId, recipeList.length]);

  if (recipeList.length === 0) {
    return (
      <div className="mt-3 rounded-[18px] border border-dashed border-slate-300 bg-slate-50/80 px-4 py-3 text-[13px] text-slate-500 dark:border-[#33415f] dark:bg-[#172237]/80 dark:text-[#9cadcf]">
        {t('recipe.attachedCarousel.emptyMessage')}
      </div>
    );
  }

  const safeIndex = Math.min(Math.max(currentIndex, 0), recipeList.length - 1);
  const activeRecipe = recipeList[safeIndex];
  if (!activeRecipe) return null;

  const title = activeRecipe.title?.trim() || activeRecipe.name?.trim() || t('recipe.attachedCarousel.untitledRecipe');

  return (
    <div className={className || ''}>
      <div className="mt-3">
        <div className="group relative overflow-hidden rounded-[28px] border border-slate-200/70 shadow-[0_12px_30px_rgba(15,23,42,0.10)] dark:border-[#33415f] dark:shadow-[0_18px_46px_rgba(0,0,0,0.38)]">
          <div className="relative w-full">
            <button
              type="button"
              onClick={() => onOpenRecipe?.(activeRecipe)}
              className="block w-full"
              aria-label={title}
            >
              <img
                src={dishImageSrc(activeRecipe.image, cloudinaryPresets.step)}
                alt={title}
                className="h-[220px] w-full object-cover transition duration-300 group-hover:scale-[1.01] sm:h-[270px] lg:h-[320px]"
                onError={handleDishImageError}
              />
            </button>

            {hasMultiple ? (
              <>
                <CarouselArrowButton
                  direction="left"
                  onClick={(event) => {
                    event.stopPropagation();
                    previous();
                  }}
                  ariaLabel={t('recipe.attachedCarousel.previousAria')}
                />
                <CarouselArrowButton
                  direction="right"
                  onClick={(event) => {
                    event.stopPropagation();
                    next();
                  }}
                  ariaLabel={t('recipe.attachedCarousel.nextAria')}
                />
              </>
            ) : null}

            {showCountBadge && hasMultiple ? (
              <CarouselCountBadge
                count={recipeList.length}
                label={t('recipe.attachedCarousel.countLabel', { count: recipeList.length })}
              />
            ) : null}
            {showDots && hasMultiple ? (
              <CarouselDots
                total={recipeList.length}
                activeIndex={safeIndex}
                onSelect={goTo}
                position="top"
              />
            ) : null}
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-8 px-2 sm:-mt-10 sm:px-5 lg:-mt-12 lg:px-6">
        <RecipeInfoSummary recipe={activeRecipe} onOpenRecipe={onOpenRecipe} />
      </div>
    </div>
  );
};

export default AttachedRecipeCarousel;
