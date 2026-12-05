import React, { useEffect, useRef, useState } from 'react';
import { Camera, GripVertical, MoreHorizontal, Trash2, Crown, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from 'react-i18next';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import type { SortableItem } from '../../types/createRecipe';
import ConfirmDialog from '../ui/ConfirmDialog';
import ImageUploaderBox from './ImageUploaderBox';

interface SortableStepRowProps {
  item: SortableItem;
  index: number;
  onChange: (id: string, value: string) => void;
  onPickImage: (id: string, file: File, imageIndex?: number) => void;
  onDelete: (id: string) => void;
  onDeleteImage: (id: string, imageIndex: number) => void;
  isUploading: boolean;
  isPremium?: boolean;
  onPreviewImage: (url: string, id: string) => void;
}

export default function SortableStepRow({
  item,
  index,
  onChange,
  onPickImage,
  onDelete,
  onDeleteImage,
  isUploading,
  isPremium,
  onPreviewImage,
}: SortableStepRowProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const autoResizeTextarea = (element: HTMLTextAreaElement | null) => {
    if (!element) return;
    element.style.height = '0px';
    element.style.height = `${element.scrollHeight}px`;
  };

  useEffect(() => {
    autoResizeTextarea(textareaRef.current);
  }, [item.text]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const handleDeleteClick = () => {
    setIsMenuOpen(false);
    if (!item.text.trim() && !(item.stepImages?.length)) {
      onDelete(item.id);
    } else {
      setShowDeleteConfirm(true);
    }
  };

  const confirmDelete = () => {
    setShowDeleteConfirm(false);
    onDelete(item.id);
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`grid gap-2 transition-all ${
          isDragging ? 'bg-surface shadow-app z-10 rounded-[14px] p-3 -mx-3' : 'py-2'
        }`}
      >
        <div className="grid grid-cols-[36px_28px_1fr_20px] items-start gap-2">
          <div className="grid h-[32px] w-[32px] place-items-center rounded-full border border-step-badge-border bg-step-badge-bg text-[13px] font-bold text-step-badge-text shadow-[0_6px_14px_rgba(17,17,17,0.22)] mt-2">
            {index + 1}
          </div>
          <button
            className="cursor-grab text-muted transition hover:text-ink active:scale-[0.96] mt-3"
            type="button"
            {...attributes}
            {...listeners}
          >
            <GripVertical size={20} />
          </button>
          <div className="relative flex-1 w-full">
            <textarea
              ref={textareaRef}
              className="peer min-h-[52px] w-full resize-none rounded-[12px] border border-line bg-surface px-3 py-3 text-[14px] leading-[1.5] text-ink outline-none placeholder:text-muted/70 focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
              maxLength={500}
              placeholder={item.placeholder || t('recipe.create.stepPlaceholder')}
              value={item.text}
              onChange={(event) => onChange(item.id, event.target.value)}
              onInput={(event) => autoResizeTextarea(event.currentTarget)}
            />
            <div className="pointer-events-none absolute bottom-1 left-0 right-0 h-[1px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
          </div>
          <div className="relative mt-3" ref={menuRef}>
            <button
              type="button"
              className="text-muted hover:text-ink transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <MoreHorizontal size={20} />
            </button>
            
            {isMenuOpen && (
              <div className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-[12px] border border-line bg-surface shadow-lg">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-4 py-3 text-[14px] font-medium text-danger hover:bg-danger hover:text-white transition-colors text-left"
                  onClick={handleDeleteClick}
                >
                  <Trash2 size={16} />
                  {t('recipe.create.deleteStep', 'Xoá bước')}
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-[36px_1fr] items-start gap-2">
          <div />
          <div className="mt-2 flex flex-wrap gap-3">
            {/* Render existing images */}
            {(item.stepImages || []).map((url, imgIdx) => (
              <ImageUploaderBox
                key={imgIdx}
                imageUrl={url}
                emptyText={t('recipe.create.addStepImage')}
                isUploading={isUploading}
                aspectRatio={4 / 3}
                onUpload={(file) => onPickImage(item.id, file)}
                onReplace={(file) => onPickImage(item.id, file, imgIdx)}
                onDelete={() => onDeleteImage(item.id, imgIdx)}
                onPreview={() => onPreviewImage(url, `${item.id}-${imgIdx}`)}
              />
            ))}

            {/* Add new image button */}
            {(() => {
              const currentImagesCount = item.stepImages?.length || 0;
              
              if (isPremium) {
                if (currentImagesCount < 3) {
                  return (
                    <ImageUploaderBox
                      emptyText={t('recipe.create.addStepImage')}
                      isUploading={isUploading}
                      aspectRatio={4 / 3}
                      onUpload={(file) => onPickImage(item.id, file)}
                    />
                  );
                }
                return null;
              }

              if (currentImagesCount === 0) {
                return (
                  <ImageUploaderBox
                    emptyText={t('recipe.create.addStepImage')}
                    isUploading={isUploading}
                    aspectRatio={4 / 3}
                    onUpload={(file) => onPickImage(item.id, file)}
                  />
                );
              }

              if (currentImagesCount >= 1) {
                return (
                  <Link
                    to="/premium"
                    className="group relative flex h-[130px] w-[173px] flex-col items-center justify-center overflow-hidden rounded-[14px] bg-[#faf5ff] text-[#6d59e8] transition-all hover:shadow-[0_8px_20px_rgba(139,124,255,0.25)] dark:bg-[#1e153b] dark:text-[#c4b5fd]"
                  >
                    {/* Default dashed border */}
                    <div className="absolute inset-0 rounded-[14px] border-[1.5px] border-dashed border-[#a855f7]/50 transition-opacity duration-300 group-hover:opacity-0 dark:border-[#7c3aed]/50" />
                    
                    {/* Hover solid gradient border */}
                    <div className="absolute inset-0 rounded-[14px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] p-[1.5px] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <div className="h-full w-full rounded-[12.5px] bg-[#f3e8ff] transition-colors dark:bg-[#2a1b4d]" />
                    </div>

                    <div className="relative z-10 flex flex-col items-center justify-center gap-2">
                      <Crown size={24} className="text-[#8B7CFF] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-12 dark:text-[#C77DFF]" />
                      <span className="px-2 text-center text-[13px] font-bold leading-tight">
                        <span className="bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] bg-clip-text text-transparent">
                          CooKink Premium
                        </span>
                        <br/>
                        <span className="text-[11px] font-medium opacity-80 text-[#6d59e8] dark:text-[#c4b5fd]">Thêm tối đa 3 ảnh</span>
                      </span>
                    </div>
                  </Link>
                );
              }
              
              return null;
            })()}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        title={t('recipe.create.deleteStepConfirmTitle', 'Xoá bước này?')}
        description={t('recipe.create.deleteStepConfirmMessage', 'Bạn có chắc chắn muốn xoá bước này không? Nội dung và hình ảnh của bước này sẽ bị mất.')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
      />
    </>
  );
}
