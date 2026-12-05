const INGREDIENT_UNITS = [
  'muong ca phe',
  'muong canh',
  'thia ca phe',
  'thia canh',
  'muỗng cà phê',
  'muỗng canh',
  'thìa cà phê',
  'thìa canh',
  'kg',
  'g',
  'mg',
  'l',
  'ml',
  'muong',
  'thia',
  'muỗng',
  'thìa',
  'qua',
  'trai',
  'cu',
  'tep',
  'nhanh',
  'la',
  'mieng',
  'lat',
  'lon',
  'chai',
  'goi',
  'hop',
  'bat',
  'chen',
  'coc',
  'ly',
  'nam',
  'it',
  'quả',
  'trái',
  'củ',
  'tép',
  'nhánh',
  'lá',
  'miếng',
  'lát',
  'gói',
  'hộp',
  'bát',
  'chén',
  'cốc',
  'nắm',
  'ít',
] as const;

const UNIT_NORMALIZATION_MAP: Record<string, string> = {
  gr: 'g',
  gram: 'g',
  gam: 'g',
};

const NUMBER_TOKEN_PATTERN = '(?:\\d+(?:[.,]\\d+)?|\\d+/\\d+)';

const normalizeWhitespace = (value: string) => value.replace(/\s+/g, ' ').trim();
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const UNIT_VARIANTS = [...new Set([...INGREDIENT_UNITS, ...Object.keys(UNIT_NORMALIZATION_MAP)])].sort(
  (a, b) => b.length - a.length,
);
const UNIT_PATTERN = UNIT_VARIANTS.map(escapeRegex).join('|');

const INGREDIENT_START_PATTERN = new RegExp(
  `^(${NUMBER_TOKEN_PATTERN})\\s*(${UNIT_PATTERN})(?:\\s+(.+))?$`,
  'i',
);
const INGREDIENT_END_PATTERN = new RegExp(
  `^(.+?)\\s+(${NUMBER_TOKEN_PATTERN})\\s*(${UNIT_PATTERN})$`,
  'i',
);

const normalizeUnit = (rawUnit: string) => {
  const clean = rawUnit.trim().toLowerCase();
  return UNIT_NORMALIZATION_MAP[clean] || clean;
};

const normalizeAmountToken = (rawAmount: string) => rawAmount.trim().replace(',', '.');

const toAmountNumber = (rawAmount: string): number | null => {
  const amountToken = normalizeAmountToken(rawAmount);
  if (amountToken.includes('/')) {
    const [numerator, denominator] = amountToken.split('/');
    const num = Number(numerator);
    const den = Number(denominator);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
      return null;
    }
    return num / den;
  }

  const parsed = Number(amountToken);
  return Number.isFinite(parsed) ? parsed : null;
};

export type IngredientParseResult = {
  parsed: boolean;
  amount: number | null;
  amountText: string;
  unit: string;
  ingredientName: string;
};

export const normalizeIngredientInput = (rawText: string) => {
  let normalized = normalizeWhitespace(rawText || '');
  if (!normalized) return '';

  normalized = normalized.replace(/^một\s+ít\b/i, '1 ít');
  normalized = normalized.replace(/^mot\s+it\b/i, '1 it');
  normalized = normalized.replace(/^nửa\b/i, '1/2');
  normalized = normalized.replace(/^nua\b/i, '1/2');

  return normalized;
};

const buildMatchedResult = (
  rawAmount: string,
  rawUnit: string,
  rawIngredientName: string,
): IngredientParseResult => {
  const amountToken = normalizeAmountToken(rawAmount);
  const unit = normalizeUnit(rawUnit);
  const ingredientName = normalizeWhitespace(rawIngredientName);

  return {
    parsed: true,
    amount: toAmountNumber(amountToken),
    amountText: `${amountToken} ${unit}`.trim(),
    unit,
    ingredientName,
  };
};

export const parseIngredient = (rawText: string): IngredientParseResult => {
  const normalized = normalizeIngredientInput(rawText);
  if (!normalized) {
    return {
      parsed: false,
      amount: null,
      amountText: '',
      unit: '',
      ingredientName: '',
    };
  }

  const startMatch = normalized.match(INGREDIENT_START_PATTERN);
  if (startMatch) {
    const [, amountToken, unitToken, nameToken = ''] = startMatch;
    return buildMatchedResult(amountToken, unitToken, nameToken);
  }

  const endMatch = normalized.match(INGREDIENT_END_PATTERN);
  if (endMatch) {
    const [, nameToken, amountToken, unitToken] = endMatch;
    return buildMatchedResult(amountToken, unitToken, nameToken);
  }

  return {
    parsed: false,
    amount: null,
    amountText: '',
    unit: '',
    ingredientName: normalized,
  };
};
