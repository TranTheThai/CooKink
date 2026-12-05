export type RecipeIdentitySource = {
  _id?: unknown;
  id?: unknown;
  shortId?: unknown;
  title?: unknown;
  name?: unknown;
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

export const getRecipeObjectId = (recipe: RecipeIdentitySource | null | undefined) => {
  if (!recipe) return '';
  return toNonEmptyString(recipe._id) || toNonEmptyString(recipe.id);
};

export const getRecipeUrlId = (recipe: RecipeIdentitySource | null | undefined) => {
  if (!recipe) return '';
  return toNonEmptyString(recipe.shortId) || getRecipeObjectId(recipe);
};

export const slugifyRecipeTitle = (title: unknown) => {
  const normalized = toNonEmptyString(title)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd')
    .replace(/\u0110/g, 'D')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized;
};

export const getRecipeDetailPath = (
  recipe: RecipeIdentitySource | null | undefined,
  basePath = '/recipe',
) => {
  const urlId = getRecipeUrlId(recipe);
  if (!urlId) return '';

  const slug = slugifyRecipeTitle(recipe?.title || recipe?.name);
  const encodedUrlId = encodeURIComponent(urlId);
  return slug ? `${basePath}/${encodedUrlId}/${encodeURIComponent(slug)}` : `${basePath}/${encodedUrlId}`;
};
