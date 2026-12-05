const normalizeServings = (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return { rawText: `${value} phần`, amount: value, unit: 'phần' };
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    if (!isNaN(num)) {
      return { rawText: `${trimmed} phần`, amount: num, unit: 'phần' };
    }
    return { rawText: trimmed, amount: null, unit: '' };
  }
  if (typeof value === 'object') {
    return {
      rawText: (value.rawText || '').trim(),
      amount: typeof value.amount === 'number' ? value.amount : null,
      unit: (value.unit || '').trim()
    };
  }
  return null;
};

module.exports = { normalizeServings };
