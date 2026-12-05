import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { Area, Point } from 'react-easy-crop';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import LeaveEditorDialog from '../../../features/recipe-editor/components/LeaveEditorDialog';
import CropImageModal from '../../../components/create-recipe/CropImageModal';
import ImagePreviewModal, { type ImagePreviewItem } from '../../../components/create-recipe/ImagePreviewModal';
import RecipeSmartCompletionPreview from '../../../components/create-recipe/RecipeSmartCompletionPreview';
import type { IngredientListItem, SortableItem, GalleryItem } from '../../../types/createRecipe';

const LANDSCAPE_ASPECT = 4 / 3;

export interface CreateRecipeModalsProps {
  // Navigation / Exit
  showExitPrompt: boolean;
  hasPersistedDraft: boolean;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  handlePromptCancel: () => void;
  handlePromptDelete: () => void;
  handlePromptSave: () => Promise<void>;

  // Images
  showDeleteImagePrompt: boolean;
  pendingDeleteCoverOnly: boolean;
  confirmRemoveImage: () => void;
  cancelRemoveImage: () => void;

  isCropOpen: boolean;
  cropSource: string | null;
  crop: Point;
  zoom: number;
  isCropping: boolean;
  setCrop: (crop: Point) => void;
  setZoom: (zoom: number) => void;
  handleCropComplete: (croppedArea: Area, croppedAreaPixels: Area) => void;
  closeCropper: () => void;
  handleCropConfirm: () => void;

  previewImageUrl: string | null;
  previewImagesGroup: ImagePreviewItem[];
  dishPreviewImages: ImagePreviewItem[];
  previewImageSourceId: string | null;
  setPreviewImageUrl: (url: string | null) => void;
  setPreviewImageSourceId: (id: string | null) => void;
  coverSourceId: string | null;
  galleryImages: GalleryItem[];
  handleSelectCover: (item: GalleryItem) => void;
  closeImagePreview: () => void;

  // AI & Bulk
  showAiSuccessDialog: boolean;
  setShowAiSuccessDialog: (show: boolean) => void;

  showIngredientBulkDelete: boolean;
  ingredients: IngredientListItem[];
  selectedIngredientIds: string[];
  setSelectedIngredientIds: React.Dispatch<React.SetStateAction<string[]>>;
  handleBulkDeleteIngredients: () => void;
  setShowIngredientBulkDelete: (show: boolean) => void;

  showStepBulkDelete: boolean;
  steps: SortableItem[];
  selectedStepIds: string[];
  setSelectedStepIds: React.Dispatch<React.SetStateAction<string[]>>;
  handleBulkDeleteSteps: () => void;
  setShowStepBulkDelete: (show: boolean) => void;

  showAiCookTimeConfirm: boolean;
  pendingAiCookTime: string | null;
  setCookTimeMin: (val: string) => void;
  setPendingAiCookTime: (val: string | null) => void;
  setShowAiCookTimeConfirm: (show: boolean) => void;

  showAiServingsConfirm: boolean;
  pendingAiServings: string | null;
  setServings: (val: string) => void;
  setPendingAiServings: (val: string | null) => void;
  setShowAiServingsConfirm: (show: boolean) => void;

  showAiCompletionPreview: boolean;
  setShowAiCompletionPreview: (show: boolean) => void;
  aiCompletionPayload: any;
  handleAiCompletionApply: (data: any, target: string, selectedTitle?: string, replaceMode?: boolean) => void;
  showAiReplaceConfirm: boolean;
  setShowAiReplaceConfirm: (show: boolean) => void;
  pendingAiReplaceData: { data: any; target: string; selectedTitle?: string } | null;

  // Publish / Delete
  showPublishConfirm: boolean;
  setShowPublishConfirm: (show: boolean) => void;
  handleSaveRef: React.MutableRefObject<(isPublish: boolean, options?: { redirect?: boolean }) => Promise<boolean>>;

  isDeleteConfirmOpen: boolean;
  isDeleting: boolean;
  handleDeleteRecipe: () => void;
  setIsDeleteConfirmOpen: (show: boolean) => void;

  markDirty: () => void;
}

