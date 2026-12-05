import React from 'react';
import AttachedRecipeCarousel from '../recipe/AttachedRecipeCarousel';
import type { RecipeAttachment } from './types';

type PostRecipeCardProps = {
  recipes?: RecipeAttachment[];
  initialRecipeId?: string;
  onOpenRecipe?: (recipe: RecipeAttachment) => void;
};

const PostRecipeCard: React.FC<PostRecipeCardProps> = ({ recipes, initialRecipeId, onOpenRecipe }) => {
  const recipeList = Array.isArray(recipes) ? recipes : [];

  return (
    <AttachedRecipeCarousel
      recipes={recipeList}
      initialRecipeId={initialRecipeId}
      onOpenRecipe={onOpenRecipe}
    />
  );
};

export default PostRecipeCard;
