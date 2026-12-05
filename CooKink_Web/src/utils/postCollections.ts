import type { CollectionItem } from '../services/collections';

export const POST_SAVED_NAME_KEY = 'collections.system.postSaved';

export type PostSavedState = {
  savedCollectionId: string;
  hasSavedCollections: boolean;
  isDefaultSaved: boolean;
};

export const getPostSavedCollection = (items: CollectionItem[]) =>
  items.find((item) => item.type === 'post' && item.nameKey === POST_SAVED_NAME_KEY) ||
  items.find((item) => item.type === 'post' && item.isDefault) ||
  null;

export const resolvePostSavedState = (items: CollectionItem[]): PostSavedState => {
  const savedCollection = getPostSavedCollection(items);

  return {
    savedCollectionId: savedCollection?._id || '',
    hasSavedCollections: items.some((item) => item.hasTarget),
    isDefaultSaved: Boolean(savedCollection?.hasTarget),
  };
};
