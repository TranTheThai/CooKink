import React from 'react';
import { Image } from 'lucide-react';
import i18n from '../../i18n';

type CarouselCountBadgeProps = {
  count: number;
  label?: string;
  className?: string;
};

const CarouselCountBadge: React.FC<CarouselCountBadgeProps> = ({ count, label, className }) => {
  if (count <= 1) return null;
  const displayLabel = label || i18n.t('carousel.countLabel', { count });

  return (
    <div
      className={`absolute right-4 top-4 z-10 flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-md dark:border-white/20 dark:bg-slate-950/60 dark:text-white ${className || ''}`}
    >
      <Image size={18} />
      <span>{displayLabel}</span>
    </div>
  );
};

export default CarouselCountBadge;