export function CreateRecipeModals(props: CreateRecipeModalsProps) {
  const { t } = useTranslation();

  return (
    <>
      <LeaveEditorDialog
        open={props.showExitPrompt}
        hasPersistedDraft={props.hasPersistedDraft}
        hasUnsavedChanges={props.hasUnsavedChanges}
        isWorking={props.isSaving}
        showSaveAction
        title={t('recipe.create.unsavedTitle')}
        persistedDraftMessage={t('recipe.create.unsavedMessage')}
        localDraftMessage={t('recipe.create.unsavedMessage')}
        stayLabel={t('common.cancel')}
        deleteDraftAndLeaveLabel={t('recipe.create.discardAndLeave')}
        discardAndLeaveLabel={t('recipe.create.discardAndLeave')}
        saveDraftAndLeaveLabel={t('common.save')}
        processingLabel={t('recipe.create.saving')}
        onStay={props.handlePromptCancel}
        onDiscardLocalAndLeave={props.handlePromptDelete}
        onDeleteDraftAndLeave={props.handlePromptDelete}
        onSaveDraftAndLeave={() => {
          void props.handlePromptSave();
        }}
      />
      <ConfirmDialog
        open={props.showDeleteImagePrompt}
        title={t('recipe.create.deleteImageTitle')}
        description={
          props.pendingDeleteCoverOnly
            ? t('recipe.create.deleteCoverConfirmMessage')
            : t('recipe.create.deleteGalleryConfirmMessage')
        }
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={props.confirmRemoveImage}
        onCancel={props.cancelRemoveImage}
      />

      <ConfirmDialog
        open={props.showAiSuccessDialog}
        title="Thành công"
        description="Đã thêm dữ liệu từ AI. Vui lòng kiểm tra lại công thức trước khi lưu."
        confirmLabel="Đồng ý"
        variant="success"
        onConfirm={() => props.setShowAiSuccessDialog(false)}
        hideCancel
        onCancel={() => props.setShowAiSuccessDialog(false)}
      />

      <ConfirmDialog
        open={props.showIngredientBulkDelete}
        title="Xóa nguyên liệu"
        description={
          <div>
            <div className="mb-3 mt-2 flex items-center justify-end gap-3">
              <div className="flex shrink-0 items-center gap-2">
                {props.ingredients.length > 0 && props.selectedIngredientIds.length < props.ingredients.length ? (
                  <button
                    type="button"
                    onClick={() => props.setSelectedIngredientIds(props.ingredients.map((c) => c.id))}
                    className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
                  >
                    {t('collections.modal.selectAll', 'Chọn tất cả')}
                  </button>
                ) : null}
                {props.selectedIngredientIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => props.setSelectedIngredientIds([])}
                    className="group flex shrink-0 items-center gap-1.5 rounded-full bg-[#eef2ff] px-3 py-1 text-[12px] font-bold text-[#4338ca] transition-colors hover:bg-[#e0e7ff] dark:bg-[#4f46e5]/20 dark:text-[#a5b4fc] dark:hover:bg-[#4f46e5]/30"
                  >
                    <span className="block group-hover:hidden">
                      {props.selectedIngredientIds.length} mục đã chọn
                    </span>
                    <span className="hidden group-hover:block">
                      {t('collections.modal.deselectAll', 'Bỏ chọn tất cả')}
                    </span>
                    <X size={12} className="opacity-70" strokeWidth={3} />
                  </button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
              {props.ingredients.map((ing) => (
                <label
                  key={ing.id}
                  className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg"
                >
                  <input
                    type="checkbox"
                    checked={props.selectedIngredientIds.includes(ing.id)}
                    onChange={(e) => {
                      if (e.target.checked) props.setSelectedIngredientIds((prev) => [...prev, ing.id]);
                      else props.setSelectedIngredientIds((prev) => prev.filter((id) => id !== ing.id));
                    }}
                    className="w-5 h-5 rounded border-gray-300 accent-[#8670ff]"
                  />
                  <span className="text-sm text-ink truncate">
                    {ing.type === 'section'
                      ? ing.title || 'Phần không tên'
                      : ing.rawText || 'Nguyên liệu trống'}
                  </span>
                </label>
              ))}
            </div>
          </div>
        }
        confirmLabel={`Xóa ${props.selectedIngredientIds.length} mục`}
        cancelLabel={t('common.cancel')}
        onConfirm={props.handleBulkDeleteIngredients}
        onCancel={() => {
          props.setShowIngredientBulkDelete(false);
          props.setSelectedIngredientIds([]);
        }}
      />

      <ConfirmDialog
        open={props.showStepBulkDelete}
        title="Xóa các bước"
        description={
          <div>
            <div className="mb-3 mt-2 flex items-center justify-end gap-3">
              <div className="flex shrink-0 items-center gap-2">
                {props.steps.length > 0 && props.selectedStepIds.length < props.steps.length ? (
                  <button
                    type="button"
                    onClick={() => props.setSelectedStepIds(props.steps.map((c) => c.id))}
                    className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
                  >
                    {t('collections.modal.selectAll', 'Chọn tất cả')}
                  </button>
                ) : null}
                {props.selectedStepIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => props.setSelectedStepIds([])}
                    className="group flex shrink-0 items-center gap-1.5 rounded-full bg-[#eef2ff] px-3 py-1 text-[12px] font-bold text-[#4338ca] transition-colors hover:bg-[#e0e7ff] dark:bg-[#4f46e5]/20 dark:text-[#a5b4fc] dark:hover:bg-[#4f46e5]/30"
                  >
                    <span className="block group-hover:hidden">
                      {props.selectedStepIds.length} mục đã chọn
                    </span>
                    <span className="hidden group-hover:block">
                      {t('collections.modal.deselectAll', 'Bỏ chọn tất cả')}
                    </span>
                    <X size={12} className="opacity-70" strokeWidth={3} />
                  </button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
              {props.steps.map((step, index) => (
                <label
                  key={step.id}
                  className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg"
                >
                  <input
                    type="checkbox"
                    checked={props.selectedStepIds.includes(step.id)}
                    onChange={(e) => {
                      if (e.target.checked) props.setSelectedStepIds((prev) => [...prev, step.id]);
                      else props.setSelectedStepIds((prev) => prev.filter((id) => id !== step.id));
                    }}
                    className="w-5 h-5 rounded border-gray-300 accent-[#8670ff]"
                  />
                  <span className="text-sm text-ink truncate">
                    Bước {index + 1}: {step.text || 'Bước trống'}
                  </span>
                </label>
              ))}
            </div>
          </div>
        }
        confirmLabel={`Xóa ${props.selectedStepIds.length} mục`}
        cancelLabel={t('common.cancel')}
        onConfirm={props.handleBulkDeleteSteps}
        onCancel={() => {
          props.setShowStepBulkDelete(false);
          props.setSelectedStepIds([]);
        }}
      />
      <CropImageModal
        isOpen={props.isCropOpen}
        image={props.cropSource}
        crop={props.crop}
        zoom={props.zoom}
        aspect={LANDSCAPE_ASPECT}
        isCropping={props.isCropping}
        onCropChange={props.setCrop}
        onZoomChange={props.setZoom}
        onCropComplete={props.handleCropComplete}
        onClose={props.closeCropper}
        onConfirm={props.handleCropConfirm}
        confirmLabel={t('recipe.create.cropConfirm')}
      />
      <ImagePreviewModal
        imageUrl={props.previewImageUrl}
        images={props.previewImagesGroup.length > 0 ? props.previewImagesGroup : props.dishPreviewImages}
        activeImageId={props.previewImageSourceId}
        onImageChange={(image) => {
          props.setPreviewImageUrl(image.url);
          props.setPreviewImageSourceId(image.id);
        }}
        imageAlt={t('recipe.create.previewImageAlt')}
        actions={
          props.previewImageSourceId &&
            props.previewImageSourceId !== props.coverSourceId &&
            props.galleryImages.some((item) => item.id === props.previewImageSourceId) ? (
            <Button
              variant="primary"
              size="sm"
              type="button"
              onClick={() => {
                const item = props.galleryImages.find((img) => img.id === props.previewImageSourceId);
                if (!item) return;
                props.handleSelectCover(item);
              }}
            >
              {t('recipe.create.setAsCover')}
            </Button>
          ) : undefined
        }
        onClose={props.closeImagePreview}
      />
      <ConfirmDialog
        open={props.showPublishConfirm}
        title={t('recipe.create.publishConfirmTitle')}
        description={t('recipe.create.publishConfirmDescription')}
        confirmLabel={t('recipe.create.publish')}
        cancelLabel={t('common.cancel')}
        onConfirm={async () => {
          props.setShowPublishConfirm(false);
          await props.handleSaveRef.current(true, { redirect: true });
        }}
        onCancel={() => props.setShowPublishConfirm(false)}
        variant="primary"
        isLoading={props.isSaving}
      />
      <ConfirmDialog
        open={props.isDeleteConfirmOpen}
        title={t('recipe.create.deleteConfirmTitle')}
        description={t('recipe.create.deleteConfirmMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={props.handleDeleteRecipe}
        onCancel={() => props.setIsDeleteConfirmOpen(false)}
        variant="danger"
        isLoading={props.isDeleting}
      />
      <ConfirmDialog
        open={props.showAiCookTimeConfirm}
        title="Đổi thời gian nấu"
        description="Công thức hiện đã có thời gian nấu. Bạn có muốn thay bằng thời gian AI đề xuất không?"
        confirmLabel="Dùng thời gian AI đề xuất"
        cancelLabel="Giữ thời gian hiện tại"
        onConfirm={() => {
          props.setCookTimeMin(props.pendingAiCookTime || '');
          props.setPendingAiCookTime(null);
          props.setShowAiCookTimeConfirm(false);
          props.markDirty();
        }}
        onCancel={() => {
          props.setPendingAiCookTime(null);
          props.setShowAiCookTimeConfirm(false);
        }}
        variant="primary"
      />
      <ConfirmDialog
        open={props.showAiServingsConfirm}
        title="Đổi khẩu phần"
        description="Công thức hiện đã có khẩu phần. Bạn có muốn thay bằng khẩu phần AI đề xuất không?"
        confirmLabel="Dùng khẩu phần AI đề xuất"
        cancelLabel="Giữ khẩu phần hiện tại"
        onConfirm={() => {
          props.setServings(props.pendingAiServings || '');
          props.setPendingAiServings(null);
          props.setShowAiServingsConfirm(false);
          props.markDirty();
        }}
        onCancel={() => {
          props.setPendingAiServings(null);
          props.setShowAiServingsConfirm(false);
        }}
        variant="primary"
      />
      <ConfirmDialog
        open={props.showAiReplaceConfirm}
        title="Dữ liệu bị trùng lặp"
        description="Công thức của bạn đã có nguyên liệu hoặc các bước. Bạn muốn thay thế (xoá dữ liệu cũ) bằng dữ liệu từ AI, hay chỉ nối thêm vào cuối?"
        confirmLabel="Thay thế bằng dữ liệu AI"
        extraButtonLabel="Giữ hiện tại và nối thêm"
        cancelLabel="Huỷ bỏ"
        maxWidth="max-w-[540px]"
        onConfirm={() => {
          if (props.pendingAiReplaceData) {
            props.handleAiCompletionApply(
              props.pendingAiReplaceData.data,
              props.pendingAiReplaceData.target,
              props.pendingAiReplaceData.selectedTitle,
              true
            );
          }
          props.setShowAiReplaceConfirm(false);
        }}
        onExtraAction={() => {
          if (props.pendingAiReplaceData) {
            props.handleAiCompletionApply(
              props.pendingAiReplaceData.data,
              props.pendingAiReplaceData.target,
              props.pendingAiReplaceData.selectedTitle,
              false
            );
          }
          props.setShowAiReplaceConfirm(false);
        }}
        onCancel={() => {
          props.setShowAiReplaceConfirm(false);
        }}
        variant="primary"
      />
      <RecipeSmartCompletionPreview
        open={props.showAiCompletionPreview}
        onClose={() => props.setShowAiCompletionPreview(false)}
        payload={props.aiCompletionPayload}
        currentIngredients={props.ingredients}
        currentSteps={props.steps}
        onApply={props.handleAiCompletionApply}
      />
    </>
  );
}
