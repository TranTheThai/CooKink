import React, { useState } from 'react';
import type { CSSProperties } from 'react';
import RecipeAttachmentCard from '../RecipeAttachmentCard';
import type { AttachedRecipesLayoutProps } from './types';

type CardTransform = {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  zIndex: number;
};

const getBaseStackLayout = (count: number): CardTransform[] => {
  switch (count) {
    case 1:
      return [
        { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 1 }
      ];
    case 2:
      return [
        { x: -37, y: 4, rotate: -2, scale: 0.96, zIndex: 1 },
        { x: 37, y: 0, rotate: 2, scale: 1, zIndex: 2 }
      ];
    case 3:
      return [
        { x: -68, y: 6, rotate: -4, scale: 0.92, zIndex: 1 },
        { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 3 },
        { x: 68, y: 6, rotate: 4, scale: 0.92, zIndex: 2 }
      ];
    case 4:
      return [
        { x: -95, y: 10, rotate: -5, scale: 0.9, zIndex: 1 },
        { x: -32, y: 2, rotate: -2, scale: 0.96, zIndex: 2 },
        { x: 32, y: 0, rotate: 1, scale: 1, zIndex: 4 },
        { x: 95, y: 8, rotate: 4, scale: 0.92, zIndex: 3 },
      ];
    case 5:
    default:
      return [
        { x: -126, y: 12, rotate: -6, scale: 0.9, zIndex: 1 },
        { x: -63, y: 4, rotate: -3, scale: 0.96, zIndex: 2 },
        { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 5 },
        { x: 63, y: 4, rotate: 3, scale: 0.96, zIndex: 4 },
        { x: 126, y: 12, rotate: 6, scale: 0.9, zIndex: 3 },
      ];
  }
};

const AttachedRecipesStack: React.FC<AttachedRecipesLayoutProps> = ({
  recipes,
  overflowCount = 0,
  onRecipeClick,
  onOverflowClick,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!recipes.length) return null;

  const visibleRecipes = recipes;
  const N = overflowCount;
  const baseLayout = getBaseStackLayout(visibleRecipes.length);

  return (
    <>
      <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 sm:hidden">
        {visibleRecipes.map((recipe, index) => {
          const isOverlayCard = N > 0 && index === 4;
          return (
            <div key={recipe.id || `${recipe.title || recipe.name || 'recipe'}-mobile-${index}`} className="min-w-[185px] max-w-[220px] shrink-0 snap-start">
              <RecipeAttachmentCard
                recipe={recipe}
                variant="grid"
                onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
                overlayCount={isOverlayCard ? N : 0}
                onOverlayClick={isOverlayCard ? onOverflowClick : undefined}
              />
            </div>
          );
        })}
      </div>

      <div 
        className="hidden sm:flex sm:justify-center sm:overflow-visible sm:px-4 sm:py-6"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <div className="flex items-center justify-center">
          {visibleRecipes.map((recipe, index) => {
            const isOverlayCard = N > 0 && index === 4;
            let { x, y, rotate, scale, zIndex } = baseLayout[index] || baseLayout[baseLayout.length - 1];

            if (hoveredIndex !== null) {
              if (index === hoveredIndex) {
                zIndex = 10;
                scale = scale + 0.1;
                y -= 8;
              } else {
                zIndex = 5 - Math.abs(index - hoveredIndex);
                if (index < hoveredIndex) {
                  x -= 15;
                  y += 2;
                } else if (index > hoveredIndex) {
                  x += 15;
                  y += 2;
                }
              }
            }

            const style: CSSProperties = {
              zIndex,
              marginLeft: index === 0 ? 0 : '-220px',
              transform: `translate(${x}%, ${y}px) rotate(${rotate}deg) scale(${scale})`,
            };

            return (
              <div
                key={recipe.id || `${recipe.title || recipe.name || 'recipe'}-${index}`}
                style={style}
                className="relative w-[220px] min-w-[220px] transition-all duration-300 ease-out"
                onMouseEnter={() => setHoveredIndex(index)}
              >
                <RecipeAttachmentCard
                  recipe={recipe}
                  variant="grid"
                  onClick={onRecipeClick ? (clickedRecipe) => onRecipeClick(clickedRecipe) : undefined}
                  overlayCount={isOverlayCard ? N : 0}
                  onOverlayClick={isOverlayCard ? onOverflowClick : undefined}
                />
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default AttachedRecipesStack;
