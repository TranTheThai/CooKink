import React from 'react';
import RecipeCard, { type RecipeCardProps, type RecipeCardSize } from './RecipeCard';

type RecipeGridProps = {
  recipes: RecipeCardProps[];
  className?: string;
  cardSize?: RecipeCardSize;
};

const RecipeGrid: React.FC<RecipeGridProps> = ({
  recipes,
  className = '',
  cardSize = 'auto',
}) => {
  const gridClassName = [
    'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4',
    cardSize === 'sm' ? 'justify-items-center' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={gridClassName}>
      {recipes.map((item) => (
        <RecipeCard
          key={item.to}
          {...item}
          size={cardSize}
        />
      ))}
    </div>
  );
};

export default RecipeGrid;
