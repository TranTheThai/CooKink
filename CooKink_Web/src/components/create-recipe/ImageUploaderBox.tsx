import React, { useRef, useState, useCallback } from 'react';
import { Camera, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Area } from 'react-easy-crop';
import CropImageModal from './CropImageModal';
import { getCroppedBlob } from '../../utils/imageCrop';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import { cloudinaryPresets } from '../../utils/cloudinary';

interface ImageUploaderBoxProps {
  emptyText: string;
  imageUrl?: string;
  isUploading?: boolean;
  aspectRatio?: number;
  className?: string;
  onUpload?: (croppedFile: File) => void;
  onDelete?: () => void;
  onReplace?: (croppedFile: File) => void; // Optional if we want to replace an existing image
  children?: React.ReactNode; // For custom overlays like 'Cover Badge'
  onPreview?: () => void;
}

export default function ImageUploaderBox({
  emptyText,
  imageUrl,
  isUploading = false,
  aspectRatio = 4 / 3,
  className = 'h-[130px] w-[173px]', // default size
  onUpload,
  onDelete,
  onReplace,
  children,
  onPreview,
}: ImageUploaderBoxProps) {
  const { t } = useTranslation();
  
  // Crop states
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropObjectUrlRef = useRef<string | null>(null);
  
  // Whether we are replacing an existing image or adding a new one
  const [isReplacing, setIsReplacing] = useState(false);

  const cleanupCropper = useCallback(() => {
    setIsCropOpen(false);
    setCropSource(null);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setIsReplacing(false);
    
    if (cropObjectUrlRef.current) {
      URL.revokeObjectURL(cropObjectUrlRef.current);
      cropObjectUrlRef.current = null;
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>, replace: boolean = false) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (cropObjectUrlRef.current) {
      URL.revokeObjectURL(cropObjectUrlRef.current);
    }
    
    const objectUrl = URL.createObjectURL(file);
    cropObjectUrlRef.current = objectUrl;
    
    setCropSource(objectUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setIsReplacing(replace);
    setIsCropOpen(true);
  };

  const handleCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleCropConfirm = async () => {
    if (!cropSource || !croppedAreaPixels) return;

    try {
      setIsCropping(true);
      const blob = await getCroppedBlob(cropSource, croppedAreaPixels);
      const file = new File([blob], `cropped_image_${Date.now()}.jpg`, { type: 'image/jpeg' });
      
      if (isReplacing && onReplace) {
        onReplace(file);
      } else if (onUpload) {
        onUpload(file);
      }
      
      cleanupCropper();
    } catch (error) {
      console.error('Failed to crop image', error);
    } finally {
      setIsCropping(false);
    }
  };

  // If there's an image uploaded, show the image with replace/delete overlay
  if (imageUrl) {
    return (
      <>
        <div className={`relative overflow-hidden rounded-[14px] border border-line bg-surface group ${className}`}>
          <img
            src={dishImageSrc(imageUrl, cloudinaryPresets.step)}
            alt="Uploaded image"
            className={`h-full w-full object-cover ${onPreview ? 'cursor-zoom-in' : ''}`}
            onClick={onPreview ? onPreview : undefined}
            onError={handleDishImageError}
          />
          {children}
          
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
            {onPreview && onReplace && (
              <label className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70">
                <Camera size={14} />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(e, true)}
                  disabled={isUploading}
                />
              </label>
            )}
            {onDelete && (
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-danger"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
              >
                <X size={14} strokeWidth={2.5} />
              </button>
            )}
          </div>

          {!onPreview && (
            <label className="absolute inset-0 cursor-pointer opacity-0 transition-opacity hover:bg-black/10 group-hover:opacity-100">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e, true)}
                disabled={isUploading}
              />
            </label>
          )}
        </div>
        
        <CropImageModal
          isOpen={isCropOpen}
          image={cropSource}
          crop={crop}
          zoom={zoom}
          aspect={aspectRatio}
          isCropping={isCropping}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={handleCropComplete}
          onClose={cleanupCropper}
          onConfirm={handleCropConfirm}
          confirmLabel={t('recipe.create.cropConfirm')}
        />
      </>
    );
  }

  // Empty state
  return (
    <>
      <label
        className={`group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-[14px] bg-surface text-muted transition-all duration-300 ${className} ${
          isUploading ? 'pointer-events-none opacity-70' : ''
        }`}
      >
        {/* Dashed border using SVG for perfect alignment */}
        <svg className="absolute inset-0 h-full w-full pointer-events-none">
          {/* Normal state border */}
          <rect
            x="0.75"
            y="0.75"
            width="calc(100% - 1.5px)"
            height="calc(100% - 1.5px)"
            rx="13.25"
            fill="none"
            className="stroke-line transition-opacity duration-300 group-hover:opacity-0"
            strokeWidth="1.5"
            strokeDasharray="8 6"
          />
          {/* Hover gradient border */}
          <rect
            x="0.75"
            y="0.75"
            width="calc(100% - 1.5px)"
            height="calc(100% - 1.5px)"
            rx="13.25"
            fill="none"
            stroke="url(#upload-box-gradient)"
            strokeWidth="1.5"
            strokeDasharray="8 6"
            className="opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          <defs>
            <linearGradient id="upload-box-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8B7CFF" />
              <stop offset="50%" stopColor="#C77DFF" />
              <stop offset="100%" stopColor="#FF7AC8" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 flex flex-col items-center justify-center gap-1 transition-colors duration-300 group-hover:text-black dark:group-hover:text-white">
          <Camera size={22} />
          <span className="text-[14px] font-medium px-2 text-center">{emptyText}</span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, false)}
          disabled={isUploading}
        />
      </label>
      
      <CropImageModal
        isOpen={isCropOpen}
        image={cropSource}
        crop={crop}
        zoom={zoom}
        aspect={aspectRatio}
        isCropping={isCropping}
        onCropChange={setCrop}
        onZoomChange={setZoom}
        onCropComplete={handleCropComplete}
        onClose={cleanupCropper}
        onConfirm={handleCropConfirm}
        confirmLabel={t('recipe.create.cropConfirm')}
      />
    </>
  );
}
