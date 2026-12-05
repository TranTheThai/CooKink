import React from 'react';
import i18n from '../../i18n';

type CarouselDotsProps = {
  total: number;
  activeIndex: number;
  onSelect: (index: number) => void;
  position?: 'top' | 'bottom';
  className?: string;
};

const CarouselDots: React.FC<CarouselDotsProps> = ({
  total,
  activeIndex,
  onSelect,
  position = 'bottom',
  className,
}) => {
  if (total <= 1) return null;
  const verticalPositionClass = position === 'top' ? 'top-4' : 'bottom-4';

  return (
    <div
      className={`absolute ${verticalPositionClass} left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/40 bg-slate-900/55 px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.35)] backdrop-blur-md ${className || ''}`}
    >
      {Array.from({ length: total }).map((_, index) => {
        const active = index === activeIndex;
        return (
          <button
            key={`carousel-dot-${index + 1}`}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSelect(index);
            }}
            className={`rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-1 focus-visible:ring-offset-slate-900 ${
              active
                ? 'h-2.5 w-2.5 border border-white bg-indigo-500 shadow-[0_0_0_2px_rgba(255,255,255,0.55)]'
                : 'h-2.5 w-2.5 border border-white/90 bg-white/70 hover:bg-white'
            }`}
            aria-label={i18n.t('carousel.selectImageAria', { index: index + 1 })}
            aria-current={active ? 'true' : undefined}
          />
        );
      })}
    </div>
  );
};

export default CarouselDots;
