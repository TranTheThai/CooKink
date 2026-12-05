export const POST_RECIPE_LAYOUTS = ['horizontal-grid', 'image-grid', 'featured', 'stack'] as const;

export type PostRecipeLayout = (typeof POST_RECIPE_LAYOUTS)[number];

export const DEFAULT_POST_RECIPE_LAYOUT: PostRecipeLayout = 'stack';

const POST_RECIPE_LAYOUT_SET = new Set<string>(POST_RECIPE_LAYOUTS);

export const normalizePostRecipeLayout = (value: unknown): PostRecipeLayout => {
  if (typeof value !== 'string') return DEFAULT_POST_RECIPE_LAYOUT;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return DEFAULT_POST_RECIPE_LAYOUT;
  return POST_RECIPE_LAYOUT_SET.has(normalized)
    ? (normalized as PostRecipeLayout)
    : DEFAULT_POST_RECIPE_LAYOUT;
};
