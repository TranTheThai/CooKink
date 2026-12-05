import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import CarouselArrowButton from '../carousel/CarouselArrowButton';
import CarouselCountBadge from '../carousel/CarouselCountBadge';
import CarouselDots from '../carousel/CarouselDots';
import { useCarousel } from '../carousel/useCarousel';

export type CarouselImage = {
  id: string;
  url: string;
  alt?: string;
};

export type CooKinkImageCarouselProps = {
  images: CarouselImage[];
  className?: string;
  aspectRatio?: 'recipe' | 'square' | 'video';
  showCountBadge?: boolean;
  showDots?: boolean;
  currentIndex?: number;
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  onImageClick?: (image: CarouselImage, index: number) => void;
};

const getAspectClass = (value: CooKinkImageCarouselProps['aspectRatio']) => {
  if (value === 'square') return 'aspect-square';
  if (value === 'video') return 'aspect-video';
  return 'aspect-[4/3]';
};

const clampIndex = (index: number, total: number) => {
  if (total <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  if (index < 0) return 0;
  if (index >= total) return total - 1;
  return Math.floor(index);
};

const CooKinkImageCarousel: React.FC<CooKinkImageCarouselProps> = ({
  images,
  className,
  aspectRatio = 'recipe',
  showCountBadge = true,
  showDots = true,
  currentIndex,
  initialIndex = 0,
  onIndexChange,
  onImageClick,
}) => {
  const { t } = useTranslation();
  const sourceImages = Array.isArray(images) ? images : [];
  const fallbackImages = useMemo<CarouselImage[]>(
    () => (
      sourceImages.length > 0
        ? sourceImages
        : [{ id: 'fallback-image', url: '', alt: t('media.imageCarousel.fallbackAlt') }]
    ),
    [sourceImages, t],
  );
  const total = sourceImages.length;
  const {
    currentIndex: localIndex,
    hasMultiple,
    next,
    previous,
    goTo,
  } = useCarousel(total, initialIndex);
  const isControlled = typeof currentIndex === 'number' && typeof onIndexChange === 'function';
  const safeIndex = clampIndex(isControlled ? currentIndex : localIndex, fallbackImages.length);
  const activeImage = fallbackImages[safeIndex];
  const aspectClass = getAspectClass(aspectRatio);
  const activeImageAlt = activeImage.alt || t('media.imageCarousel.imageAlt', { index: safeIndex + 1 });

  const handlePrevious = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!hasMultiple) return;
    const nextIndex = (safeIndex - 1 + sourceImages.length) % sourceImages.length;
    if (!isControlled) {
      previous();
    }
    onIndexChange?.(nextIndex);
  };

  const handleNext = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!hasMultiple) return;
    const nextIndex = (safeIndex + 1) % sourceImages.length;
    if (!isControlled) {
      next();
    }
    onIndexChange?.(nextIndex);
  };

  const handleDotSelect = (index: number) => {
    if (!hasMultiple) return;
    if (!isControlled) {
      goTo(index);
    }
    onIndexChange?.(index);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-[28px] border border-slate-200/70 shadow-[0_12px_30px_rgba(15,23,42,0.10)] ${
        className || ''
      }`}
    >
      <div className={`relative w-full ${aspectClass}`}>
        <button
          type="button"
          onClick={() => onImageClick?.(activeImage, safeIndex)}
          className="h-full w-full"
          aria-label={activeImageAlt}
        >
          <img
            src={dishImageSrc(activeImage.url, cloudinaryPresets.step)}
            alt={activeImageAlt}
            className="h-full w-full object-cover"
            onError={handleDishImageError}
          />
        </button>

        {hasMultiple ? (
          <>
            <CarouselArrowButton
              direction="left"
              onClick={handlePrevious}
              ariaLabel={t('media.imageCarousel.previousAria')}
            />
            <CarouselArrowButton
              direction="right"
              onClick={handleNext}
              ariaLabel={t('media.imageCarousel.nextAria')}
            />
          </>
        ) : null}

        {showCountBadge && hasMultiple ? <CarouselCountBadge count={sourceImages.length} /> : null}
        {showDots && hasMultiple ? (
          <CarouselDots total={sourceImages.length} activeIndex={safeIndex} onSelect={handleDotSelect} />
        ) : null}
      </div>
    </div>
  );
};

export default CooKinkImageCarousel;
