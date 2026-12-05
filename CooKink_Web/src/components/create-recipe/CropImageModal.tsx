import React, { useState } from 'react';
import Cropper, { Area, Size } from 'react-easy-crop';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import SecondaryButton from '../ui/SecondaryButton';

interface CropImageModalProps {
  isOpen: boolean;
  image: string | null;
  crop: { x: number; y: number };
  zoom: number;
  aspect?: number;
  cropShape?: 'rect' | 'round';
  showGrid?: boolean;
  showCircularGuide?: boolean;
  isCropping: boolean;
  onCropChange: (crop: { x: number; y: number }) => void;
  onZoomChange: (zoom: number) => void;
  onCropComplete: (area: Area, areaPixels: Area) => void;
  onClose: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}

export default function CropImageModal({
  isOpen,
  image,
  crop,
  zoom,
  aspect = 3 / 4,
  cropShape = 'rect',
  showGrid = true,
  showCircularGuide = false,
  isCropping,
  onCropChange,
  onZoomChange,
  onCropComplete,
  onClose,
  onConfirm,
  confirmLabel,
}: CropImageModalProps) {
  const { t } = useTranslation();
  const [cropAreaSize, setCropAreaSize] = useState<Size | null>(null);
  if (!isOpen || !image) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 px-4 backdrop-blur-[2px] dark:bg-black/65">
      <div className="w-full max-w-[540px] rounded-[20px] border border-line bg-surface p-5 shadow-app dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
        <div className="text-[18px] font-semibold text-ink dark:text-[#f4f7ff]">{t('recipe.create.cropImageTitle')}</div>
        <div className="mt-4">
          <div className="relative h-[360px] w-full overflow-hidden rounded-[16px] border border-line bg-soft dark:border-[#33415f] dark:bg-[#172237]">
            <Cropper
              image={image}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              cropShape={cropShape}
              onCropChange={onCropChange}
              onZoomChange={onZoomChange}
              onCropComplete={onCropComplete}
              onCropSizeChange={setCropAreaSize}
              showGrid={showGrid}
            />
            {showCircularGuide && cropAreaSize ? (
              <div className="pointer-events-none absolute inset-0 z-20">
                <div
                  className="absolute rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.38),inset_0_0_0_1px_rgba(255,255,255,0.55)]"
                  style={{
                    width: `${cropAreaSize.width}px`,
                    height: `${cropAreaSize.height}px`,
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                  }}
                />
              </div>
            ) : null}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-[13px] text-muted dark:text-[#aebbd6]">{t('recipe.create.zoom')}</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(event) => onZoomChange(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-primary dark:accent-[#8aa0ff]"
            />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <SecondaryButton type="button" onClick={onClose} disabled={isCropping}>
            {t('common.cancel')}
          </SecondaryButton>
          <Button variant="primary" size="sm" type="button" onClick={onConfirm} disabled={isCropping}>
            {isCropping ? t('recipe.create.saving') : confirmLabel || t('common.ok')}
          </Button>
        </div>
      </div>
    </div>
  );
}
