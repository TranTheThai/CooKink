import type { RecipeAttachment } from '../types';

export type AttachedRecipesLayoutProps = {
  recipes: RecipeAttachment[];
  overflowCount: number;
  onRecipeClick?: (recipe: RecipeAttachment) => void;
  onOverflowClick?: () => void;
};
