import React from 'react';
import { Paperclip } from 'lucide-react';
import i18n from '../../../i18n';
import type { RecipeAttachment } from '../types';
import type { PostRecipeLayout } from '../../../types/postRecipeLayout';
import { normalizePostRecipeLayout } from '../../../types/postRecipeLayout';
import AttachedRecipesFeatured from './AttachedRecipesFeatured';
import AttachedRecipesHorizontalGrid from './AttachedRecipesHorizontalGrid';
import AttachedRecipesImageGrid from './AttachedRecipesImageGrid';
import AttachedRecipesStack from './AttachedRecipesStack';

type AttachedRecipesGridProps = {
  recipes: RecipeAttachment[];
  recipeLayout?: PostRecipeLayout | string | null;
  onRecipeClick?: (recipe: RecipeAttachment) => void;
  onOverflowClick?: () => void;
  showAttachmentBadge?: boolean;
  className?: string;
};

const MAX_VISIBLE_RECIPES = 3;
const HORIZONTAL_GRID_MAX_VISIBLE_RECIPES = 4;
const IMAGE_GRID_MAX_VISIBLE_RECIPES = 4;

const resolveRecipesForLayout = (recipes: RecipeAttachment[], layout: string) => {
  const safeRecipes = Array.isArray(recipes) ? recipes : [];
  
  if (layout === 'stack') {
    if (safeRecipes.length <= 5) {
      return {
        visibleRecipes: safeRecipes,
        overflowCount: 0,
      };
    }
    return {
      visibleRecipes: safeRecipes.slice(0, 5),
      overflowCount: safeRecipes.length - 4,
    };
  }

  if (layout === 'featured') {
    if (safeRecipes.length <= MAX_VISIBLE_RECIPES) {
      return {
        visibleRecipes: safeRecipes,
        overflowCount: 0,
      };
    }

    return {
      visibleRecipes: safeRecipes.slice(0, MAX_VISIBLE_RECIPES),
      overflowCount: safeRecipes.length - MAX_VISIBLE_RECIPES,
    };
  }

  if (layout === 'horizontal-grid') {
    if (safeRecipes.length <= HORIZONTAL_GRID_MAX_VISIBLE_RECIPES) {
      return {
        visibleRecipes: safeRecipes,
        overflowCount: 0,
      };
    }

    return {
      visibleRecipes: safeRecipes.slice(0, HORIZONTAL_GRID_MAX_VISIBLE_RECIPES),
      overflowCount: safeRecipes.length - HORIZONTAL_GRID_MAX_VISIBLE_RECIPES,
    };
  }

  if (layout === 'image-grid') {
    if (safeRecipes.length <= IMAGE_GRID_MAX_VISIBLE_RECIPES) {
      return {
        visibleRecipes: safeRecipes,
        overflowCount: 0,
      };
    }

    return {
      visibleRecipes: safeRecipes.slice(0, IMAGE_GRID_MAX_VISIBLE_RECIPES),
      overflowCount: safeRecipes.length - IMAGE_GRID_MAX_VISIBLE_RECIPES,
    };
  }

  if (safeRecipes.length <= MAX_VISIBLE_RECIPES) {
    return {
      visibleRecipes: safeRecipes,
      overflowCount: 0,
    };
  }

  return {
    visibleRecipes: [...safeRecipes.slice(0, MAX_VISIBLE_RECIPES), safeRecipes[MAX_VISIBLE_RECIPES]],
    overflowCount: safeRecipes.length - MAX_VISIBLE_RECIPES,
  };
};

const AttachedRecipesGrid: React.FC<AttachedRecipesGridProps> = ({
  recipes,
  recipeLayout,
  onRecipeClick,
  onOverflowClick,
  showAttachmentBadge = true,
  className = '',
}) => {
  if (!recipes.length) return null;

  const layout = normalizePostRecipeLayout(recipeLayout);
  const { visibleRecipes, overflowCount } = resolveRecipesForLayout(recipes, layout);

  const sharedProps = {
    recipes: visibleRecipes,
    overflowCount,
    onRecipeClick,
    onOverflowClick,
  };

  let content: React.ReactNode = null;

  if (layout === 'image-grid') {
    content = <AttachedRecipesImageGrid {...sharedProps} />;
  } else if (layout === 'featured') {
    content = <AttachedRecipesFeatured {...sharedProps} />;
  } else if (layout === 'stack') {
    content = <AttachedRecipesStack {...sharedProps} />;
  } else {
    content = <AttachedRecipesHorizontalGrid {...sharedProps} />;
  }

  return (
    <section className={`mt-4 ${className}`.trim()}>
      {content}
      {showAttachmentBadge ? (
        <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-600 dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
          <Paperclip size={16} />
          {i18n.t('post.attachedRecipes.count', { count: recipes.length })}
        </div>
      ) : null}
    </section>
  );
};

export default AttachedRecipesGrid;
