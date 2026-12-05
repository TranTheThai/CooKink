import React from 'react';
import RecipeAttachmentCard from '../RecipeAttachmentCard';
import type { AttachedRecipesLayoutProps } from './types';

const AttachedRecipesFeatured: React.FC<AttachedRecipesLayoutProps> = ({
  recipes,
  overflowCount,
  onRecipeClick,
  onOverflowClick,
}) => {
  if (!recipes.length) return null;

  const featuredRecipe = recipes[0];
  const secondaryRecipes = recipes.slice(1);
  const shouldFillFeaturedHeight = secondaryRecipes.length >= 2;
  const hasSecondaryRecipes = secondaryRecipes.length > 0;

  if (!hasSecondaryRecipes) {
    return (
      <div className="grid justify-items-center gap-3">
        <div className="w-full min-w-0 lg:w-[63%]">
          <RecipeAttachmentCard
            recipe={featuredRecipe}
            variant="featured"
            fillHeight={false}
            onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(260px,1fr)] ${
        shouldFillFeaturedHeight ? 'lg:items-stretch' : 'lg:items-start'
      }`.trim()}
    >
      <div className="min-w-0">
        <RecipeAttachmentCard
          recipe={featuredRecipe}
          variant="featured"
          fillHeight={shouldFillFeaturedHeight}
          onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
        />
      </div>

      {secondaryRecipes.length > 0 ? (
        <div
          className={`grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-1 ${
            secondaryRecipes.length >= 2 ? 'lg:grid-rows-2' : ''
          }`.trim()}
        >
          {secondaryRecipes.map((recipe, index) => {
            const hasOverflow = overflowCount > 0 && index === secondaryRecipes.length - 1;
            return (
              <RecipeAttachmentCard
                key={recipe.id || `${recipe.title || recipe.name || 'recipe'}-${index + 1}`}
                recipe={recipe}
                variant="grid"
                onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
                overlayCount={hasOverflow ? overflowCount : 0}
                onOverlayClick={hasOverflow ? onOverflowClick : undefined}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export default AttachedRecipesFeatured;
