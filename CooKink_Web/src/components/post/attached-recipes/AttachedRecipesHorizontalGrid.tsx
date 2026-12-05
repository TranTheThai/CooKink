import React from 'react';
import RecipeAttachmentCard from '../RecipeAttachmentCard';
import type { AttachedRecipesLayoutProps } from './types';

const AttachedRecipesHorizontalGrid: React.FC<AttachedRecipesLayoutProps> = ({
  recipes,
  overflowCount,
  onRecipeClick,
  onOverflowClick,
}) => {
  if (!recipes.length) return null;

  const isSingleRecipe = recipes.length === 1;

  return (
    <div className={`grid grid-cols-1 gap-3 ${isSingleRecipe ? '' : 'sm:grid-cols-2'}`.trim()}>
      {recipes.map((recipe, index) => {
        const hasOverflow = overflowCount > 0 && index === recipes.length - 1;
        return (
          <RecipeAttachmentCard
            key={recipe.id || `${recipe.title || recipe.name || 'recipe'}-${index}`}
            recipe={recipe}
            variant="horizontal"
            largeHorizontal={isSingleRecipe}
            onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
            overlayCount={hasOverflow ? overflowCount : 0}
            onOverlayClick={hasOverflow ? onOverflowClick : undefined}
          />
        );
      })}
    </div>
  );
};

export default AttachedRecipesHorizontalGrid;
