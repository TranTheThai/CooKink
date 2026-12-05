import type {
  RecipeAuthor,
  RecipeIngredientItem,
  RecipeItem,
  RecipeStep,
} from '../services/recipes';
import { parseIngredient } from './ingredientParser';
import {
  getServingDisplayParts,
  parseServingInput,
  type ServingDisplayParts,
} from './servingParser';

const isObject = (value: unknown): value is Record<string, any> =>
  Boolean(value && typeof value === 'object');

const toText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const toSafeNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toDisplayAmount = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);

  const text = toText(value);
  return /^(?:\d+(?:[.,]\d+)?|\d+\/\d+)$/.test(text) ? text : '';
};

const buildIngredientText = (
  rawText: string,
  amountText: string,
  ingredientName: string,
) => [rawText, [amountText, ingredientName].filter(Boolean).join(' ').trim()].find(Boolean) || '';

const getIngredientDisplayParts = (
  rawText: string,
  amountText = '',
  ingredientName = '',
) => {
  if (amountText && ingredientName) {
    const text = buildIngredientText('', amountText, ingredientName);
    return { text, amountText, ingredientName };
  }

  const candidateText = rawText || buildIngredientText('', amountText, ingredientName);
  const parsed = parseIngredient(candidateText);
  if (parsed.parsed) {
    const text = buildIngredientText('', parsed.amountText, parsed.ingredientName);
    return {
      text,
      amountText: parsed.amountText,
      ingredientName: parsed.ingredientName,
    };
  }

  return {
    text: candidateText,
    amountText: '',
    ingredientName: '',
  };
};

const getLegacyIngredientText = (value: Record<string, unknown>) => {
  const rawText = toText(value.rawText);
  if (rawText) return rawText;

  const amountText = toText(value.amountText);
  const fallbackAmountText =
    amountText || [toDisplayAmount(value.quantity), toText(value.unit)].filter(Boolean).join(' ').trim();
  const ingredientName = toText(value.name) || toText(value.ingredientName);

  return [fallbackAmountText, ingredientName].filter(Boolean).join(' ').trim();
};

export type RecipeIngredientRow =
  | {
      id: string;
      type: 'section';
      text: string;
    }
  | {
      id: string;
      type: 'ingredient';
      text: string;
      amountText: string;
      ingredientName: string;
    };

export type RecipeServingDisplay = ServingDisplayParts;

export const getRecipeTitle = (recipe?: RecipeItem | null) =>
  recipe?.title || recipe?.name || 'Công thức';

export const getRecipeImage = (recipe?: RecipeItem | null) =>
  recipe?.coverImageUrl || recipe?.images?.find(Boolean) || '';

export const getRecipeAuthor = (recipe?: RecipeItem | null): RecipeAuthor | null =>
  isObject(recipe?.authorId) ? (recipe?.authorId as RecipeAuthor) : null;

export const getRecipeAuthorName = (author?: RecipeAuthor | null) =>
  author?.displayName || author?.name || author?.username || 'Đầu bếp CooKink';

export const getRecipeAuthorHandle = (author?: RecipeAuthor | null) =>
  author?.username ? `@${author.username}` : '';

export const getRecipeAuthorAvatar = (author?: RecipeAuthor | null) =>
  author?.avatarUrl || author?.avatar || '';

export const getCookTimeText = (recipe?: RecipeItem | null) => {
  const minutes = toSafeNumber(recipe?.cookTimeMin);
  if (minutes > 0) return `${minutes} phút`;

  const fallback = recipe?.cookTime || recipe?.cookingTime;
  if (!fallback) return '';
  if (typeof fallback === 'number') return `${fallback} phút`;
  return String(fallback);
};

export const getServingsText = (recipe?: RecipeItem | null) => {
  return getServingsDisplay(recipe).text;
};

export const getServingsDisplay = (recipe?: RecipeItem | null): RecipeServingDisplay => {
  const servingsText = toText(recipe?.servingsText);
  if (servingsText) {
    const display = getServingDisplayParts(parseServingInput(servingsText) || servingsText);
    return display.text === '-- phần' ? { text: '', amountText: '', unitText: '' } : display;
  }

  const display = getServingDisplayParts(recipe?.servings);
  return display.text === '-- phần' ? { text: '', amountText: '', unitText: '' } : display;
};

export const getRatingText = (recipe?: RecipeItem | null) => {
  const rating = toSafeNumber(recipe?.averageRating || recipe?.rating);
  const count = toSafeNumber(recipe?.ratingCount);
  if (rating <= 0) return '';
  return count > 0 ? `${rating.toFixed(1)} (${count})` : rating.toFixed(1);
};

export const getIngredientRows = (recipe?: RecipeItem | null): RecipeIngredientRow[] => {
  const items = Array.isArray(recipe?.ingredientItems) ? recipe?.ingredientItems || [] : [];
  if (items.length > 0) {
    return items
      .slice()
      .sort((a, b) => toSafeNumber(a.order) - toSafeNumber(b.order))
      .map((item, index) => {
        if (item.type === 'section') {
          return {
            id: item.id || `section-${index}`,
            type: 'section' as const,
            text: item.title || '',
          };
        }

        const rawText = toText(item.rawText);
        const fallbackAmountText =
          toText(item.amountText) ||
          [toDisplayAmount(item.amount), toText(item.unit)].filter(Boolean).join(' ').trim();
        const ingredientName = toText(item.ingredientName);
        const display = getIngredientDisplayParts(rawText, fallbackAmountText, ingredientName);

        return {
          id: item.id || `ingredient-${index}`,
          type: 'ingredient' as const,
          text: display.text,
          amountText: display.amountText,
          ingredientName: display.ingredientName,
        };
      })
      .filter((item) => Boolean(item.text));
  }

  return (recipe?.ingredients || [])
    .map((item, index) => {
      const rawText = typeof item === 'string' ? toText(item) : getLegacyIngredientText(item);
      const display = getIngredientDisplayParts(rawText);
      return {
        id: `ingredient-${index}`,
        type: 'ingredient' as const,
        text: display.text,
        amountText: display.amountText,
        ingredientName: display.ingredientName,
      };
    })
    .filter((item) => Boolean(item.text));
};

export const getStepRows = (recipe?: RecipeItem | null): RecipeStep[] =>
  (recipe?.steps || [])
    .slice()
    .sort((a, b) => toSafeNumber(a.order) - toSafeNumber(b.order))
    .filter((step) => Boolean(step.text || step.stepImages?.length));
