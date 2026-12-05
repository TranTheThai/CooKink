import type { Serving } from '../services/recipes';

const NUMBER_TOKEN_PATTERN = '(?:\\d+(?:[.,]\\d+)?|\\d+/\\d+)';
const normalizeWhitespace = (value: string) => value.replace(/\s+/g, ' ').trim();

const SERVING_UNITS = [
  'người',
  'phần ăn',
  'phần',
  'suất',
  'khẩu phần',
  'mâm',
  'tô',
  'bát',
  'chén',
  'ly',
  'cốc',
  'chiếc',
  'cái',
  'viên'
];

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const UNIT_PATTERN = SERVING_UNITS.sort((a, b) => b.length - a.length).map(escapeRegex).join('|');

const SERVING_PATTERN = new RegExp(
  `^(${NUMBER_TOKEN_PATTERN})\\s*(${UNIT_PATTERN})?(?:\\s+(.+))?$`,
  'i'
);

const normalizeAmountToken = (rawAmount: string) => rawAmount.trim().replace(',', '.');

const toAmountText = (value: number | string) => String(value).trim();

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

export const parseServingInput = (rawText: string): Serving | null => {
  const normalized = normalizeWhitespace(rawText || '');
  if (!normalized) return null;

  const match = normalized.match(SERVING_PATTERN);
  if (match) {
    const [, amountToken, unitToken = '', extraText = ''] = match;
    const amount = toAmountNumber(amountToken);
    
    let unit = unitToken.trim();
    if (!unit && extraText) {
       unit = extraText;
    } else if (unit && extraText) {
       unit = `${unit} ${extraText}`;
    }

    if (!unitToken && !extraText && amount !== null) {
       unit = 'phần';
    }

    return {
      rawText: normalized,
      amount,
      unit: unit.trim()
    };
  }

  return {
    rawText: normalized,
    amount: null,
    unit: ''
  };
};

export type ServingDisplayParts = {
  text: string;
  amountText: string;
  unitText: string;
};

const buildServingDisplayParts = (
  text: string,
  amountText = '',
  unitText = '',
): ServingDisplayParts => ({
  text,
  amountText,
  unitText,
});

export const formatServings = (servings?: Serving | number | string | null): string => {
  if (servings === null || servings === undefined || servings === '') {
    return '-- phần';
  }

  if (typeof servings === 'number') {
    return `${servings} phần`;
  }

  if (typeof servings === 'string') {
     const num = Number(servings.trim());
     if (!isNaN(num) && servings.trim() !== '') return `${num} phần`;
     return servings.trim();
  }

  if (typeof servings === 'object') {
    if (servings.amount !== null && servings.amount !== undefined && servings.unit) {
      return `${servings.amount} ${servings.unit}`;
    } else if (servings.rawText) {
      return servings.rawText;
    }
  }

  return '-- phần';
};

export const getServingDisplayParts = (
  servings?: Serving | number | string | null,
): ServingDisplayParts => {
  if (servings === null || servings === undefined || servings === '') {
    return buildServingDisplayParts('-- phần');
  }

  if (typeof servings === 'number') {
    return buildServingDisplayParts(`${servings} phần`, toAmountText(servings), 'phần');
  }

  if (typeof servings === 'string') {
    const trimmed = servings.trim();
    if (!trimmed) {
      return buildServingDisplayParts('-- phần');
    }

    const parsed = parseServingInput(trimmed);
    if (parsed?.amount !== null && parsed?.amount !== undefined && parsed.unit) {
      return buildServingDisplayParts(
        formatServings(parsed),
        toAmountText(parsed.amount),
        parsed.unit,
      );
    }

    return buildServingDisplayParts(trimmed);
  }

  if (typeof servings === 'object') {
    if (servings.amount !== null && servings.amount !== undefined && servings.unit) {
      const unitText = servings.unit.trim();
      return buildServingDisplayParts(
        formatServings(servings),
        toAmountText(servings.amount),
        unitText,
      );
    }

    if (servings.rawText) {
      return getServingDisplayParts(servings.rawText);
    }
  }

  return buildServingDisplayParts('-- phần');
};
