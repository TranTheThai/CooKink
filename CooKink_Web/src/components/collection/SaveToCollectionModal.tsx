import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Crown, FolderPlus, Loader2, Pencil, Plus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  createCollection,
  listCollections,
  syncTargetCollections,
  updateCollection,
  type CollectionItem,
  type CollectionType,
} from '../../services/collections';
import {
  COLLECTION_COLORS,
  COLLECTION_ICONS,
  DEFAULT_COLLECTION_COLOR_KEY,
  DEFAULT_COLLECTION_ICON_KEY,
  getCollectionColorClasses,
  getCollectionColorOption,
  getCollectionIcon,
} from '../../constants/collectionAppearance';

export type SaveToCollectionModalResult = {
  saved: boolean;
  collectionIds: string[];
  addedCollectionIds: string[];
  removedCollectionIds: string[];
  saveCreated: boolean;
};

type SaveToCollectionModalProps = {
  open: boolean;
  onClose: () => void;
  targetType: 'recipe' | 'post';
  targetId: string;
  onSavedChange?: (result: SaveToCollectionModalResult) => void;
};

const BASIC_COLLECTION_LIMIT = 3;

const sortCollections = (items: CollectionItem[]) =>
  [...items].sort((left, right) => {
    if (left.isSystem && !right.isSystem) return -1;
    if (!left.isSystem && right.isSystem) return 1;
    if (left.isDefault && !right.isDefault) return -1;
    if (!left.isDefault && right.isDefault) return 1;

    const leftCreatedAt = new Date(left.createdAt || 0).getTime();
    const rightCreatedAt = new Date(right.createdAt || 0).getTime();
    return rightCreatedAt - leftCreatedAt;
  });

const hasActivePremium = (premium?: { isActive?: boolean; expireDate?: string | null }) => {
  if (!premium?.isActive) return false;
  if (!premium.expireDate) return true;

  const expireTime = new Date(premium.expireDate).getTime();
  return !Number.isFinite(expireTime) || expireTime > Date.now();
};

