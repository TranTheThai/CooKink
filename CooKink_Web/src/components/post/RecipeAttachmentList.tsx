import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { PostRecipeLayout } from '../../types/postRecipeLayout';
import type { RecipeAttachment } from './types';
import AttachedRecipesGrid from './attached-recipes/AttachedRecipesGrid';
import { getRecipeDetailPath } from '../../utils/recipeIdentity';

type RecipeAttachmentListProps = {
  recipes: RecipeAttachment[];
  postHref?: string;
  recipeLayout?: PostRecipeLayout | string | null;
};

const RecipeAttachmentList: React.FC<RecipeAttachmentListProps> = ({
  recipes,
  postHref,
  recipeLayout,
}) => {
  const navigate = useNavigate();

  if (!recipes.length) return null;

  const openPostDetail = (recipe?: RecipeAttachment) => {
    const recipeId = recipe?.id;
    const fallbackTarget = getRecipeDetailPath(recipe) || (recipeId ? `/recipe/${recipeId}` : '');
    const target = postHref
      ? recipeId
        ? `${postHref}?recipeId=${encodeURIComponent(recipeId)}`
        : postHref
      : fallbackTarget;
    if (!target) return;
    navigate(target);
  };

  return (
    <AttachedRecipesGrid
      recipes={recipes}
      recipeLayout={recipeLayout}
      onRecipeClick={(recipe) => openPostDetail(recipe)}
      onOverflowClick={() => openPostDetail()}
    />
  );
};

export default RecipeAttachmentList;
