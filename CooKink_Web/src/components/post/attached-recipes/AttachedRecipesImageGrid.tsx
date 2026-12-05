import React from 'react';
import RecipeAttachmentCard from '../RecipeAttachmentCard';
import type { AttachedRecipesLayoutProps } from './types';

const AttachedRecipesImageGrid: React.FC<AttachedRecipesLayoutProps> = ({
  recipes,
  overflowCount,
  onRecipeClick,
  onOverflowClick,
}) => {
  if (!recipes.length) return null;

  const isSingleRecipe = recipes.length === 1;

  return (
    <div
      className={`grid grid-cols-1 gap-3 ${
        isSingleRecipe ? 'justify-items-center' : 'sm:grid-cols-2'
      }`.trim()}
    >
      {recipes.map((recipe, index) => {
        const hasOverflow = overflowCount > 0 && index === recipes.length - 1;
        return (
          <div
            key={recipe.id || `${recipe.title || recipe.name || 'recipe'}-${index}`}
            className={isSingleRecipe ? 'w-full sm:w-[72%] lg:w-[64%]' : 'w-full'}
          >
            <RecipeAttachmentCard
              recipe={recipe}
              variant="grid"
              largeGrid={isSingleRecipe}
              onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
              overlayCount={hasOverflow ? overflowCount : 0}
              onOverlayClick={hasOverflow ? onOverflowClick : undefined}
            />
          </div>
        );
      })}
    </div>
  );
};

export default AttachedRecipesImageGrid;
