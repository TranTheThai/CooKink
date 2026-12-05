export type RecipePopularityInput = {
  saveCount?: unknown;
  viewCount?: unknown;
  views?: unknown;
  averageRating?: unknown;
  rating?: unknown;
  ratingCount?: unknown;
};

const toFiniteNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const isPopularRecipe = (recipe: RecipePopularityInput | null | undefined) => {
  if (!recipe) return false;

  const saveCount = toFiniteNumber(recipe.saveCount);
  const views = toFiniteNumber(recipe.viewCount ?? recipe.views);
  const averageRating = toFiniteNumber(recipe.averageRating ?? recipe.rating);
  const ratingCount = toFiniteNumber(recipe.ratingCount);

  return saveCount >= 10 || views >= 100 || (averageRating >= 4.5 && ratingCount >= 3);
};
