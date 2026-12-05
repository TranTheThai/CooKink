import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SecondaryButton from '../ui/SecondaryButton';
import { cloudinaryUrl } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import CarouselDots from '../carousel/CarouselDots';

export interface ImagePreviewItem {
  id: string;
  url: string;
  alt?: string;
}

interface ImagePreviewModalProps {
  imageUrl: string | null;
  images?: ImagePreviewItem[];
  activeImageId?: string | null;
  onImageChange?: (image: ImagePreviewItem, index: number) => void;
  showThumbnails?: boolean;
  actions?: React.ReactNode;
  closeLabel?: string;
  imageAlt?: string;
  onClose: () => void;
}

export default function ImagePreviewModal({
  imageUrl,
  images,
  activeImageId,
  onImageChange,
  showThumbnails = true,
  actions,
  closeLabel,
  imageAlt,
  onClose,
}: ImagePreviewModalProps) {
  const { t } = useTranslation();
  const resolvedCloseLabel = closeLabel || t('common.close');
  const resolvedImageAlt = imageAlt || t('recipe.create.previewImageAlt');

  const resolvedImages = React.useMemo(() => {
    return images?.length && images.some((item) => item.url)
      ? images.filter((item) => item.url)
      : imageUrl
        ? [{ id: 'single-preview', url: imageUrl, alt: resolvedImageAlt }]
        : [];
  }, [images, imageUrl, resolvedImageAlt]);
  const [currentIndex, setCurrentIndex] = React.useState(0);

  React.useEffect(() => {
    if (!resolvedImages.length) return;
    let nextIndex = -1;

    if (activeImageId) {
      nextIndex = resolvedImages.findIndex((item) => item.id === activeImageId);
    }
    if (nextIndex < 0 && imageUrl) {
      nextIndex = resolvedImages.findIndex((item) => item.url === imageUrl);
    }
    if (nextIndex < 0) {
      nextIndex = 0;
    }
    setCurrentIndex((prev) => (prev !== nextIndex ? nextIndex : prev));
  }, [activeImageId, imageUrl, resolvedImages]);

  if (!imageUrl || !resolvedImages.length) return null;

  const safeIndex = Math.max(0, Math.min(currentIndex, resolvedImages.length - 1));
  const currentImage = resolvedImages[safeIndex];
  const canNavigate = resolvedImages.length > 1;

  const goToIndex = (index: number) => {
    if (!resolvedImages.length) return;
    const total = resolvedImages.length;
    const wrappedIndex = ((index % total) + total) % total;
    setCurrentIndex(wrappedIndex);
    onImageChange?.(resolvedImages[wrappedIndex], wrappedIndex);
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-2 py-3 sm:px-4 sm:py-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-20 z-[60] inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 sm:right-6 sm:top-24"
        aria-label={resolvedCloseLabel}
      >
        <X size={24} />
      </button>
      <div className="relative mt-8 w-fit max-w-[85vw] p-2 sm:mt-12 sm:p-4 xl:max-w-[1200px]">

        <div className="relative flex h-[65vh] w-auto items-center justify-center overflow-hidden rounded-[16px] sm:h-[75vh]">
          {actions && (
            <div className="absolute right-4 top-4 z-10">
              {actions}
            </div>
          )}
          <img
            src={dishImageSrc(cloudinaryUrl(currentImage.url))}
            alt={currentImage.alt || resolvedImageAlt}
            className="h-full w-auto object-contain"
            onError={handleDishImageError}
          />
        </div>
        {canNavigate && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goToIndex(safeIndex - 1);
            }}
            className="absolute -left-10 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 sm:-left-16 sm:h-11 sm:w-11"
            aria-label={t('recipe.create.previousImage')}
          >
            <ChevronLeft size={20} />
          </button>
        )}
        {canNavigate && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goToIndex(safeIndex + 1);
            }}
            className="absolute -right-10 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 sm:-right-16 sm:h-11 sm:w-11"
            aria-label={t('recipe.create.nextImage')}
          >
            <ChevronRight size={20} />
          </button>
        )}
        {showThumbnails && resolvedImages.length > 1 && (
          <div className="mt-6 flex justify-center pb-1 sm:mt-8">
            <CarouselDots
              total={resolvedImages.length}
              activeIndex={safeIndex}
              onSelect={goToIndex}
            />
          </div>
        )}
      </div>
    </div>
  );
}
