import React from 'react';
import { type PostRecipeLayout } from '../../../services/posts';
import { type RecipeItem } from '../../../services/recipes';
import AttachedRecipesHorizontalGrid from './AttachedRecipesHorizontalGrid';
import AttachedRecipesImageGrid from './AttachedRecipesImageGrid';
import AttachedRecipesFeatured from './AttachedRecipesFeatured';
import AttachedRecipesStack from './AttachedRecipesStack';

export interface AttachedRecipesRendererProps {
  recipes?: RecipeItem[] | any[];
  layout?: PostRecipeLayout;
  postId?: string;
}

export default function AttachedRecipesRenderer({ recipes, layout, postId }: AttachedRecipesRendererProps) {
  if (!recipes || recipes.length === 0) return null;

  // Filter out invalid items (like primitive IDs if they weren't populated)
  const validRecipes = recipes.filter(r => typeof r === 'object' && r !== null);
  if (validRecipes.length === 0) return null;

  switch (layout) {
    case 'image-grid':
      return <AttachedRecipesImageGrid recipes={validRecipes} postId={postId} />;
    case 'featured':
      return <AttachedRecipesFeatured recipes={validRecipes} postId={postId} />;
    case 'stack':
      return <AttachedRecipesStack recipes={validRecipes} postId={postId} />;
    case 'horizontal-grid':
    default:
      return <AttachedRecipesHorizontalGrid recipes={validRecipes} postId={postId} />;
  }
}
