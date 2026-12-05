import React, { useEffect, useRef, useState } from 'react';
import { GripVertical, MoreHorizontal, Trash2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from 'react-i18next';
import type { IngredientListItem } from '../../types/createRecipe';
import ConfirmDialog from '../ui/ConfirmDialog';

interface SortableIngredientRowProps {
  item: IngredientListItem;
  onChange: (id: string, value: string) => void;
  onCommit: (id: string) => void;
  onStartEdit: (id: string) => void;
  isMenuOpen: boolean;
  onToggleMenu: (id: string) => void;
  onCloseMenu: () => void;
  onDelete: (id: string) => void;
}

export default function SortableIngredientRow({
  item,
  onChange,
  onCommit,
  onStartEdit,
  isMenuOpen,
  onToggleMenu,
  onCloseMenu,
  onDelete,
}: SortableIngredientRowProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (!menuWrapRef.current) return;
      if (menuWrapRef.current.contains(event.target as Node)) return;
      onCloseMenu();
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isMenuOpen, onCloseMenu]);

  const handleDeleteClick = () => {
    onCloseMenu();
    const isEmpty = item.type === 'section' ? !item.title?.trim() : !item.rawText?.trim();
    if (isEmpty) {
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
        className={`relative grid grid-cols-[32px_1fr_24px] items-center gap-2 transition-all ${
          isDragging ? 'bg-surface shadow-app z-10 rounded-[14px] p-2 -mx-2' : 'py-1'
        }`}
      >
        <button
          className="cursor-grab text-muted transition hover:text-ink active:scale-[0.96] flex justify-center"
          type="button"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={20} />
        </button>
        {item.isEditing ? (
          <div className="relative flex-1 w-full">
            <input
              className="peer w-full rounded-[12px] border border-line bg-surface px-2 py-2 text-[14px] text-ink outline-none focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
              value={item.type === 'section' ? item.title : item.rawText}
              placeholder={
                item.type === 'section'
                  ? t('recipe.create.sectionTitlePlaceholder')
                  : t('recipe.create.ingredientPlaceholder')
              }
              autoFocus
              onChange={(event) => onChange(item.id, event.target.value)}
              onBlur={() => onCommit(item.id)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                onCommit(item.id);
              }}
            />
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
          </div>
        ) : (
          <button
            type="button"
            className="min-h-[44px] w-full cursor-text rounded-[12px] border border-line/60 bg-white/50 px-3 py-2 text-left text-[14px] text-ink transition hover:bg-surface hover:border-line"
            onClick={() => onStartEdit(item.id)}
          >
            {item.type === 'section' ? (
              item.title ? (
                <span className="font-bold">{item.title}</span>
              ) : (
                <span className="font-bold text-muted">
                  {t('recipe.create.sectionTitlePlaceholder')}
                </span>
              )
            ) : item.parsed ? (
              <span>
                <span className="font-bold">{item.amountText}</span>
                {item.ingredientName ? ` ${item.ingredientName}` : ''}
              </span>
            ) : (
              <span>{item.rawText}</span>
            )}
          </button>
        )}
        <div ref={menuWrapRef} className="relative flex justify-center">
          <button
            type="button"
            className="text-muted transition-colors hover:text-ink"
            onClick={() => onToggleMenu(item.id)}
          >
            <MoreHorizontal size={20} />
          </button>
          {isMenuOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-[12px] border border-line bg-surface shadow-lg">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-[14px] font-medium text-danger transition-colors hover:bg-danger hover:text-white"
                onClick={handleDeleteClick}
              >
                <Trash2 size={16} />
                {t('recipe.create.deleteIngredient', 'Xoá nguyên liệu')}
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        title={t('recipe.create.deleteIngredientConfirmTitle', 'Xoá nguyên liệu này?')}
        description={t(
          'recipe.create.deleteIngredientConfirmMessage',
          'Bạn có chắc chắn muốn xoá nguyên liệu này không?',
        )}
        confirmLabel={t('common.delete', 'Xoá')}
        cancelLabel={t('common.cancel', 'Huỷ')}
        variant="danger"
      />
    </>
  );
}
