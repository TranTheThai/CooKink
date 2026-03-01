type CloudinaryCrop = 'fill' | 'fit' | 'limit' | 'scale';
type CloudinaryGravity = 'auto' | 'center' | 'face';
type CloudinaryFormat = 'auto' | 'jpg' | 'png' | 'webp' | 'avif';
type CloudinaryQuality = 'auto' | number;

export interface CloudinaryTransform {
  width?: number;
  height?: number;
  crop?: CloudinaryCrop;
  gravity?: CloudinaryGravity;
  format?: CloudinaryFormat;
  quality?: CloudinaryQuality;
}

export const cloudinaryPresets = {
  hero: { width: 1400, height: 900, crop: 'fill', gravity: 'auto' },
  cover: { width: 600, height: 800, crop: 'fill', gravity: 'auto' },
  gallery: { width: 900, height: 700, crop: 'fill', gravity: 'auto' },
  card: { width: 600, height: 420, crop: 'fill', gravity: 'auto' },
  tile: { width: 500, height: 360, crop: 'fill', gravity: 'auto' },
  portrait: { width: 360, height: 480, crop: 'fill', gravity: 'auto' },
  thumb: { width: 360, height: 360, crop: 'fill', gravity: 'auto' },
  step: { width: 1000, height: 750, crop: 'fill', gravity: 'auto' },
} satisfies Record<string, CloudinaryTransform>;

const isCloudinaryUrl = (src: string) =>
  src.includes('res.cloudinary.com') && src.includes('/upload/');

const hasTransform = (src: string) => /\/upload\/[^/]*(?:w_|h_|c_|q_|f_)/.test(src);

export const cloudinaryUrl = (src: string | null | undefined, transform?: CloudinaryTransform) => {
  if (!src) return '';
  if (!isCloudinaryUrl(src)) return src;
  if (!transform) return src;
  if (hasTransform(src)) return src;

  const parts: string[] = [];
  if (transform.width) parts.push(`w_${Math.round(transform.width)}`);
  if (transform.height) parts.push(`h_${Math.round(transform.height)}`);
  if (transform.crop) parts.push(`c_${transform.crop}`);
  if (transform.gravity) parts.push(`g_${transform.gravity}`);
  const format = transform.format ?? 'auto';
  const quality = transform.quality ?? 'auto';
  if (format) parts.push(`f_${format}`);
  if (quality !== undefined) parts.push(`q_${quality}`);

  const transformStr = parts.join(',');
  if (!transformStr) return src;
  return src.replace('/upload/', `/upload/${transformStr}/`);
};
