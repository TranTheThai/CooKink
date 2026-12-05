import { useCallback, useEffect, useMemo, useState } from 'react';

const clampInitialIndex = (total: number, index: number) => {
  if (total <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  if (index < 0) return 0;
  if (index >= total) return total - 1;
  return Math.floor(index);
};

export function useCarousel(total: number, initialIndex = 0) {
  const safeTotal = useMemo(() => Math.max(Number(total) || 0, 0), [total]);
  const safeInitial = useMemo(
    () => clampInitialIndex(safeTotal, initialIndex),
    [initialIndex, safeTotal],
  );
  const [currentIndex, setCurrentIndex] = useState(safeInitial);

  useEffect(() => {
    if (safeTotal <= 1) {
      if (currentIndex !== 0) setCurrentIndex(0);
      return;
    }
    if (currentIndex >= safeTotal || currentIndex < 0) {
      setCurrentIndex(safeInitial);
    }
  }, [currentIndex, safeInitial, safeTotal]);

  const hasMultiple = safeTotal > 1;

  const next = useCallback(() => {
    if (safeTotal <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % safeTotal);
  }, [safeTotal]);

  const previous = useCallback(() => {
    if (safeTotal <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + safeTotal) % safeTotal);
  }, [safeTotal]);

  const goTo = useCallback(
    (index: number) => {
      if (safeTotal <= 0) return;
      if (!Number.isFinite(index)) return;
      if (index < 0 || index >= safeTotal) return;
      setCurrentIndex(Math.floor(index));
    },
    [safeTotal],
  );

  return {
    currentIndex,
    hasMultiple,
    next,
    previous,
    goTo,
  };
}

export default useCarousel;
