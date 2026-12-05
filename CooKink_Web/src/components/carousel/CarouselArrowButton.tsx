import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type CarouselArrowButtonProps = {
  direction: 'left' | 'right';
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
  className?: string;
};

const CarouselArrowButton: React.FC<CarouselArrowButtonProps> = ({
  direction,
  onClick,
  ariaLabel,
  className,
}) => {
  const positionClass =
    direction === 'left' ? 'absolute left-5 top-1/2 -translate-y-1/2' : 'absolute right-5 top-1/2 -translate-y-1/2';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${positionClass} z-10 h-12 w-12 rounded-full border border-white/60 bg-white/75 text-slate-700 shadow-sm backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white dark:border-white/20 dark:bg-slate-950/55 dark:text-white dark:hover:bg-slate-900/80 ${className || ''}`}
      aria-label={ariaLabel}
    >
      <span className="inline-flex h-full w-full items-center justify-center">
        {direction === 'left' ? <ChevronLeft size={24} /> : <ChevronRight size={24} />}
      </span>
    </button>
  );
};

export default CarouselArrowButton;
