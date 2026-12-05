import api from '../api/client';

interface SignatureResponse {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const TARGET_UPLOAD_BYTES = 9.5 * 1024 * 1024;
const MIN_JPEG_QUALITY = 0.55;
const MAX_COMPRESS_ATTEMPTS = 8;
const DOWNSCALE_FACTOR = 0.85;
const MIN_DIMENSION = 800;
const LANDSCAPE_ASPECT_RATIO = 4 / 3;

interface OptimizeImageOptions {
  forceLandscape?: boolean;
}

interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

const toJpegFileName = (name: string) => {
  const baseName = name.replace(/\.[^/.]+$/, '');
  return `${baseName || `upload-${Date.now()}`}.jpg`;
};

const loadImageFromFile = (file: File) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to read image file.'));
    };
    image.src = objectUrl;
  });

const canvasToBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Unable to process image file.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality,
    );
  });

const centerCropToAspect = (
  width: number,
  height: number,
  targetAspect: number,
): CropRect => {
  const sourceAspect = width / height;

  if (Math.abs(sourceAspect - targetAspect) < 0.001) {
    return { sx: 0, sy: 0, sw: width, sh: height };
  }

  if (sourceAspect > targetAspect) {
    const croppedWidth = height * targetAspect;
    const offsetX = (width - croppedWidth) / 2;
    return { sx: offsetX, sy: 0, sw: croppedWidth, sh: height };
  }

  const croppedHeight = width / targetAspect;
  const offsetY = (height - croppedHeight) / 2;
  return { sx: 0, sy: offsetY, sw: width, sh: croppedHeight };
};

const optimizeImageForUpload = async (file: File, options?: OptimizeImageOptions) => {
  if (!file.type.startsWith('image/')) return file;
  const forceLandscape = Boolean(options?.forceLandscape);
  if (file.size <= TARGET_UPLOAD_BYTES && !forceLandscape) return file;

  const image = await loadImageFromFile(file);
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  const cropRect = forceLandscape
    ? centerCropToAspect(naturalWidth, naturalHeight, LANDSCAPE_ASPECT_RATIO)
    : { sx: 0, sy: 0, sw: naturalWidth, sh: naturalHeight };

  let width = cropRect.sw;
  let height = cropRect.sh;
  let quality = 0.88;
  let bestBlob: Blob | null = null;

  for (let attempt = 0; attempt < MAX_COMPRESS_ATTEMPTS; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to process image file.');

    ctx.drawImage(
      image,
      cropRect.sx,
      cropRect.sy,
      cropRect.sw,
      cropRect.sh,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await canvasToBlob(canvas, quality);
    bestBlob = blob;

    if (blob.size <= TARGET_UPLOAD_BYTES) break;

    if (quality > MIN_JPEG_QUALITY) {
      quality = Math.max(MIN_JPEG_QUALITY, quality - 0.12);
      continue;
    }

    const canDownscale = Math.min(width, height) > MIN_DIMENSION;
    if (!canDownscale) break;

    width *= DOWNSCALE_FACTOR;
    height *= DOWNSCALE_FACTOR;
    quality = 0.82;
  }

  if (!bestBlob) throw new Error('Unable to process image file.');
  if (bestBlob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is too large. Please choose one under 10MB.');
  }

  return new File([bestBlob], toJpegFileName(file.name), { type: 'image/jpeg' });
};

const ensureOk = async (response: Response) => {
  if (response.ok) return;
  let message = 'Upload failed';
  try {
    const data = await response.json();
    message = data?.error?.message || data?.message || message;
  } catch {
    // ignore JSON parse errors
  }
  if (/file size too large/i.test(message)) {
    message = 'Image is too large. Please choose one under 10MB.';
  }
  throw new Error(message);
};

export const uploadToCloudinary = async (
  file: File,
  token: string,
  folder = 'cookink/recipes',
  options?: OptimizeImageOptions,
) => {
  const preparedFile = await optimizeImageForUpload(file, options);

  const signatureRes = await api.post<SignatureResponse>(
    '/uploads/signature',
    { folder },
    { headers: { Authorization: `Bearer ${token}` } }
  );

  const { timestamp, signature, apiKey, cloudName } = signatureRes.data;

  const form = new FormData();
  form.append('file', preparedFile);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });

  await ensureOk(uploadRes);
  const data = await uploadRes.json();
  return data?.secure_url as string;
};
