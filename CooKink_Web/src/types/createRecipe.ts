export type SortableItem = {
  id: string;
  text: string;
  stepImages?: string[];
  placeholder?: string;
};

export type IngredientSectionPayload = {
  id: string;
  type: 'section';
  title: string;
  order: number;
};

export type IngredientPayload = {
  id: string;
  type: 'ingredient';
  rawText: string;
  amount: number | null;
  amountText: string;
  unit: string;
  ingredientName: string;
  parsed: boolean;
  order: number;
};

export type IngredientPayloadItem = IngredientSectionPayload | IngredientPayload;

export type IngredientSectionItem = IngredientSectionPayload & {
  isEditing?: boolean;
};

export type IngredientItem = IngredientPayload & {
  isEditing?: boolean;
};

export type IngredientListItem = IngredientSectionItem | IngredientItem;

export type GalleryItem = {
  id: string;
  url: string;
  file?: File;
};

export type CropUploadTarget = 'cover' | 'gallery';

export type BlockerTx = {
  retry: () => void;
};
