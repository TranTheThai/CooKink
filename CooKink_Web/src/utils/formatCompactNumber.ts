type CompactNumberOptions = {
  maxFractionDigits?: number;
  minCompactValue?: number;
};

const COMPACT_UNITS = [
  { value: 1_000, suffix: 'K' },
  { value: 1_000_000, suffix: 'M' },
  { value: 1_000_000_000, suffix: 'B' },
  { value: 1_000_000_000_000, suffix: 'T' },
  { value: 1_000_000_000_000_000, suffix: 'Q' },
];

const toFiniteNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const resolveFractionDigits = (value: number, maxFractionDigits: number) => {
  if (value >= 100) return 0;
  if (value >= 10) return Math.min(1, maxFractionDigits);
  return maxFractionDigits;
};

const trimTrailingZeros = (value: string) => value.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');

export const formatCompactNumber = (value: unknown, options: CompactNumberOptions = {}) => {
  const { maxFractionDigits = 1, minCompactValue = 1_000 } = options;
  const safeNumber = toFiniteNumber(value);
  const sign = safeNumber < 0 ? '-' : '';
  const abs = Math.abs(safeNumber);

  if (abs < minCompactValue) {
    return `${sign}${Math.round(abs)}`;
  }

  let unitIndex = -1;
  for (let index = COMPACT_UNITS.length - 1; index >= 0; index -= 1) {
    if (abs >= COMPACT_UNITS[index].value) {
      unitIndex = index;
      break;
    }
  }

  if (unitIndex < 0) {
    return `${sign}${Math.round(abs)}`;
  }

  let compactValue = abs / COMPACT_UNITS[unitIndex].value;
  let fractionDigits = resolveFractionDigits(compactValue, maxFractionDigits);
  let roundedValue = Number(compactValue.toFixed(fractionDigits));

  while (roundedValue >= 1000 && unitIndex < COMPACT_UNITS.length - 1) {
    unitIndex += 1;
    compactValue = abs / COMPACT_UNITS[unitIndex].value;
    fractionDigits = resolveFractionDigits(compactValue, maxFractionDigits);
    roundedValue = Number(compactValue.toFixed(fractionDigits));
  }

  const formatted = trimTrailingZeros(roundedValue.toFixed(fractionDigits));
  return `${sign}${formatted}${COMPACT_UNITS[unitIndex].suffix}`;
};

