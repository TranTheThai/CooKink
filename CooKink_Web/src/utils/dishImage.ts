import type { SyntheticEvent } from 'react';
import placeholderImg from '../assets/placeholderImg.png';
import { cloudinaryUrl, type CloudinaryTransform } from './cloudinary';

const normalizeImage = (value: string | null | undefined) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

export const dishImageSrc = (value: string | null | undefined, transform?: CloudinaryTransform) => {
  const normalized = normalizeImage(value);
  if (!normalized) return placeholderImg;
  return transform ? cloudinaryUrl(normalized, transform) : normalized;
};

export const handleDishImageError = (event: SyntheticEvent<HTMLImageElement>) => {
  const target = event.currentTarget;
  if (target.dataset.dishFallbackApplied === '1') return;
  target.dataset.dishFallbackApplied = '1';
  target.src = placeholderImg;
};

export { placeholderImg };