export function CollectionAppearancePicker({
  iconKey,
  colorKey,
  onIconChange,
  onColorChange,
  disabled = false,
}: {
  iconKey: string;
  colorKey: string;
  onIconChange: (value: string) => void;
  onColorChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedIcon = getCollectionIcon(iconKey);
  const selectedColor = getCollectionColorOption(colorKey);
  const SelectedIcon = selectedIcon.icon;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen]);

  useEffect(() => {
    if (disabled) setIsOpen(false);
  }, [disabled]);

  return (
    <div ref={containerRef} className="absolute left-3 top-1/2 z-20 -translate-y-1/2">
      <div className="flex h-10 items-center gap-0.5">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-label="Chọn icon và màu bộ sưu tập"
          title="Chọn icon và màu"
          onClick={() => setIsOpen((previous) => !previous)}
          className={`flex h-10 w-10 items-center justify-center rounded-xl transition hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-slate-800 ${selectedColor.classes.iconBox} ${selectedColor.classes.ring}`}
        >
          <SelectedIcon size={22} />
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-label="Mở bảng chọn icon và màu"
          title="Mở bảng chọn icon và màu"
          onClick={() => setIsOpen((previous) => !previous)}
          className={`flex h-8 w-5 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-60 ${selectedColor.classes.text}`}
        >
          <ChevronDown size={14} />
        </button>
      </div>

      {isOpen ? (
        <div
          className="absolute left-0 top-[calc(100%+12px)] z-50 w-[calc(100vw-3rem)] max-w-[360px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-slate-800"
          role="dialog"
          aria-label="Chọn icon và màu bộ sưu tập"
        >
          <div className="max-h-[320px] overflow-y-auto pr-1">
            <div>
              <div className="text-[13px] font-extrabold text-slate-900 dark:text-white">Màu</div>
              <div className="mt-3 flex flex-wrap gap-3">
                {COLLECTION_COLORS.map((item) => {
                  const isSelected = item.key === selectedColor.key;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      title={item.label}
                      aria-label={`Chọn màu ${item.label}`}
                      onClick={() => onColorChange(item.key)}
                      className={`h-9 w-9 rounded-full border border-white/80 shadow-sm transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:border-slate-800 dark:ring-offset-slate-800 ${
                        item.swatchClassName
                      } ${isSelected ? `ring-2 ring-offset-2 ${item.classes.ring}` : ''}`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="my-4 h-px bg-slate-200 dark:bg-white/10" />

            <div>
              <div className="text-[13px] font-extrabold text-slate-900 dark:text-white">Icon</div>
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {COLLECTION_ICONS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = item.key === selectedIcon.key;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      title={item.label}
                      aria-label={`Chọn icon ${item.label}`}
                      onClick={() => onIconChange(item.key)}
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ${
                        isSelected
                          ? `border-transparent ${selectedColor.classes.iconBox} ring-2 ${selectedColor.classes.ring}`
                          : 'border-slate-200 text-slate-600 hover:border-violet-200 hover:bg-slate-50 hover:text-violet-600 dark:border-white/10 dark:text-slate-300 dark:hover:border-violet-400/40 dark:hover:bg-white/10 dark:hover:text-violet-200'
                      }`}
                    >
                      <Icon size={20} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-white/10">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full bg-slate-900 px-4 py-2 text-[13px] font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              Xong
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function SaveToCollectionModal({
  open,
  onClose,
  targetType,
  targetId,
  onSavedChange,
}: SaveToCollectionModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { success, warning, error: showErrorToast } = useToast();

  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [totalCollectionCount, setTotalCollectionCount] = useState<number | null>(null);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [isCollectionsLoading, setIsCollectionsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDescription, setNewCollectionDescription] = useState('');
  const [newCollectionIconKey, setNewCollectionIconKey] = useState(DEFAULT_COLLECTION_ICON_KEY);
  const [newCollectionColorKey, setNewCollectionColorKey] = useState(DEFAULT_COLLECTION_COLOR_KEY);
  const [isNewCollectionPublic, setIsNewCollectionPublic] = useState(false);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [editingCollection, setEditingCollection] = useState<CollectionItem | null>(null);
  const [editCollectionName, setEditCollectionName] = useState('');
  const [editCollectionDescription, setEditCollectionDescription] = useState('');
  const [editCollectionIconKey, setEditCollectionIconKey] = useState(DEFAULT_COLLECTION_ICON_KEY);
  const [editCollectionColorKey, setEditCollectionColorKey] = useState(DEFAULT_COLLECTION_COLOR_KEY);
  const [isEditCollectionPublic, setIsEditCollectionPublic] = useState(false);
  const [isUpdatingCollection, setIsUpdatingCollection] = useState(false);

  const isBusy = isSaving || isCreatingCollection || isUpdatingCollection;
  const isPremiumUser = hasActivePremium(user?.premium);
  const isCollectionLimitReached =
    !isPremiumUser &&
    totalCollectionCount !== null &&
    totalCollectionCount >= BASIC_COLLECTION_LIMIT;
  const isCollectionLimitLoading = !isPremiumUser && totalCollectionCount === null;
  const isCreateCollectionButtonDisabled =
    isCreatingCollection || isCollectionLimitLoading;
  const createCollectionButtonLabel = isCollectionLimitReached
    ? 'Tạo bộ sưu tập mới với CooKink Premium'
    : t('collections.modal.createToggle');

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || isBusy) return;
      if (editingCollection) {
        setEditingCollection(null);
        return;
      }
      if (isCreateDialogOpen) {
        setIsCreateDialogOpen(false);
        return;
      }
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [editingCollection, isBusy, isCreateDialogOpen, onClose, open]);

  useEffect(() => {
    if (!open) {
      setCollections([]);
      setTotalCollectionCount(null);
      setSelectedCollectionIds([]);
      setIsCollectionsLoading(false);
      setIsSaving(false);
      setIsCreateDialogOpen(false);
      setNewCollectionName('');
      setNewCollectionDescription('');
      setNewCollectionIconKey(DEFAULT_COLLECTION_ICON_KEY);
      setNewCollectionColorKey(DEFAULT_COLLECTION_COLOR_KEY);
      setIsNewCollectionPublic(false);
      setIsCreatingCollection(false);
      setEditingCollection(null);
      setEditCollectionName('');
      setEditCollectionDescription('');
      setEditCollectionIconKey(DEFAULT_COLLECTION_ICON_KEY);
      setEditCollectionColorKey(DEFAULT_COLLECTION_COLOR_KEY);
      setIsEditCollectionPublic(false);
      setIsUpdatingCollection(false);
      return undefined;
    }

    if (!token || !targetId) return undefined;

    let cancelled = false;

    const loadCollections = async () => {
      setIsCollectionsLoading(true);
      try {
        const [items, allCollections] = await Promise.all([
          listCollections({ type: targetType, targetType, targetId }, token),
          listCollections({}, token),
        ]);
        if (cancelled) return;

        const sortedItems = sortCollections(items);
        setTotalCollectionCount(allCollections.length);
        setCollections(sortedItems);
        setSelectedCollectionIds(
          sortedItems.filter((item) => item.hasTarget).map((item) => item._id),
        );
      } catch (error: any) {
        if (cancelled) return;
        showErrorToast({
          title: t('collections.modal.loadFailedTitle'),
          message:
            error?.response?.data?.message || error?.message || t('collections.modal.tryAgain'),
        });
      } finally {
        if (!cancelled) setIsCollectionsLoading(false);
      }
    };

    void loadCollections();

    return () => {
      cancelled = true;
    };
  }, [open, showErrorToast, t, targetId, targetType, token]);

  if (!open) return null;

  const targetLabel =
    targetType === 'recipe' ? t('collections.modal.recipeLabel') : t('collections.modal.postLabel');
  const emptyStateMessage =
    targetType === 'recipe'
      ? t('collections.modal.recipeEmptyState')
      : t('collections.modal.postEmptyState');
  const namePlaceholder =
    targetType === 'recipe'
      ? t('collections.modal.recipeNamePlaceholder')
      : t('collections.modal.postNamePlaceholder');
  const descriptionPlaceholder =
    targetType === 'recipe'
      ? t('collections.modal.recipeDescriptionPlaceholder')
      : t('collections.modal.postDescriptionPlaceholder');

  const toggleCollectionSelection = (collectionId: string) => {
    if (isBusy) return;

    setSelectedCollectionIds((previous) =>
      previous.includes(collectionId)
        ? previous.filter((item) => item !== collectionId)
        : [...previous, collectionId],
    );
  };

  const handleCreateCollection = async () => {
    if (!token || isCreatingCollection) return;

    const name = newCollectionName.trim();
    if (!name) {
      warning({
        title: t('collections.modal.missingNameTitle'),
        message: t('collections.modal.missingNameMessage'),
      });
      return;
    }

    setIsCreatingCollection(true);
    try {
      const created = await createCollection(
        {
          name,
          description: newCollectionDescription.trim(),
          type: targetType as CollectionType,
          iconKey: newCollectionIconKey,
          colorKey: newCollectionColorKey,
          isPublic: isNewCollectionPublic,
        },
        token,
      );

      setCollections((previous) => sortCollections([...previous, created]));
      setSelectedCollectionIds((previous) =>
        previous.includes(created._id) ? previous : [...previous, created._id],
      );
      setTotalCollectionCount((previous) => (previous === null ? previous : previous + 1));
      setNewCollectionName('');
      setNewCollectionDescription('');
      setNewCollectionIconKey(DEFAULT_COLLECTION_ICON_KEY);
      setNewCollectionColorKey(DEFAULT_COLLECTION_COLOR_KEY);
      setIsNewCollectionPublic(false);
      setIsCreateDialogOpen(false);

      success({
        title: t('collections.modal.createdTitle'),
        message: t('collections.modal.createdMessage', { name: created.name }),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('collections.modal.createFailedTitle'),
        message:
          error?.response?.data?.message || error?.message || t('collections.modal.tryAgain'),
      });
    } finally {
      setIsCreatingCollection(false);
    }
  };

  const handleOpenEditCollection = (collection: CollectionItem) => {
    if (collection.isSystem || collection.isDefault || isBusy) return;

    setEditingCollection(collection);
    setEditCollectionName(collection.name || '');
    setEditCollectionDescription(collection.description || '');
    setEditCollectionIconKey(getCollectionIcon(collection.iconKey).key);
    setEditCollectionColorKey(getCollectionColorOption(collection.colorKey).key);
    setIsEditCollectionPublic(Boolean(collection.isPublic));
  };

  const handleUpdateCollection = async () => {
    if (!token || !editingCollection || isUpdatingCollection) return;

    const name = editCollectionName.trim();
    if (!name) {
      warning({
        title: t('collections.modal.missingNameTitle'),
        message: t('collections.modal.missingNameMessage'),
      });
      return;
    }

    setIsUpdatingCollection(true);
    try {
      const updated = await updateCollection(
        editingCollection._id,
        {
          name,
          description: editCollectionDescription.trim(),
          iconKey: editCollectionIconKey,
          colorKey: editCollectionColorKey,
          isPublic: isEditCollectionPublic,
        },
        token,
      );

      setCollections((previous) =>
        sortCollections(previous.map((item) => (item._id === updated._id ? updated : item))),
      );
      setEditingCollection(null);

      success({
        title: t('collections.modal.updatedTitle', 'Đã cập nhật bộ sưu tập'),
        message: t('collections.modal.updatedMessage', {
          name: updated.name,
          defaultValue: `Đã cập nhật ${updated.name}.`,
        }),
      });
    } catch (error: any) {
      showErrorToast({
        title: t('collections.modal.updateFailedTitle', 'Không thể cập nhật bộ sưu tập'),
        message:
          error?.response?.data?.message || error?.message || t('collections.modal.tryAgain'),
      });
    } finally {
      setIsUpdatingCollection(false);
    }
  };

  const handleSaveChanges = async () => {
    if (!token || !targetId || isSaving || isCreatingCollection) return;

    const normalizedCollectionIds = Array.from(new Set(selectedCollectionIds));
    if (
      normalizedCollectionIds.length === 0 &&
      !window.confirm(t('collections.modal.confirmRemoveAll'))
    ) {
      return;
    }

    setIsSaving(true);
    try {
      const response = await syncTargetCollections(
        {
          targetType,
          targetId,
          collectionIds: normalizedCollectionIds,
        },
        token,
      );

      const result: SaveToCollectionModalResult = {
        saved: Boolean(response.saved),
        collectionIds: normalizedCollectionIds,
        addedCollectionIds: response.addedCollectionIds || [],
        removedCollectionIds: response.removedCollectionIds || [],
        saveCreated: Boolean(response.saveCreated),
      };

      success({
        title: response.saved
          ? t('collections.modal.savedTitle')
          : t('collections.modal.removedAllTitle'),
        message: response.saved
          ? t('collections.modal.savedMessage', { target: targetLabel.toLowerCase() })
          : t('collections.modal.removedAllMessage', { target: targetLabel.toLowerCase() }),
      });

      onClose();
      onSavedChange?.(result);
    } catch (error: any) {
      showErrorToast({
        title: t('collections.modal.saveFailedTitle'),
        message:
          error?.response?.data?.message || error?.message || t('collections.modal.tryAgain'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/30 px-3 py-5 backdrop-blur-[3px] sm:px-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isBusy &&
          !isCreateDialogOpen &&
          !editingCollection
        ) {
          onClose();
        }
      }}
      role="presentation"
    >
      <section
        className="flex max-h-[90vh] w-full max-w-[500px] flex-col overflow-hidden rounded-xl bg-white dark:bg-slate-800 shadow-[0_24px_80px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.6)]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-to-collection-modal-title"
      >
        <header className="relative flex items-center justify-center border-b border-slate-200 dark:border-white/10 px-4 py-4 sm:px-6">
          <h3
            id="save-to-collection-modal-title"
            className="text-[18px] sm:text-[20px] font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white"
          >
            {t('collections.modal.title')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-60 sm:right-6"
            aria-label={t('collections.modal.closeAria')}
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <div>
            <div className="mb-3 flex items-center justify-end gap-3">
              <div className="flex shrink-0 items-center gap-2">
                {collections.length > 0 && selectedCollectionIds.length < collections.length ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCollectionIds(collections.map((c) => c._id))}
                    className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
                  >
                    {t('collections.modal.selectAll', 'Chọn tất cả')}
                  </button>
                ) : null}
                {selectedCollectionIds.length > 0 ? (
                  <button
                    type="button"
                    title={t('collections.modal.deselectAll', 'Bỏ chọn tất cả')}
                    onClick={() => setSelectedCollectionIds([])}
                    className="group flex shrink-0 items-center gap-1.5 rounded-full bg-[#eef2ff] px-3 py-1 text-[12px] font-bold text-[#4338ca] transition-colors hover:bg-[#e0e7ff] dark:bg-[#4f46e5]/20 dark:text-[#a5b4fc] dark:hover:bg-[#4f46e5]/30"
                  >
                    <span className="block group-hover:hidden">
                      {t('collections.modal.selectedCount', {
                        count: selectedCollectionIds.length,
                      })}
                    </span>
                    <span className="hidden group-hover:block">
                      {t('collections.modal.deselectAll', 'Bỏ chọn tất cả')}
                    </span>
                    <X size={12} className="opacity-70" strokeWidth={3} />
                  </button>
                ) : null}
              </div>
            </div>

            {isCollectionsLoading ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-700/50 px-4 py-5 text-[14px] font-semibold text-slate-500 dark:text-slate-300">
                <Loader2 size={16} className="animate-spin" />
                {t('collections.modal.loading')}
              </div>
            ) : collections.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/10 bg-white dark:bg-slate-700/50 px-4 py-5 text-[14px] leading-relaxed text-slate-500 dark:text-slate-300">
                {emptyStateMessage}
              </div>
            ) : (
              <div className="grid gap-2.5">
                {collections.map((collection) => {
                  const isSelected = selectedCollectionIds.includes(collection._id);
                  const displayName = collection.nameKey
                    ? t(collection.nameKey, { defaultValue: collection.name })
                    : collection.name;
                  const iconOption = getCollectionIcon(collection.iconKey);
                  const CollectionIcon = iconOption.icon;
                  const colorClasses = getCollectionColorClasses(collection.colorKey);
                  const canEditCollection = !collection.isSystem && !collection.isDefault;

                  return (
                    <label
                      key={collection._id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 transition ${colorClasses.card} ${
                        isSelected
                          ? `ring-2 ${colorClasses.ring}`
                          : 'hover:border-slate-300 hover:bg-slate-100/70 dark:hover:border-white/20 dark:hover:bg-slate-700/60'
                      } ${isBusy ? 'pointer-events-none opacity-80' : ''}`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isSelected}
                        onChange={() => toggleCollectionSelection(collection._id)}
                      />

                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colorClasses.iconBox}`}
                        aria-hidden="true"
                      >
                        <CollectionIcon
                          size={18}
                          className={iconOption.key === 'heart' && isSelected ? 'fill-current' : ''}
                        />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[15px] font-bold text-slate-900 dark:text-white">
                            {displayName}
                          </span>
                        </span>
                        <span className="mt-1 block text-[13px] text-slate-500 dark:text-slate-400">
                          {t('collections.modal.itemsSummary', {
                            count: collection.itemCount || 0,
                          })}
                        </span>
                      </span>

                      {canEditCollection ? (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            handleOpenEditCollection(collection);
                          }}
                          disabled={isBusy}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-slate-500 transition hover:border-violet-200 hover:text-[#5146E8] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-violet-400/40 dark:hover:text-violet-200"
                          aria-label={t('collections.modal.editCollectionAria', 'Chỉnh sửa bộ sưu tập')}
                        >
                          <Pencil size={15} />
                        </button>
                      ) : null}

                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                          isSelected
                            ? 'border-[#4f46e5] bg-[#e0e7ff] text-[#4f46e5] dark:border-[#4f46e5] dark:bg-[#4f46e5]/30 dark:text-[#a5b4fc]'
                            : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
          <div className="mt-5 flex justify-center">
            <div className="flex flex-col items-center gap-2">
              <div className="relative inline-flex max-w-full">
                <button
                  type="button"
                  disabled={isCreateCollectionButtonDisabled}
                  aria-disabled={isCreateCollectionButtonDisabled}
                  title={isCollectionLimitReached ? 'Nâng cấp CooKink Premium' : undefined}
                  onClick={() => {
                    if (isCreateCollectionButtonDisabled) return;
                    if (isCollectionLimitReached) {
                      onClose();
                      navigate('/premium');
                      return;
                    }
                    setNewCollectionName('');
                    setNewCollectionDescription('');
                    setNewCollectionIconKey(DEFAULT_COLLECTION_ICON_KEY);
                    setNewCollectionColorKey(DEFAULT_COLLECTION_COLOR_KEY);
                    setIsNewCollectionPublic(false);
                    setIsCreateDialogOpen(true);
                  }}
                  className={`group inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-full text-center text-[14px] font-semibold leading-tight transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isCollectionLimitReached
                      ? 'relative overflow-hidden p-[2px] hover:scale-[1.03] hover:shadow-[0_0_20px_rgba(199,125,255,0.4)] active:scale-[0.97] dark:hover:shadow-[0_0_20px_rgba(199,125,255,0.2)]'
                      : 'border-[#c7d2fe] bg-[#f8faff] text-[#4338ca] hover:border-[#a5b4fc] hover:bg-[#eef2ff] dark:border-[#4f46e5]/40 dark:bg-[#4f46e5]/10 dark:text-[#a5b4fc] dark:hover:border-[#4f46e5] dark:hover:bg-[#4f46e5]/20'
                  }`}
                >
                  {isCollectionLimitReached ? (
                    <>
                      <div className="absolute inset-[-1000%] animate-[spin_4s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF7AC8_0%,#C77DFF_25%,#8B7CFF_50%,#C77DFF_75%,#FF7AC8_100%)]" />
                      <div className="relative flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 transition-all duration-300 group-hover:bg-transparent dark:bg-[#0f1a30] dark:group-hover:bg-transparent">
                        <Crown
                          size={16}
                          className="shrink-0 text-[#C77DFF] transition-all duration-300 group-hover:-rotate-12 group-hover:scale-110 group-hover:text-white group-hover:drop-shadow-sm"
                        />
                        <span className="bg-gradient-to-r from-[#8B7CFF] to-[#FF7AC8] bg-clip-text font-bold text-transparent transition-all duration-300 group-hover:text-white group-hover:drop-shadow-md">
                          {createCollectionButtonLabel}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      {createCollectionButtonLabel}
                    </>
                  )}
                </button>
              </div>
              {!isPremiumUser ? (
                <p className="text-center text-[13px] font-medium text-slate-500 dark:text-slate-400">
                  Tài khoản của bạn được phép quản lý tối đa 3 bộ sưu tập
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 dark:border-white/10 px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
          <Button type="button" variant="outline" onClick={onClose} disabled={isBusy}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => void handleSaveChanges()}
            disabled={isBusy || isCollectionsLoading}
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <FolderPlus size={16} />}
            {t('collections.modal.saveButton')}
          </Button>
        </footer>
      </section>

      {isCreateDialogOpen ? (
        <div
          className="fixed inset-0 z-[121] flex items-center justify-center bg-slate-950/28 dark:bg-slate-950/60 px-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isCreatingCollection) {
              setIsCreateDialogOpen(false);
            }
          }}
          role="presentation"
        >
          <section
            className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-xl bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] dark:bg-slate-800 dark:shadow-[0_24px_80px_rgba(0,0,0,0.6)] sm:p-6"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-collection-dialog-title"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h4
                  id="create-collection-dialog-title"
                  className="text-[20px] font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white"
                >
                  {t('collections.modal.createDialogTitle')}
                </h4>
                <p className="mt-1 text-[14px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t('collections.modal.createDialogDescription')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateDialogOpen(false)}
                disabled={isCreatingCollection}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={t('collections.modal.closeCreateDialogAria')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-4">
              <div className="grid gap-2">
                <span className="text-[15px] font-bold text-slate-900 dark:text-white">
                  {t('collections.modal.createLabel')}
                </span>
                <div className="relative">
                  <CollectionAppearancePicker
                    iconKey={newCollectionIconKey}
                    colorKey={newCollectionColorKey}
                    onIconChange={setNewCollectionIconKey}
                    onColorChange={setNewCollectionColorKey}
                    disabled={isCreatingCollection}
                  />
                  <input
                    value={newCollectionName}
                    onChange={(event) => setNewCollectionName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void handleCreateCollection();
                      }
                    }}
                    maxLength={60}
                    placeholder={namePlaceholder}
                    className="peer w-full rounded-xl border border-line bg-surface py-3.5 pl-[82px] pr-4 text-[14px] font-semibold text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all focus:rounded-none focus:border-transparent focus:bg-transparent focus:shadow-none dark:shadow-none"
                  />
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Bấm vào biểu tượng để chọn icon và màu.
                </p>
              </div>

              <label className="grid gap-2">
                <span className="text-[15px] font-bold text-slate-900 dark:text-white">
                  {t('collections.modal.descriptionLabel')}
                </span>
                <div className="relative">
                  <textarea
                    value={newCollectionDescription}
                    onChange={(event) => setNewCollectionDescription(event.target.value)}
                    maxLength={200}
                    rows={2}
                    placeholder={descriptionPlaceholder}
                    className="peer min-h-[72px] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-[14px] leading-[1.6] text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-all focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
                  />
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
                </div>
              </label>

              <button
                type="button"
                role="switch"
                aria-checked={isNewCollectionPublic}
                onClick={() => setIsNewCollectionPublic((previous) => !previous)}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-slate-700/50 px-4 py-3 text-left transition hover:border-slate-300 hover:bg-slate-50 dark:hover:border-white/20 dark:hover:bg-slate-700/80"
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold text-slate-900 dark:text-white">
                    {t('collections.modal.publicLabel')}
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('collections.modal.publicHint')}
                  </span>
                </span>
                <span
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                    isNewCollectionPublic
                      ? 'border-[#4f46e5] bg-[#4f46e5] dark:border-[#6366f1] dark:bg-[#6366f1]'
                      : 'border-[#4f46e5]/20 bg-[#4f46e5]/10 dark:border-[#6366f1]/30 dark:bg-[#6366f1]/10'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      isNewCollectionPublic ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateDialogOpen(false)}
                disabled={isCreatingCollection}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => void handleCreateCollection()}
                disabled={isCreatingCollection || !newCollectionName.trim()}
              >
                {isCreatingCollection ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                {t('collections.modal.createButton')}
              </Button>
            </div>
          </section>
        </div>
      ) : null}

      {editingCollection ? (
        <div
          className="fixed inset-0 z-[121] flex items-center justify-center bg-slate-950/28 px-4 backdrop-blur-[2px] dark:bg-slate-950/60"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isUpdatingCollection) {
              setEditingCollection(null);
            }
          }}
          role="presentation"
        >
          <section
            className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-xl bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] dark:bg-slate-800 dark:shadow-[0_24px_80px_rgba(0,0,0,0.6)] sm:p-6"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-collection-dialog-title"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h4
                  id="edit-collection-dialog-title"
                  className="text-[20px] font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white"
                >
                  {t('collections.modal.editDialogTitle', 'Chỉnh sửa bộ sưu tập')}
                </h4>
                <p className="mt-1 text-[14px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t(
                    'collections.modal.editDialogDescription',
                    'Cập nhật tên, mô tả, icon và màu của bộ sưu tập.',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCollection(null)}
                disabled={isUpdatingCollection}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label={t('collections.modal.closeEditDialogAria', 'Đóng chỉnh sửa bộ sưu tập')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-4">
              <div className="grid gap-2">
                <span className="text-[15px] font-bold text-slate-900 dark:text-white">
                  {t('collections.modal.createLabel')}
                </span>
                <div className="relative">
                  <CollectionAppearancePicker
                    iconKey={editCollectionIconKey}
                    colorKey={editCollectionColorKey}
                    onIconChange={setEditCollectionIconKey}
                    onColorChange={setEditCollectionColorKey}
                    disabled={isUpdatingCollection}
                  />
                  <input
                    value={editCollectionName}
                    onChange={(event) => setEditCollectionName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void handleUpdateCollection();
                      }
                    }}
                    maxLength={60}
                    placeholder={namePlaceholder}
                    className="peer w-full rounded-xl border border-line bg-surface py-3.5 pl-[82px] pr-4 text-[14px] font-semibold text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all focus:rounded-none focus:border-transparent focus:bg-transparent focus:shadow-none dark:shadow-none"
                  />
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Bấm vào biểu tượng để chọn icon và màu.
                </p>
              </div>

              <label className="grid gap-2">
                <span className="text-[15px] font-bold text-slate-900 dark:text-white">
                  {t('collections.modal.descriptionLabel')}
                </span>
                <div className="relative">
                  <textarea
                    value={editCollectionDescription}
                    onChange={(event) => setEditCollectionDescription(event.target.value)}
                    maxLength={200}
                    rows={2}
                    placeholder={descriptionPlaceholder}
                    className="peer min-h-[72px] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-[14px] leading-[1.6] text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all focus:rounded-none focus:border-transparent focus:bg-transparent focus:shadow-none dark:shadow-none"
                  />
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
                </div>
              </label>

              <button
                type="button"
                role="switch"
                aria-checked={isEditCollectionPublic}
                onClick={() => setIsEditCollectionPublic((previous) => !previous)}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-700/50 dark:hover:border-white/20 dark:hover:bg-slate-700/80"
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold text-slate-900 dark:text-white">
                    {t('collections.modal.publicLabel')}
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('collections.modal.publicHint')}
                  </span>
                </span>
                <span
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                    isEditCollectionPublic
                      ? 'border-[#4f46e5] bg-[#4f46e5] dark:border-[#6366f1] dark:bg-[#6366f1]'
                      : 'border-[#4f46e5]/20 bg-[#4f46e5]/10 dark:border-[#6366f1]/30 dark:bg-[#6366f1]/10'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      isEditCollectionPublic ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingCollection(null)}
                disabled={isUpdatingCollection}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => void handleUpdateCollection()}
                disabled={isUpdatingCollection || !editCollectionName.trim()}
              >
                {isUpdatingCollection ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                {t('collections.modal.updateButton', 'Cập nhật')}
              </Button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
