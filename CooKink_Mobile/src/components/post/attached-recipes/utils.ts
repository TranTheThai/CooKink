export const getAttachedRecipeId = (recipe: any): string => {
  return (
    recipe?._id ||
    recipe?.id ||
    recipe?.recipeId ||
    recipe?.slug ||
    ''
  );
};
