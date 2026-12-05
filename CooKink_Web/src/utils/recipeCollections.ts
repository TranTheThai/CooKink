import type { CollectionItem } from '../services/collections';

export const RECIPE_FAVORITES_NAME_KEY = 'collections.system.recipeFavorites';

export type RecipeSavedState = {
  favoriteCollectionId: string;
  hasSavedCollections: boolean;
  isFavoriteSaved: boolean;
};

export const getRecipeFavoriteCollection = (items: CollectionItem[]) =>
  items.find((item) => item.type === 'recipe' && item.nameKey === RECIPE_FAVORITES_NAME_KEY) ||
  items.find((item) => item.type === 'recipe' && item.isDefault) ||
  null;

export const resolveRecipeSavedState = (items: CollectionItem[]): RecipeSavedState => {
  const favoriteCollection = getRecipeFavoriteCollection(items);

  return {
    favoriteCollectionId: favoriteCollection?._id || '',
    hasSavedCollections: items.some((item) => item.hasTarget),
    isFavoriteSaved: Boolean(favoriteCollection?.hasTarget),
  };
};
