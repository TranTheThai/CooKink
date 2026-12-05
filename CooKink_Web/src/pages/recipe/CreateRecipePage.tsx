import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CircleCheck,
  Crop,
  Crown,
  ImagePlus,
  Lightbulb,
  Plus,
  Save,
  Sparkles,
  Trash,
  X,
} from 'lucide-react';
import type { Area } from 'react-easy-crop';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import DeleteButton from '../../components/DeleteButton';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import CropImageModal from '../../components/create-recipe/CropImageModal';
import ImageUploaderBox from '../../components/create-recipe/ImageUploaderBox';
import ImagePreviewModal, {
  type ImagePreviewItem,
} from '../../components/create-recipe/ImagePreviewModal';
import RecipeSmartCompletionPreview from '../../components/create-recipe/RecipeSmartCompletionPreview';
import SortableIngredientRow from '../../components/create-recipe/SortableIngredientRow';
import SortableStepRow from '../../components/create-recipe/SortableStepRow';
import UserAvatar from '../../components/ui/UserAvatar';
import { CreateRecipeModals } from './components/CreateRecipeModals';
import { uploadToCloudinary } from '../../services/uploads';
import { useAuth } from '../../context/AuthContext';
import { useAIChat } from '../../context/AIChatContext';
import { useAppHeaderContext } from '../../context/AppHeaderContext';
import { useToast } from '../../context/ToastContext';
import { createRecipe, getRecipe, updateRecipe, deleteRecipe } from '../../services/recipes';
import { getActiveCategories, type CategoryItem } from '../../services/categoryApi';
import { toDisplayUsername } from '../../services/userService';
import { useBlocker } from '../../hooks/useBlocker';
import {
  createRecipePromptSamples,
  pickRandomCreateRecipePrompts,
} from '../../data/createRecipePrompts';
import { mockCookingTips } from '../../data/createRecipeTips';
import { getRecipeDetailPath } from '../../utils/recipeIdentity';
import type {
  BlockerTx,
  CropUploadTarget,
  GalleryItem,
  IngredientListItem,
  IngredientPayloadItem,
  SortableItem,
} from '../../types/createRecipe';
import { cloudinaryPresets, cloudinaryUrl } from '../../utils/cloudinary';
import { handleDishImageError } from '../../utils/dishImage';
import { buildIngredientViewModel } from '../../utils/ingredientParser';
import { getCroppedBlob } from '../../utils/imageCrop';
import { parseServingInput, formatServings } from '../../utils/servingParser';
import HashtagEditableTextArea from '../../components/ui/HashtagEditableTextArea';
import BackButton from '../../components/navigation/BackButton';
import i18n from '../../i18n';

const RECIPE_TITLE_MAX_LENGTH = 100;
const RECIPE_DESC_MAX_LENGTH = 2000;
const INGREDIENT_MAX_LENGTH = 200;
const STEP_MAX_LENGTH = 2000;
const LANDSCAPE_ASPECT = 4 / 3;
const COOKING_TIP_ROTATE_MS = 5000;
const COOKING_TIP_TYPING_MS = 24;
const AI_PROMPT_ROTATE_MS = 5000;
const AI_PROMPT_VISIBLE_COUNT = 3;

const formatLegacyIngredientText = (item: any) => {
  const parts = [item?.quantity, item?.unit, item?.name].filter(Boolean);
  let text = parts.join(' ');
  if (item?.note) text = text ? `${text} (${item.note})` : item.note;
  return text.trim();
};

const makeId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const reindexIngredientItems = (items: IngredientListItem[]) =>
  items.map((item, index) => ({ ...item, order: index + 1 }));

const mapDefaultIngredientItems = (): IngredientListItem[] => {
  return [
    buildIngredientViewModel({
      id: 'ing-1',
      rawText: '',
      order: 1,
      isEditing: false,
    }),
  ];
};

const createDefaultSteps = (): SortableItem[] => [
  {
    id: 'step-1',
    text: '',
    placeholder: i18n.t('recipe.create.firstStepPlaceholder'),
  },
];

export default function CreateRecipePage() {
  const { t } = useTranslation();
  const { token, user } = useAuth();
  const { setDraftMessage, setScreenContext, setWidgetOpen } = useAIChat();
  const { setHeaderConfig, resetHeaderConfig } = useAppHeaderContext();
  const { success, error: showErrorToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { id: routeRecipeId } = useParams<{ id: string }>();
  const recipeId = routeRecipeId ?? null;
  const isEditMode = Boolean(recipeId);
  const [persistedRecipeId, setPersistedRecipeId] = useState<string | null>(null);
  const [ingredients, setIngredients] = useState<IngredientListItem[]>(() =>
    mapDefaultIngredientItems(),
  );
  const [steps, setSteps] = useState<SortableItem[]>(() => createDefaultSteps());
  const [categories, setCategories] = useState<string[]>([]);
  const [availableCategories, setAvailableCategories] = useState<CategoryItem[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<GalleryItem[]>([]);
  const [coverSourceId, setCoverSourceId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTipIndex, setActiveTipIndex] = useState(0);
  const [displayedTipText, setDisplayedTipText] = useState<string>(() => mockCookingTips[0] || '');
  const [visibleAiPrompts, setVisibleAiPrompts] = useState<string[]>(() =>
    pickRandomCreateRecipePrompts(AI_PROMPT_VISIBLE_COUNT),
  );
  const isPremium = Boolean(user?.premium?.isActive);
  const maxGalleryImages = isPremium ? 3 : 1;
  const maxTotalImages = isPremium ? 40 : 15;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('');
  const [cookTimeMin, setCookTimeMin] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewImageSourceId, setPreviewImageSourceId] = useState<string | null>(null);
  const [previewImagesGroup, setPreviewImagesGroup] = useState<ImagePreviewItem[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [showExitPrompt, setShowExitPrompt] = useState(false);
  const [showDeleteImagePrompt, setShowDeleteImagePrompt] = useState(false);
  const [pendingDeleteImageId, setPendingDeleteImageId] = useState<string | null>(null);
  const [pendingDeleteCoverOnly, setPendingDeleteCoverOnly] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<BlockerTx | null>(null);
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingCoverSourceId, setPendingCoverSourceId] = useState<string | null>(null);
  const [isCoverCropFromPicker, setIsCoverCropFromPicker] = useState(false);
  const [cropUploadTarget, setCropUploadTarget] = useState<CropUploadTarget>('cover');
  const [cropShouldSetCover, setCropShouldSetCover] = useState(true);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [openIngredientMenuId, setOpenIngredientMenuId] = useState<string | null>(null);
  const [aiCompletionPayload, setAiCompletionPayload] = useState<any>(null);
  const [showAiCompletionPreview, setShowAiCompletionPreview] = useState(false);
  const [pendingAiCookTime, setPendingAiCookTime] = useState<string | null>(null);
  const [showAiCookTimeConfirm, setShowAiCookTimeConfirm] = useState(false);
  const [pendingAiServings, setPendingAiServings] = useState<string | null>(null);
  const [showAiServingsConfirm, setShowAiServingsConfirm] = useState(false);
  const [showAiSuccessDialog, setShowAiSuccessDialog] = useState(false);
  const [showAiReplaceConfirm, setShowAiReplaceConfirm] = useState(false);
  const [pendingAiReplaceData, setPendingAiReplaceData] = useState<{
    data: any;
    target: string;
    selectedTitle?: string;
  } | null>(null);

  const [showIngredientBulkDelete, setShowIngredientBulkDelete] = useState(false);
  const [showStepBulkDelete, setShowStepBulkDelete] = useState(false);
  const [selectedIngredientIds, setSelectedIngredientIds] = useState<string[]>([]);
  const [selectedStepIds, setSelectedStepIds] = useState<string[]>([]);

  const [visibleCategoryCount, setVisibleCategoryCount] = useState(10);
  const [lastExpandedCategoryCount, setLastExpandedCategoryCount] = useState(10);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const allowNextNavigationRef = useRef(false);
  const cropObjectUrlRef = useRef<string | null>(null);
  const appliedAiDraftRef = useRef(false);
  const authorName = user?.displayName || user?.name || t('profile.defaultName');
  const authorUsername = toDisplayUsername(user?.username, user?.uid || user?.id);
  const handleSaveRef = useRef<
    (isPublic: boolean, options?: { redirect?: boolean }) => Promise<boolean>
  >(async () => false);
  const primaryBtn =
    'inline-flex items-center gap-2 rounded-[14px] bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-2.5 font-semibold text-white shadow-app transition duration-200 hover:shadow-[0_12px_26px_rgba(47,111,246,0.2)] active:scale-[0.98]';
  const outlineBtn =
    'inline-flex items-center gap-2 rounded-[14px] bg-glass px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:shadow-[0_12px_26px_rgba(28,40,70,0.14)] active:scale-[0.98]';

  useEffect(() => {
    getActiveCategories().then(setAvailableCategories).catch(console.error);
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setScreenContext({
        screen: 'create_recipe',
        route: isEditMode && recipeId ? `/recipes/${recipeId}/edit` : '/recipes/new',
        hints: {
          mode: isEditMode ? 'edit' : 'create',
          recipeId: recipeId || '',
          draftData: {
            title: title.trim(),
            description: description.trim(),
            servings: servings.trim(),
            cookTimeMin: cookTimeMin.trim(),
            ingredientItems: ingredients,
            steps,
          },
        },
      });
    }, 800);
    return () => clearTimeout(handler);
  }, [
    isEditMode,
    recipeId,
    setScreenContext,
    title,
    description,
    servings,
    cookTimeMin,
    ingredients,
    steps,
  ]);

  useEffect(() => {
    const handleAiApply = (e: any) => {
      const payload = e.detail;
      if (payload && payload.type === 'recipe_smart_completion') {
        setAiCompletionPayload(payload);
        setShowAiCompletionPreview(true);
      }
    };
    window.addEventListener('ai_recipe_smart_completion_apply', handleAiApply);
    return () => window.removeEventListener('ai_recipe_smart_completion_apply', handleAiApply);
  }, []);

  const handleAiCompletionApply = useCallback(
    (data: any, target: string, selectedTitle?: string, replaceMode?: boolean) => {
      if (replaceMode === undefined) {
        const isAppendAction = ['ingredients', 'steps', 'full_completion'].includes(target);
        const hasExistingIngredients =
          ingredients.length > 1 ||
          (ingredients[0] &&
            'rawText' in ingredients[0] &&
            (ingredients[0] as any).rawText.trim() !== '');
        const hasExistingSteps = steps.length > 1 || (steps[0] && steps[0].text.trim() !== '');

        const hasExistingData =
          (target === 'ingredients' && hasExistingIngredients) ||
          (target === 'steps' && hasExistingSteps) ||
          (target === 'full_completion' && (hasExistingIngredients || hasExistingSteps));

        if (isAppendAction && hasExistingData) {
          setPendingAiReplaceData({ data, target, selectedTitle });
          setShowAiReplaceConfirm(true);
          setShowAiCompletionPreview(false);
          return;
        }
      }

      setShowAiCompletionPreview(false);
      markDirty();

      if (selectedTitle) {
        setTitle(selectedTitle);
      }

      if (target !== 'full_completion' && data.fieldsToFill?.description) {
        setDescription(data.fieldsToFill.description);
      }

      if (target !== 'full_completion' && data.fieldsToFill?.cookTimeMin) {
        if (!cookTimeMin) {
          setCookTimeMin(String(data.fieldsToFill.cookTimeMin));
        } else {
          setPendingAiCookTime(String(data.fieldsToFill.cookTimeMin));
          setShowAiCookTimeConfirm(true);
        }
      }

      if (target !== 'full_completion' && data.fieldsToFill?.servings) {
        const formatted = formatServings(data.fieldsToFill.servings);
        if (!servings) {
          setServings(formatted);
        } else {
          setPendingAiServings(formatted);
          setShowAiServingsConfirm(true);
        }
      }

      if (target === 'full_completion' && data.fieldsToFill) {
        if (!title && data.fieldsToFill.title) setTitle(data.fieldsToFill.title);
        if (!description && data.fieldsToFill.description)
          setDescription(data.fieldsToFill.description);
        if (!cookTimeMin && data.fieldsToFill.cookTimeMin) {
          setCookTimeMin(String(data.fieldsToFill.cookTimeMin));
        }
        if (!servings && data.fieldsToFill.servings) {
          setServings(formatServings(data.fieldsToFill.servings));
        }
      }

      if (data.ingredientItemsToAdd && data.ingredientItemsToAdd.length > 0) {
        setIngredients((prev) => {
          const validPrev = replaceMode
            ? []
            : prev.filter((ing) => ing.type === 'section' || ing.rawText?.trim() !== '');
          const newItems = data.ingredientItemsToAdd.map((ing: any, i: number) => ({
            id: makeId('ing'),
            type: 'ingredient' as const,
            rawText: ing.rawText,
            amount: ing.amount,
            amountText: ing.amountText,
            unit: ing.unit,
            ingredientName: ing.ingredientName,
            parsed: true,
            order: validPrev.length + i,
          }));
          return [...validPrev, ...newItems].map((ing, idx) => ({ ...ing, order: idx + 1 }));
        });
      }

      if (data.stepsToAdd && data.stepsToAdd.length > 0) {
        setSteps((prev) => {
          const validPrev = replaceMode
            ? []
            : prev.filter((s) => s.text.trim() !== '' || (s.stepImages && s.stepImages.length > 0));
          const newSteps = data.stepsToAdd.map((s: any, i: number) => ({
            text: s.text,
            order: validPrev.length + i,
            stepImages: [],
          }));
          return [...validPrev, ...newSteps].map((s, idx) => ({
            ...s,
            order: idx + 1,
            id: s.id || makeId('step'),
          }));
        });
      }

      setShowAiSuccessDialog(true);
    },
    [title, description, cookTimeMin, servings],
  );

  const markDirty = () => setHasUnsavedChanges(true);
  const activeCookingTip = mockCookingTips[activeTipIndex % mockCookingTips.length] || '';
  const handleAiQuickPrompt = useCallback(
    (prompt: string) => {
      setDraftMessage(prompt);
      setWidgetOpen(true);
    },
    [setDraftMessage, setWidgetOpen],
  );

  useEffect(() => {
    if (createRecipePromptSamples.length <= AI_PROMPT_VISIBLE_COUNT) {
      setVisibleAiPrompts([...createRecipePromptSamples]);
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setVisibleAiPrompts((currentPrompts) =>
        pickRandomCreateRecipePrompts(AI_PROMPT_VISIBLE_COUNT, currentPrompts),
      );
    }, AI_PROMPT_ROTATE_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (mockCookingTips.length <= 1) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveTipIndex((currentIndex) => (currentIndex + 1) % mockCookingTips.length);
    }, COOKING_TIP_ROTATE_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!activeCookingTip) {
      setDisplayedTipText('');
      return undefined;
    }

    const shouldReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (shouldReduceMotion) {
      setDisplayedTipText(activeCookingTip);
      return undefined;
    }

    setDisplayedTipText('');
    let nextLength = 0;
    const intervalId = window.setInterval(() => {
      nextLength += 1;
      setDisplayedTipText(activeCookingTip.slice(0, nextLength));
      if (nextLength >= activeCookingTip.length) {
        window.clearInterval(intervalId);
      }
    }, COOKING_TIP_TYPING_MS);

    return () => window.clearInterval(intervalId);
  }, [activeCookingTip]);

  const resetForm = useCallback(() => {
    setIngredients(mapDefaultIngredientItems());
    setSteps(createDefaultSteps());
    setCoverImageUrl(null);
    setGalleryImages([]);
    setCoverSourceId(null);
    setTitle('');
    setDescription('');
    setCategories([]);
    setServings('');
    setCookTimeMin('');
    setSaveSuccess('');
    setPreviewImageUrl(null);
    setPreviewImageSourceId(null);
    setShowDeleteImagePrompt(false);
    setPendingDeleteImageId(null);
    setPendingDeleteCoverOnly(false);
    setHasUnsavedChanges(false);
    setIsCropOpen(false);
    setCropSource(null);
    setPendingCoverSourceId(null);
    setIsCoverCropFromPicker(false);
    setCropUploadTarget('cover');
    setCropShouldSetCover(true);
    setOpenIngredientMenuId(null);
    if (cropObjectUrlRef.current) {
      URL.revokeObjectURL(cropObjectUrlRef.current);
      cropObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (appliedAiDraftRef.current || isEditMode) return;
    const draft = (location.state as { aiRecipeDraft?: any } | null)?.aiRecipeDraft;
    if (!draft) return;

    appliedAiDraftRef.current = true;
    const draftTitle = typeof draft.title === 'string' ? draft.title.trim() : '';
    const draftDescription = typeof draft.description === 'string' ? draft.description.trim() : '';
    const draftServings = draft.servings ? formatServings(draft.servings) : '';
    const draftCookTimeValue = draft.cookTimeMin || draft.cookTimeMinutes;
    const draftCookTime = draftCookTimeValue ? String(draftCookTimeValue) : '';

    const ingredientItemsFromRecipeSchema = Array.isArray(draft.ingredientItems)
      ? draft.ingredientItems
          .map(
            (
              item: {
                type?: 'section' | 'ingredient';
                title?: string;
                rawText?: string;
                amountText?: string;
                ingredientName?: string;
              },
              index: number,
            ) => {
              if (item?.type === 'section') {
                const title = (item?.title || '').trim();
                if (!title) return null;
                return {
                  id: makeId('section'),
                  type: 'section' as const,
                  title,
                  order: index + 1,
                  isEditing: false,
                };
              }

              const rawText = (item?.rawText || '').trim();
              const amountText = (item?.amountText || '').trim();
              const ingredientName = (item?.ingredientName || '').trim();
              const mergedRawText =
                rawText || [amountText, ingredientName].filter(Boolean).join(' ').trim();
              if (!mergedRawText) return null;

              return buildIngredientViewModel({
                id: makeId('ing'),
                rawText: mergedRawText,
                order: index + 1,
                isEditing: false,
              });
            },
          )
          .filter((item: IngredientListItem | null): item is IngredientListItem => Boolean(item))
      : [];

    const ingredientItemsFromLegacySchema = Array.isArray(draft.ingredients)
      ? draft.ingredients
          .map((item: { name?: string; amount?: string }, index: number) => {
            const name = (item?.name || '').trim();
            const amount = (item?.amount || '').trim();
            const rawText = [amount, name].filter(Boolean).join(' ').trim();
            if (!rawText) return null;
            return buildIngredientViewModel({
              id: makeId('ing'),
              rawText,
              order: index + 1,
              isEditing: false,
            });
          })
          .filter((item: IngredientListItem | null): item is IngredientListItem => Boolean(item))
      : [];

    const ingredientItems =
      ingredientItemsFromRecipeSchema.length > 0
        ? ingredientItemsFromRecipeSchema
        : ingredientItemsFromLegacySchema;

    const draftSteps = Array.isArray(draft.steps)
      ? draft.steps
          .map((step: string | { text?: string }, index: number) => {
            const stepText =
              typeof step === 'string'
                ? step.trim()
                : typeof step?.text === 'string'
                  ? step.text.trim()
                  : '';

            return {
              id: makeId(`step-${index}`),
              text: stepText,
            };
          })
          .filter((step: SortableItem) => step.text)
      : [];

    setTitle(draftTitle);
    setDescription(draftDescription);
    setCategories(draft.categories || []);
    setServings(draftServings);
    setCookTimeMin(draftCookTime);
    setIngredients(ingredientItems.length > 0 ? ingredientItems : mapDefaultIngredientItems());
    setSteps(draftSteps.length > 0 ? draftSteps : createDefaultSteps());
    setHasUnsavedChanges(true);

    navigate(location.pathname, { replace: true, state: null });
  }, [isEditMode, location.pathname, location.state, navigate]);

  const requestExit = useCallback(
    (after?: () => void) => {
      if (!hasUnsavedChanges) {
        if (after) after();
        else navigate('/');
        return;
      }
      if (after) {
        setPendingNavigation({ retry: after });
      } else {
        setPendingNavigation(null);
      }
      setShowExitPrompt(true);
    },
    [hasUnsavedChanges, navigate],
  );

  const proceedExit = useCallback(() => {
    const retry = pendingNavigation?.retry;
    setShowExitPrompt(false);
    setPendingNavigation(null);
    allowNextNavigationRef.current = true;
    if (retry) {
      retry();
    } else {
      navigate('/');
    }
  }, [navigate, pendingNavigation]);

  const handlePromptCancel = () => {
    setShowExitPrompt(false);
    setPendingNavigation(null);
  };

  const handlePromptDelete = () => {
    resetForm();
    proceedExit();
  };

  const handlePromptSave = async () => {
    const ok = await handleSave(false, { redirect: false });
    if (ok) {
      proceedExit();
      return;
    }
    setShowExitPrompt(false);
    setPendingNavigation(null);
  };

  const handleIngredientDrag = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setIngredients((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return items;
      return reindexIngredientItems(arrayMove(items, oldIndex, newIndex));
    });
    setOpenIngredientMenuId(null);
    markDirty();
  };

  const handleStepDrag = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSteps((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
    markDirty();
  };

  const updateIngredient = (id: string, value: string) => {
    setIngredients((items) =>
      items.map((item) => {
        if (item.id !== id) return item;
        if (item.type === 'section') return { ...item, title: value };
        return { ...item, rawText: value };
      }),
    );
    markDirty();
  };

  const commitIngredient = (id: string) => {
    setIngredients((items) =>
      reindexIngredientItems(
        items.map((item, index) => {
          if (item.id !== id) return item;

          if (item.type === 'section') {
            return {
              ...item,
              title: item.title.trim(),
              order: index + 1,
              isEditing: false,
            };
          }

          return buildIngredientViewModel({
            id: item.id,
            rawText: item.rawText,
            order: index + 1,
            isEditing: false,
          });
        }),
      ),
    );
  };

  const startEditingIngredient = (id: string) => {
    setIngredients((items) =>
      items.map((item) => (item.id === id ? { ...item, isEditing: true } : item)),
    );
  };

  const addIngredientSection = () => {
    setIngredients((items) => [
      ...items,
      {
        id: makeId('section'),
        type: 'section',
        title: '',
        order: items.length + 1,
        isEditing: true,
      },
    ]);
    setOpenIngredientMenuId(null);
    markDirty();
  };

  const addIngredient = () => {
    setIngredients((items) => [
      ...items,
      buildIngredientViewModel({
        id: makeId('ing'),
        rawText: '',
        order: items.length + 1,
        isEditing: true,
      }),
    ]);
    setOpenIngredientMenuId(null);
    markDirty();
  };

  const toggleIngredientMenu = (id: string) => {
    setOpenIngredientMenuId((prev) => (prev === id ? null : id));
  };

  const closeIngredientMenu = () => {
    setOpenIngredientMenuId(null);
  };

  const deleteIngredientItem = (id: string) => {
    setIngredients((items) => reindexIngredientItems(items.filter((item) => item.id !== id)));
    setOpenIngredientMenuId(null);
    markDirty();
  };

  const updateStep = (id: string, value: string) => {
    setSteps((items) => items.map((item) => (item.id === id ? { ...item, text: value } : item)));
    markDirty();
  };

  const addStep = () => {
    setSteps((items) => [
      ...items,
      {
        id: makeId('step'),
        text: '',
        placeholder: t('recipe.create.stepPlaceholder'),
      },
    ]);
    markDirty();
  };

  const toNumberOrUndefined = (value: string) => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const extractRecipeId = (value: unknown) => {
    if (!value || typeof value !== 'object') return '';
    const source = value as { shortId?: unknown; _id?: unknown; id?: unknown };
    return (
      (typeof source.shortId === 'string' ? source.shortId.trim() : '') ||
      (typeof source._id === 'string' ? source._id.trim() : '') ||
      (typeof source.id === 'string' ? source.id.trim() : '')
    );
  };

  const extractRecipeObjectId = (value: unknown) => {
    if (!value || typeof value !== 'object') return '';
    const source = value as { _id?: unknown; id?: unknown };
    return (
      (typeof source._id === 'string' ? source._id.trim() : '') ||
      (typeof source.id === 'string' ? source.id.trim() : '')
    );
  };

  const buildPayload = (isPublishAction?: boolean) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      throw new Error(t('recipe.create.enterRecipeNameError'));
    }

    const cleanIngredientItems: IngredientPayloadItem[] = ingredients
      .map((item, index) => {
        if (item.type === 'section') {
          return {
            id: item.id,
            type: 'section' as const,
            title: item.title.trim(),
            order: index + 1,
          };
        }

        const parsedItem = buildIngredientViewModel({
          id: item.id,
          rawText: item.rawText,
          order: index + 1,
        });
        return {
          id: parsedItem.id,
          type: 'ingredient' as const,
          rawText: parsedItem.rawText,
          amount: parsedItem.amount,
          amountText: parsedItem.amountText,
          unit: parsedItem.unit,
          ingredientName: parsedItem.ingredientName,
          parsed: parsedItem.parsed,
          order: index + 1,
        };
      })
      .filter((item) => (item.type === 'section' ? item.title : item.rawText))
      .map((item, index) => ({ ...item, order: index + 1 }));

    const cleanSteps = steps
      .map((item, index) => ({
        order: index + 1,
        text: item.text.trim(),
        stepImages: item.stepImages?.length ? item.stepImages : undefined,
      }))
      .filter((step) => step.text);

    const payload: any = {
      title: cleanTitle,
      description: description.trim() || undefined,
      coverImageUrl: coverImageUrl || undefined,
      images: galleryImages.length ? galleryImages.map((item) => item.url) : undefined,
      servings: servings.trim() ? parseServingInput(servings) || undefined : undefined,
      cookTimeMin: cookTimeMin.trim() || undefined,
      categories,
      ingredientItems: cleanIngredientItems,
      steps: cleanSteps,
    };

    if (isPublishAction === true) {
      payload.isPublic = true;
    }

    return payload;
  };

  const handleSave = async (isPublishAction?: boolean, options: { redirect?: boolean } = {}) => {
    let totalImages = galleryImages.length;
    steps.forEach((step) => {
      let stepImagesCount = 0;
      if (step.stepImages && step.stepImages.length > 0) {
        stepImagesCount += step.stepImages.length;
      }
      totalImages += stepImagesCount;
    });

    if (totalImages > maxTotalImages) {
      showErrorToast({
        title: 'Vượt quá giới hạn ảnh',
        message: `Tổng số ảnh của công thức không được vượt quá ${maxTotalImages} ảnh.`,
      });
      return false;
    }

    const shouldRedirect = options.redirect !== false;
    setSaveSuccess('');
    try {
      setIsSaving(true);
      const payload = buildPayload(isPublishAction);
      if (recipeId) {
        const updateRecipeId = persistedRecipeId || recipeId;
        const updatedRecipe = await updateRecipe(updateRecipeId, payload, token || '');
        const updatedRecipeUrlId = extractRecipeId(updatedRecipe) || recipeId;
        success({
          title: t('recipe.create.updateSuccessTitle'),
          message: t('recipe.create.updateSuccessMessage'),
        });
        setHasUnsavedChanges(false);
        if (shouldRedirect) {
          allowNextNavigationRef.current = true;
          if (typeof window !== 'undefined' && window.history.length > 1) {
            navigate(-1);
          } else {
            navigate(getRecipeDetailPath(updatedRecipe) || `/recipe/${updatedRecipeUrlId}`);
          }
        }
      } else {
        const createdRecipe = await createRecipe(payload, token || '');
        const createdRecipeId = extractRecipeId(createdRecipe);
        success({
          title: t('recipe.create.createSuccessTitle'),
          message: t('recipe.create.createSuccessMessage'),
        });
        setHasUnsavedChanges(false);
        if (shouldRedirect) {
          allowNextNavigationRef.current = true;
          if (createdRecipeId) {
            navigate(getRecipeDetailPath(createdRecipe) || `/recipe/${createdRecipeId}`);
          } else {
            navigate('/library?tab=recipes');
          }
        }
      }
      return true;
    } catch (err: any) {
      showErrorToast({
        title: t('recipe.create.saveFailedTitle'),
        message: err?.message || t('recipe.create.saveFailedMessage'),
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecipe = async () => {
    const deleteRecipeId = persistedRecipeId || recipeId;
    if (!deleteRecipeId || !token) return;
    setIsDeleting(true);
    try {
      await updateRecipe(deleteRecipeId, { isDeleted: true } as any, token);
      success({ title: t('common.success'), message: t('recipe.create.deleteSuccess') });
      navigate('/');
    } catch (err: any) {
      showErrorToast({
        title: t('common.error'),
        message: err?.response?.data?.message || err?.message || t('recipe.create.deleteFailed'),
      });
    } finally {
      setIsDeleting(false);
      setIsDeleteConfirmOpen(false);
    }
  };

  useEffect(() => {
    handleSaveRef.current = handleSave;
  }, [handleSave]);

  const disableHeaderActions = isSaving || isUploading;
  const headerActions = useMemo(
    () =>
      isEditMode ? (
        <>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => requestExit(() => navigate(-1))}
            disabled={disableHeaderActions}
          >
            <X size={18} />
            {t('common.cancel')}
          </Button>
          <DeleteButton
            type="button"
            onClick={() => setIsDeleteConfirmOpen(true)}
            disabled={disableHeaderActions}
            aria-label={t('common.delete')}
          />
          {!isPublic && (
            <Button
              variant="primary"
              size="sm"
              type="button"
              onClick={() => setShowPublishConfirm(true)}
              disabled={disableHeaderActions}
            >
              {isSaving ? t('recipe.create.saving') : t('recipe.create.publish')}
            </Button>
          )}
          <Button
            variant={isPublic ? 'primary' : 'outline'}
            size="sm"
            type="button"
            onClick={() => {
              void handleSaveRef.current(false);
            }}
            disabled={disableHeaderActions}
          >
            <Save size={18} />
            {isSaving
              ? t('recipe.create.saving')
              : isPublic
                ? t('common.update', 'Cập nhật')
                : t('recipe.create.saveAndClose')}
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => requestExit(() => navigate(-1))}
            disabled={disableHeaderActions}
          >
            <X size={18} />
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="button"
            onClick={() => {
              void handleSaveRef.current(true);
            }}
            disabled={disableHeaderActions}
          >
            {isSaving ? t('recipe.create.saving') : t('recipe.create.publish')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => {
              void handleSaveRef.current(false);
            }}
            disabled={disableHeaderActions}
          >
            <Save size={18} />
            {isSaving ? t('recipe.create.saving') : t('recipe.create.saveAndClose')}
          </Button>
        </>
      ),
    [disableHeaderActions, isEditMode, isPublic, isSaving, navigate, requestExit, t],
  );

  useEffect(() => {
    setHeaderConfig({
      showDefaultActions: true,
      defaultActionsMode: 'assistant-only',
      hideSearch: true,
      showAvatar: true,
      actions: headerActions,
    });

    return () => {
      resetHeaderConfig();
    };
  }, [headerActions, resetHeaderConfig, setHeaderConfig]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const canBlock = useBlocker(
    useCallback(
      (tx) => {
        if (allowNextNavigationRef.current) {
          allowNextNavigationRef.current = false;
          tx.retry();
          return;
        }
        if (!hasUnsavedChanges) {
          tx.retry();
          return;
        }
        setPendingNavigation(tx);
        setShowExitPrompt(true);
      },
      [hasUnsavedChanges],
    ),
    hasUnsavedChanges,
  );

  useEffect(() => {
    if (!hasUnsavedChanges || canBlock) return;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;
      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search)
        return;

      event.preventDefault();
      if (showExitPrompt) return;
      setPendingNavigation({
        retry: () => {
          allowNextNavigationRef.current = true;
          navigate(`${url.pathname}${url.search}`);
        },
      });
      setShowExitPrompt(true);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [canBlock, hasUnsavedChanges, navigate, showExitPrompt]);

  useEffect(() => {
    const loadRecipe = async (id: string) => {
      setIsLoading(true);
      try {
        const recipe = await getRecipe(id, token || undefined);
        setPersistedRecipeId(extractRecipeObjectId(recipe) || id);
        setTitle(recipe?.title || '');
        setDescription(recipe?.description || '');
        const loadedCover = recipe?.coverImageUrl || null;
        const loadedImages: string[] = Array.isArray(recipe?.images)
          ? recipe.images.filter((img: unknown): img is string => typeof img === 'string')
          : [];
        const mergedImages =
          loadedCover && !loadedImages.includes(loadedCover)
            ? [loadedCover, ...loadedImages]
            : loadedImages;
        const mappedGallery: GalleryItem[] = mergedImages.map((url: string) => ({
          id: makeId('gallery'),
          url,
        }));
        const coverUrl = loadedCover || mappedGallery[0]?.url || null;
        setCoverImageUrl(coverUrl);
        setGalleryImages(mappedGallery);
        const coverItem = mappedGallery.find((item: GalleryItem) => item.url === coverUrl);
        setCoverSourceId(coverItem?.id || null);
        setServings(recipe?.servings ? formatServings(recipe.servings) : '');
        setCookTimeMin(recipe?.cookTimeMin ? String(recipe.cookTimeMin) : '');
        const mappedIngredientsFromItems = Array.isArray(recipe?.ingredientItems)
          ? [...recipe.ingredientItems]
              .sort((a: any, b: any) => Number(a?.order || 0) - Number(b?.order || 0))
              .map((item: any, index: number) => {
                const id = typeof item?.id === 'string' ? item.id : makeId('ing');
                if (item?.type === 'section') {
                  return {
                    id,
                    type: 'section' as const,
                    title: typeof item?.title === 'string' ? item.title : '',
                    order: index + 1,
                    isEditing: false,
                  };
                }

                const rawText =
                  typeof item?.rawText === 'string'
                    ? item.rawText
                    : [item?.amountText, item?.ingredientName].filter(Boolean).join(' ').trim();
                if (!rawText) return null;

                return buildIngredientViewModel({
                  id,
                  rawText,
                  order: index + 1,
                  isEditing: false,
                });
              })
              .filter(
                (item: IngredientListItem | null): item is IngredientListItem => item !== null,
              )
          : [];
        const mappedIngredients =
          mappedIngredientsFromItems.length > 0
            ? mappedIngredientsFromItems
            : Array.isArray(recipe?.ingredients)
              ? recipe.ingredients
                  .map((item: any) => formatLegacyIngredientText(item))
                  .filter(Boolean)
                  .map((text: string, index: number) =>
                    buildIngredientViewModel({
                      id: makeId('ing'),
                      rawText: text,
                      order: index + 1,
                      isEditing: false,
                    }),
                  )
              : [];
        const mappedSteps = Array.isArray(recipe?.steps)
          ? recipe.steps
              .map((item: any, index: number) => ({
                id: makeId(`step-${index}`),
                text: item?.text?.trim() || '',
                stepImages: Array.isArray(item?.stepImages) ? item.stepImages : [],
              }))
              .filter((step: any) => step.text || step.stepImages?.length > 0)
          : [];

        setIngredients(mappedIngredients);
        setCategories(
          Array.isArray(recipe?.categories)
            ? recipe.categories.map((c: any) => (typeof c === 'string' ? c : c?._id || ''))
            : [],
        );
        setOpenIngredientMenuId(null);
        if (mappedSteps.length) setSteps(mappedSteps);
        setIsPublic(recipe?.isPublic || false);
        setHasUnsavedChanges(false);
      } catch (err: any) {
        setPersistedRecipeId(null);
        showErrorToast({
          title: t('recipe.create.loadFailedTitle'),
          message: err?.message || t('recipe.create.tryAgainLater'),
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (recipeId) {
      loadRecipe(recipeId);
    } else {
      setPersistedRecipeId(null);
    }
  }, [recipeId, showErrorToast, token]);

  const openGalleryPicker = () => {
    if (isUploading || isCropOpen) return;
    galleryInputRef.current?.click();
  };

  const openCoverPicker = () => {
    if (isUploading || isCropOpen) return;
    coverInputRef.current?.click();
  };

  const openReplacePicker = (imageId: string) => {
    if (isUploading || isCropOpen) return;
    setReplaceTargetId(imageId);
    replaceInputRef.current?.click();
  };

  const closeCropper = useCallback(() => {
    setIsCropOpen(false);
    setCropSource(null);
    setPendingCoverSourceId(null);
    setIsCoverCropFromPicker(false);
    setCropUploadTarget('cover');
    setCropShouldSetCover(true);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    if (cropObjectUrlRef.current) {
      URL.revokeObjectURL(cropObjectUrlRef.current);
      cropObjectUrlRef.current = null;
    }
  }, []);

  const openCropper = (item: GalleryItem, sourceId?: string | null) => {
    if (isUploading) return;
    let src = item.url;
    if (item.file) {
      if (cropObjectUrlRef.current) {
        URL.revokeObjectURL(cropObjectUrlRef.current);
      }
      const objectUrl = URL.createObjectURL(item.file);
      cropObjectUrlRef.current = objectUrl;
      src = objectUrl;
    }
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setCropSource(src);
    setPendingCoverSourceId(sourceId ?? item.id);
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
      const file = new File([blob], `${cropUploadTarget}-${Date.now()}.jpg`, {
        type: blob.type || 'image/jpeg',
      });
      const uploadFolder =
        cropUploadTarget === 'gallery' ? 'cookink/recipes/gallery' : 'cookink/recipes/cover';
      const url = await uploadToCloudinary(file, token || '', uploadFolder, {
        forceLandscape: true,
      });
      if (isCoverCropFromPicker && pendingCoverSourceId) {
        setGalleryImages((items) => {
          const existed = items.some((item) => item.id === pendingCoverSourceId);
          if (existed) {
            return items.map((item) =>
              item.id === pendingCoverSourceId ? { ...item, url, file } : item,
            );
          }
          if (items.length >= maxGalleryImages) {
            return items;
          }
          return [...items, { id: pendingCoverSourceId, url, file }];
        });
      }
      if (cropShouldSetCover) {
        setCoverImageUrl(url);
        setCoverSourceId(pendingCoverSourceId);
      }
      markDirty();
      success({
        title: t('recipe.create.uploadSuccessTitle'),
        message:
          cropUploadTarget === 'cover'
            ? t('recipe.create.coverUpdatedMessage')
            : t('recipe.create.galleryAddedMessage'),
      });
      closeCropper();
    } catch (err: any) {
      showErrorToast({
        title: t('recipe.create.cropFailedTitle'),
        message: err?.message || t('recipe.create.tryAgain'),
      });
    } finally {
      setIsCropping(false);
    }
  };

  useEffect(() => {
    return () => {
      if (cropObjectUrlRef.current) {
        URL.revokeObjectURL(cropObjectUrlRef.current);
        cropObjectUrlRef.current = null;
      }
    };
  }, []);

  const handleGalleryPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const selectedCount = event.target.files?.length || 0;
    if (!file) return;
    if (galleryImages.length >= maxGalleryImages) {
      showErrorToast({
        title: t('recipe.create.maxGalleryImagesTitle'),
        message: t('recipe.create.maxGalleryImagesMessage', { count: maxGalleryImages }),
      });
      event.target.value = '';
      return;
    }
    if (selectedCount > 1) {
      showErrorToast({
        title: t('recipe.create.selectOneImageTitle'),
        message: t('recipe.create.selectOneImageMessage'),
      });
    }
    const sourceId = makeId('gallery');
    setIsCoverCropFromPicker(true);
    setCropUploadTarget('gallery');
    setCropShouldSetCover(!coverImageUrl);
    openCropper({ id: sourceId, url: '', file }, sourceId);
    event.target.value = '';
  };

  const handleCoverPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const canReplaceCurrentCover =
      galleryImages.length >= maxGalleryImages &&
      !!coverSourceId &&
      galleryImages.some((item) => item.id === coverSourceId);
    if (galleryImages.length >= maxGalleryImages && !canReplaceCurrentCover) {
      showErrorToast({
        title: t('recipe.create.cannotAddImageTitle'),
        message: t('recipe.create.maxGalleryImagesMessage', { count: maxGalleryImages }),
      });
      event.target.value = '';
      return;
    }
    const file = event.target.files?.[0];
    if (!file) return;
    const sourceId = canReplaceCurrentCover && coverSourceId ? coverSourceId : makeId('gallery');
    setIsCoverCropFromPicker(true);
    setCropUploadTarget('cover');
    setCropShouldSetCover(true);
    openCropper({ id: sourceId, url: '', file }, sourceId);
    event.target.value = '';
  };

  const handleReplacePick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !replaceTargetId) return;
    if (replaceTargetId === coverSourceId) {
      setIsCoverCropFromPicker(true);
      setCropUploadTarget('cover');
      setCropShouldSetCover(true);
      openCropper({ id: replaceTargetId, url: '', file }, replaceTargetId);
      setReplaceTargetId(null);
      event.target.value = '';
      return;
    }
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(file, token || '', 'cookink/recipes/gallery', {
        forceLandscape: true,
      });
      setGalleryImages((prev) =>
        prev.map((item) => {
          if (item.id !== replaceTargetId) return item;
          if (coverSourceId === item.id && coverImageUrl === item.url) {
            setCoverImageUrl(url);
          }
          return { ...item, url, file };
        }),
      );
      markDirty();
      success({
        title: t('recipe.create.uploadSuccessTitle'),
        message: t('recipe.create.galleryReplacedMessage'),
      });
    } catch (err: any) {
      showErrorToast({
        title: t('recipe.create.uploadFailedTitle'),
        message: err?.message || t('recipe.create.tryAgain'),
      });
    } finally {
      setIsUploading(false);
      setReplaceTargetId(null);
      event.target.value = '';
    }
  };

  const handleSelectCover = (item: GalleryItem) => {
    setCoverImageUrl(item.url);
    setCoverSourceId(item.id);
    markDirty();
  };

  const handleRemoveGalleryImage = (imageId: string) => {
    const removedItem = galleryImages.find((item) => item.id === imageId);
    if (!removedItem) return;

    const nextImages = galleryImages.filter((item) => item.id !== imageId);
    setGalleryImages(nextImages);

    const removedWasCover = coverSourceId === imageId || coverImageUrl === removedItem.url;
    if (removedWasCover) {
      const nextCover = nextImages[0] ?? null;
      setCoverSourceId(nextCover?.id ?? null);
      setCoverImageUrl(nextCover?.url ?? null);
    }

    if (previewImageSourceId === imageId || previewImageUrl === removedItem.url) {
      const removedIndex = galleryImages.findIndex((item) => item.id === imageId);
      const fallback =
        nextImages[Math.min(Math.max(removedIndex, 0), Math.max(nextImages.length - 1, 0))] ?? null;
      setPreviewImageSourceId(fallback?.id ?? null);
      setPreviewImageUrl(fallback?.url ?? null);
    }

    if (replaceTargetId === imageId) {
      setReplaceTargetId(null);
    }
    markDirty();
  };

  const requestRemoveGalleryImage = (imageId: string) => {
    setPendingDeleteImageId(imageId);
    setPendingDeleteCoverOnly(false);
    setShowDeleteImagePrompt(true);
  };

  const requestRemoveCoverImage = () => {
    if (coverSourceId) {
      requestRemoveGalleryImage(coverSourceId);
      return;
    }
    if (!coverImageUrl) return;
    setPendingDeleteImageId(null);
    setPendingDeleteCoverOnly(true);
    setShowDeleteImagePrompt(true);
  };

  const cancelRemoveImage = () => {
    setShowDeleteImagePrompt(false);
    setPendingDeleteImageId(null);
    setPendingDeleteCoverOnly(false);
  };

  const openImagePreview = (url: string, sourceId?: string | null, group?: ImagePreviewItem[]) => {
    if (isCropOpen) return;
    setPreviewImageUrl(url);
    setPreviewImageSourceId(sourceId ?? null);
    if (group) setPreviewImagesGroup(group);
  };

  const closeImagePreview = () => {
    setPreviewImageUrl(null);
    setPreviewImageSourceId(null);
    setPreviewImagesGroup([]);
  };

  const confirmRemoveImage = () => {
    if (pendingDeleteCoverOnly) {
      const currentCoverUrl = coverImageUrl;
      const currentCoverId = coverSourceId;
      setCoverImageUrl(null);
      setCoverSourceId(null);
      if (
        (currentCoverId && previewImageSourceId === currentCoverId) ||
        (currentCoverUrl && previewImageUrl === currentCoverUrl)
      ) {
        closeImagePreview();
      }
      markDirty();
      cancelRemoveImage();
      return;
    }

    if (pendingDeleteImageId) {
      handleRemoveGalleryImage(pendingDeleteImageId);
    }
    cancelRemoveImage();
  };

  const handleCoverEdit = () => {
    if (!coverImageUrl) return;
    const coverItem = galleryImages.find((item) => item.id === coverSourceId);
    if (coverItem) {
      setIsCoverCropFromPicker(true);
      setCropUploadTarget('cover');
      setCropShouldSetCover(true);
      openCropper(coverItem, coverItem.id);
      return;
    }
    setIsCoverCropFromPicker(false);
    setCropUploadTarget('cover');
    setCropShouldSetCover(true);
    openCropper({ id: makeId('cover'), url: coverImageUrl }, coverSourceId);
  };

  const removeStep = useCallback(
    (id: string) => {
      setSteps((prev) => prev.filter((item) => item.id !== id));
      markDirty();
    },
    [markDirty],
  );

  const handleBulkDeleteIngredients = () => {
    setIngredients((prev) => prev.filter((ing) => !selectedIngredientIds.includes(ing.id)));
    setSelectedIngredientIds([]);
    setShowIngredientBulkDelete(false);
    markDirty();
  };

  const handleBulkDeleteSteps = () => {
    setSteps((prev) => prev.filter((s) => !selectedStepIds.includes(s.id)));
    setSelectedStepIds([]);
    setShowStepBulkDelete(false);
    markDirty();
  };

  const handleGalleryImageUpload = async (file: File) => {
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(file, token || '', 'cookink/recipes/gallery', {
        forceLandscape: true,
      });
      const sourceId = makeId('gallery');
      setGalleryImages((items) => {
        if (items.length >= maxGalleryImages) return items;
        return [...items, { id: sourceId, url, file }];
      });
      if (!coverImageUrl) {
        setCoverImageUrl(url);
        setCoverSourceId(sourceId);
      }
      markDirty();
      success({
        title: t('recipe.create.uploadSuccessTitle'),
        message: t('recipe.create.galleryAddedMessage'),
      });
    } catch (err: any) {
      showErrorToast({
        title: t('recipe.create.uploadFailedTitle'),
        message: err?.message || t('recipe.create.tryAgain'),
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleGalleryImageReplace = async (itemId: string, file: File) => {
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(file, token || '', 'cookink/recipes/gallery', {
        forceLandscape: true,
      });
      setGalleryImages((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item;
          if (coverSourceId === item.id && coverImageUrl === item.url) {
            setCoverImageUrl(url);
          }
          return { ...item, url, file };
        }),
      );
      markDirty();
    } catch (err: any) {
      showErrorToast({
        title: t('recipe.create.uploadFailedTitle'),
        message: err?.message || t('recipe.create.tryAgain'),
      });
    } finally {
      setIsUploading(false);
    }
  };
  const handleStepImagePick = async (stepId: string, file: File, imageIndex?: number) => {
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(file, token || '', 'cookink/recipes/steps', {
        forceLandscape: true,
      });
      setSteps((items) =>
        items.map((item) => {
          if (item.id === stepId) {
            const newUrls = [...(item.stepImages || [])];
            if (typeof imageIndex === 'number' && imageIndex >= 0 && imageIndex < newUrls.length) {
              newUrls[imageIndex] = url;
            } else {
              newUrls.push(url);
            }
            return { ...item, stepImages: newUrls };
          }
          return item;
        }),
      );
      markDirty();
      success({
        title: t('recipe.create.uploadSuccessTitle'),
        message: t('recipe.create.stepImageAddedMessage'),
      });
    } catch (err: any) {
      showErrorToast({
        title: t('recipe.create.uploadFailedTitle'),
        message: err?.message || t('recipe.create.tryAgain'),
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleStepImageDelete = (stepId: string, imageIndex: number) => {
    setSteps((items) =>
      items.map((item) => {
        if (item.id === stepId) {
          const newUrls = [...(item.stepImages || [])];
          newUrls.splice(imageIndex, 1);
          return { ...item, stepImages: newUrls };
        }
        return item;
      }),
    );
    markDirty();
  };

  const dishPreviewImages: ImagePreviewItem[] = [
    ...(coverImageUrl && !galleryImages.some((item) => item.url === coverImageUrl)
      ? [
          {
            id: coverSourceId ?? 'cover-preview',
            url: coverImageUrl,
            alt: t('recipe.create.coverImageAlt'),
          },
        ]
      : []),
    ...galleryImages.map((item) => ({
      id: item.id,
      url: item.url,
      alt:
        coverSourceId === item.id
          ? t('recipe.create.coverImageAlt')
          : t('recipe.create.galleryImageAlt'),
    })),
  ];

  return (
    <div className="flex w-full flex-col gap-4">
      <BackButton fallbackTo="/?tab=recipes" />
      <div className="rounded-xl border border-line bg-surface p-2 shadow-app sm:p-3 lg:p-3">
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 lg:grid-cols-[620px_minmax(0,1fr)] lg:items-start lg:gap-2">
            <section className="grid gap-3">
              <div
                className="group relative mx-auto grid w-full max-w-[600px] place-items-center overflow-hidden rounded-[18px] border border-line bg-surface"
                style={{ aspectRatio: '4 / 3' }}
              >
                {coverImageUrl ? (
                  <img
                    src={cloudinaryUrl(coverImageUrl, cloudinaryPresets.step)}
                    alt={t('recipe.create.coverImageAlt')}
                    className="h-full w-full cursor-zoom-in object-cover"
                    onClick={() =>
                      openImagePreview(coverImageUrl, coverSourceId, dishPreviewImages)
                    }
                    onError={handleDishImageError}
                  />
                ) : (
                  <div className="grid place-items-center gap-10 p-5 py-10 text-center">
                    <Camera
                      size={44}
                      className="text-ink drop-shadow-[0_6px_14px_rgba(0,0,0,0.2)]"
                    />
                    <div className="text-muted">{t('recipe.create.coverHintLine1')}</div>
                    <div className="text-muted">{t('recipe.create.coverHintLine2')}</div>
                  </div>
                )}
                {!coverImageUrl ? (
                  <button
                    type="button"
                    onClick={openCoverPicker}
                    className="absolute inset-0 grid place-items-center bg-black/35 text-white opacity-0 transition group-hover:opacity-100"
                  >
                    <div className="flex flex-col items-center gap-2 text-[13px] font-semibold">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/20">
                        <ImagePlus size={24} />
                      </span>
                      {t('recipe.create.addCoverImage')}
                    </div>
                  </button>
                ) : (
                  <div className="absolute inset-0 pointer-events-none flex items-start justify-end gap-2 bg-black/20 p-3 opacity-0 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={handleCoverEdit}
                      className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-app transition hover:bg-white dark:bg-slate-900/85 dark:text-slate-100 dark:ring-1 dark:ring-white/20 dark:hover:bg-slate-800"
                      aria-label={t('recipe.create.cropCoverImage')}
                    >
                      <Crop size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={openCoverPicker}
                      className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-app transition hover:bg-white dark:bg-slate-900/85 dark:text-slate-100 dark:ring-1 dark:ring-white/20 dark:hover:bg-slate-800"
                      aria-label={t('recipe.create.replaceCoverImage')}
                    >
                      <Camera size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={requestRemoveCoverImage}
                      className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-red-500 shadow-app transition hover:bg-white dark:bg-slate-900/85 dark:text-red-300 dark:ring-1 dark:ring-white/20 dark:hover:bg-slate-800"
                      aria-label={t('recipe.create.deleteCoverImage')}
                    >
                      <Trash size={18} />
                    </button>
                  </div>
                )}
              </div>
            </section>

            <section className="w-full rounded-[18px] p-3">
              <div className="flex flex-wrap items-center gap-3">
                {isUploading && (
                  <span className="text-[14px] text-muted">{t('common.uploading')}</span>
                )}
              </div>
              <div className="mt-3 grid gap-3 lg:grid-cols-[176px_minmax(0,1fr)]">
                <div className="grid grid-cols-2 gap-3 rounded-[14px] sm:grid-cols-3 lg:grid-cols-1">
                  {galleryImages.map((item) => {
                    const isCover = coverSourceId === item.id;
                    return (
                      <ImageUploaderBox
                        key={item.id}
                        imageUrl={item.url}
                        emptyText={t('recipe.create.addGalleryImageButton')}
                        isUploading={isUploading}
                        aspectRatio={4 / 3}
                        className={`group relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[14px] border bg-surface transition ${
                          isCover
                            ? '!border-[#C77DFF] ring-[3px] ring-[#C77DFF]/60 ring-offset-2 ring-offset-surface shadow-[0_4px_16px_rgba(199,125,255,0.4)]'
                            : 'border-line hover:border-primary/50'
                        }`}
                        onReplace={(file) => handleGalleryImageReplace(item.id, file)}
                        onDelete={() => requestRemoveGalleryImage(item.id)}
                        onPreview={() => openImagePreview(item.url, item.id, dishPreviewImages)}
                      ></ImageUploaderBox>
                    );
                  })}
                  {galleryImages.length < 3 && (
                    <>
                      {isPremium || galleryImages.length === 0 ? (
                        <ImageUploaderBox
                          emptyText={t('recipe.create.addGalleryImageButton')}
                          isUploading={isUploading}
                          aspectRatio={4 / 3}
                          className="group grid aspect-[4/3] w-full shrink-0 place-items-center rounded-[14px] border border-dashed border-line bg-surface text-muted transition hover:border-primary/60 hover:text-ink"
                          onUpload={handleGalleryImageUpload}
                        />
                      ) : (
                        <Link
                          to="/premium"
                          className="group relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-[14px] bg-[#faf5ff] text-[#6d59e8] transition-all hover:shadow-[0_8px_20px_rgba(139,124,255,0.25)] dark:bg-[#1e153b] dark:text-[#c4b5fd]"
                        >
                          <div className="absolute inset-0 rounded-[14px] border-[1.5px] border-dashed border-[#a855f7]/50 transition-opacity duration-300 group-hover:opacity-0 dark:border-[#7c3aed]/50" />
                          <div className="absolute inset-0 rounded-[14px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] p-[1.5px] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                            <div className="h-full w-full rounded-[12.5px] bg-[#f3e8ff] transition-colors dark:bg-[#2a1b4d]" />
                          </div>
                          <div className="relative z-10 flex flex-col items-center justify-center gap-2">
                            <Crown
                              size={24}
                              className="text-[#8B7CFF] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-12 dark:text-[#C77DFF]"
                            />
                            <span className="px-2 text-center text-[13px] font-bold leading-tight">
                              <span className="bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] bg-clip-text text-transparent">
                                CooKink Premium
                              </span>
                              <br />
                              <span className="text-[11px] font-medium opacity-80 text-[#6d59e8] dark:text-[#c4b5fd]">
                                Thêm tối đa 3 ảnh
                              </span>
                            </span>
                          </div>
                        </Link>
                      )}
                    </>
                  )}
                </div>

                <aside className="w-full min-w-0 space-y-4 lg:self-start">
                  <section className="relative overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-[#eef2ff] via-[#f8fbff] to-[#e0f2fe] p-4 shadow-[0_16px_36px_rgba(79,70,229,0.14)] backdrop-blur dark:border-indigo-300/20 dark:from-indigo-950/45 dark:via-slate-900/90 dark:to-blue-950/45">
                    <Sparkles
                      size={20}
                      className="pointer-events-none absolute right-5 top-4 text-indigo-300/80 dark:text-indigo-300/30"
                      aria-hidden="true"
                    />
                    <Sparkles
                      size={14}
                      className="pointer-events-none absolute bottom-6 right-16 text-blue-300/80 dark:text-blue-300/30"
                      aria-hidden="true"
                    />
                    <div className="relative flex min-w-0 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-indigo-600 shadow-sm ring-1 ring-indigo-200/80 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-300/20">
                          <Sparkles size={20} />
                        </span>
                        <h3 className="min-w-0 text-[15px] font-bold leading-5 text-ink">
                          {t('recipe.create.aiSuggestCardTitle')}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWidgetOpen(true)}
                        className="inline-flex max-w-[58%] shrink-0 items-center gap-2 rounded-xl border border-blue-300/80 bg-white/75 px-3 py-2 text-[12px] font-semibold text-blue-600 shadow-sm transition hover:bg-white hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300/50 dark:border-blue-400/30 dark:bg-white/5 dark:text-blue-300 dark:hover:bg-blue-500/10"
                      >
                        <span className="truncate">{t('recipe.create.askMoreAi')}</span>
                        <ArrowRight size={14} className="shrink-0" />
                      </button>
                    </div>
                    <ul className="relative mt-4 space-y-2">
                      {visibleAiPrompts.map((prompt) => (
                        <li key={prompt}>
                          <button
                            type="button"
                            onClick={() => handleAiQuickPrompt(prompt)}
                            className="flex w-full min-w-0 items-center justify-between gap-3 rounded-2xl border border-blue-100/80 bg-white/80 px-4 py-3 text-left text-[13px] font-semibold leading-5 text-ink shadow-sm transition hover:border-blue-200 hover:bg-white dark:border-blue-400/20 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-blue-500/10"
                          >
                            <span className="min-w-0 break-words">{prompt}</span>
                            <ArrowRight size={14} className="shrink-0" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="relative overflow-hidden rounded-3xl border border-[#c7d2fe]/70 bg-gradient-to-br from-[#f5f3ff] via-[#fff5fb] to-[#e0f2fe] p-4 shadow-[0_14px_32px_rgba(139,124,255,0.14)] backdrop-blur dark:border-[#8b7cff]/25 dark:from-[#241a4a]/55 dark:via-slate-900/90 dark:to-[#0f3154]/45">
                    <div className="relative flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-[#8B7CFF] shadow-sm ring-1 ring-[#c7d2fe]/80 dark:bg-white/10 dark:text-[#C77DFF] dark:ring-[#8B7CFF]/25">
                        <Lightbulb size={20} />
                      </span>
                      <h3 className="min-w-0 text-[15px] font-bold leading-5 text-ink">
                        {t('recipe.create.tipCardTitle')}
                      </h3>
                    </div>
                    <ul className="relative mt-4 space-y-2">
                      {activeCookingTip && (
                        <li
                          key={activeTipIndex}
                          className="flex min-h-[68px] min-w-0 items-start gap-3 rounded-2xl border border-[#ddd6fe]/80 bg-white/85 px-4 py-3 text-[13px] leading-5 text-ink shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C77DFF] shadow-[0_0_0_3px_rgba(199,125,255,0.16)]"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 break-words">
                            {displayedTipText}
                            {displayedTipText.length < activeCookingTip.length && (
                              <span
                                className="ml-0.5 animate-pulse text-[#8B7CFF]"
                                aria-hidden="true"
                              >
                                |
                              </span>
                            )}
                          </span>
                        </li>
                      )}
                    </ul>
                  </section>
                </aside>
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverPick}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleGalleryPick}
              />
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleReplacePick}
              />
            </section>
          </div>

          <section className="flex flex-col px-4 sm:px-6 pt-2 pb-6">
            <div className="relative mb-6">
              <input
                className="peer w-full bg-surface text-center text-[22px] sm:text-[24px] font-bold tracking-tight text-ink outline-none placeholder:text-muted/50 transition-all border border-line rounded-[14px] px-3 py-2.5 focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
                placeholder={t('recipe.create.titlePlaceholder')}
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  markDirty();
                }}
              />
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
              <div className="flex shrink-0 items-center gap-3 sm:mt-1 sm:w-[200px]">
                <UserAvatar
                  src={user?.avatar || user?.avatarUrl}
                  name={authorName}
                  isPremium={user?.premium?.isActive}
                  size="md"
                />
                <div className="flex flex-col justify-center overflow-hidden">
                  <span className="text-[15px] font-bold leading-tight text-ink truncate">
                    {authorName}
                  </span>
                  <span className="text-[13px] text-muted truncate">{authorUsername}</span>
                </div>
              </div>

              <div className="relative flex-1 w-full">
                <HashtagEditableTextArea
                  value={description}
                  onChange={(value) => {
                    setDescription(value);
                    markDirty();
                  }}
                  placeholder={t('recipe.create.descriptionPlaceholder')}
                  className="peer min-h-[100px] bg-surface placeholder:text-muted/60 focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
                  minHeight={100}
                />
                <div className="pointer-events-none absolute bottom-1 left-0 right-0 h-[1px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <label className="text-[14px] font-bold text-ink">
                {t('recipe.create.categories', 'Danh mục (Tối đa 5)')}
              </label>
              <div className="flex flex-wrap gap-2">
                {availableCategories.slice(0, visibleCategoryCount).map((cat) => {
                  const isSelected = categories.includes(cat._id);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setCategories(categories.filter((id) => id !== cat._id));
                          markDirty();
                        } else if (categories.length < 5) {
                          setCategories([...categories, cat._id]);
                          markDirty();
                        } else {
                          showErrorToast({
                            title: t(
                              'recipe.create.maxCategories',
                              'Chỉ được chọn tối đa 5 danh mục',
                            ),
                          });
                        }
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 border ${
                        isSelected
                          ? 'bg-gradient-to-r from-[var(--primary)] to-[var(--primary-2)] text-white border-transparent shadow-[0_4px_12px_rgba(47,111,246,0.25)]'
                          : 'bg-[var(--surface)] text-ink border-line hover:border-[var(--primary)] hover:text-[var(--primary)] shadow-sm'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
              {availableCategories.length > 10 && (
                <div className="mt-2 flex items-center justify-center gap-4">
                  {visibleCategoryCount < availableCategories.length && (
                    <button
                      type="button"
                      onClick={() => {
                        if (visibleCategoryCount < lastExpandedCategoryCount) {
                          setVisibleCategoryCount(lastExpandedCategoryCount);
                        } else {
                          const nextCount = visibleCategoryCount + 10;
                          setVisibleCategoryCount(nextCount);
                          setLastExpandedCategoryCount(nextCount);
                        }
                      }}
                      className="text-[13px] font-semibold text-[#8670ff] hover:underline"
                    >
                      {t('recipe.create.seeMore', 'Xem thêm')}
                    </button>
                  )}
                  {visibleCategoryCount > 10 && (
                    <button
                      type="button"
                      onClick={() => setVisibleCategoryCount(10)}
                      className="text-[13px] font-semibold text-muted hover:underline"
                    >
                      {t('recipe.create.showLess', 'Ẩn bớt')}
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          <div className="grid gap-6 border-t border-line pt-5 lg:grid-cols-[320px_1fr]">
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[24px] font-bold tracking-[-0.02em]">
                  {t('recipe.create.ingredients')}
                </h2>
                {ingredients.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowIngredientBulkDelete(true)}
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-[#8670ff] hover:underline"
                  >
                    {t('recipe.create.selectionDelete')}
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="text-[14px] font-semibold text-muted">
                  {t('recipe.create.servings')}
                </div>
                <div className="relative w-[160px]">
                  <input
                    className="peer w-full rounded-[12px] border border-line bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
                    placeholder={t('recipe.create.servingsPlaceholder')}
                    type="text"
                    value={servings}
                    onChange={(event) => {
                      setServings(event.target.value);
                      markDirty();
                    }}
                  />
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
                </div>
              </div>

              <DndContext collisionDetection={closestCenter} onDragEnd={handleIngredientDrag}>
                <SortableContext
                  items={ingredients.map((item) => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="mt-3 grid gap-3">
                    {ingredients.map((item) => (
                      <SortableIngredientRow
                        key={item.id}
                        item={item}
                        onChange={updateIngredient}
                        onCommit={commitIngredient}
                        onStartEdit={startEditingIngredient}
                        isMenuOpen={openIngredientMenuId === item.id}
                        onToggleMenu={toggleIngredientMenu}
                        onCloseMenu={closeIngredientMenu}
                        onDelete={deleteIngredientItem}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <div className="mt-3 flex gap-3">
                <Button
                  variant="outline"
                  type="button"
                  className="flex-1"
                  onClick={addIngredientSection}
                >
                  <Plus size={16} />
                  {t('recipe.create.addSection')}
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  className="flex-[2]"
                  onClick={addIngredient}
                >
                  <Plus size={16} />
                  {t('recipe.create.addIngredient')}
                </Button>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[24px] font-bold tracking-[-0.02em]">
                    {t('recipe.create.steps')}
                  </h2>
                  {steps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowStepBulkDelete(true)}
                      className="flex items-center gap-1.5 text-[13px] font-semibold text-[#8670ff] hover:underline"
                    >
                      {t('recipe.create.selectionDelete')}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-[14px] font-semibold text-muted whitespace-nowrap">
                    {t('recipe.create.cookTimeMinutes')}
                  </div>
                  <div className="relative w-[160px]">
                    <input
                      className="peer w-full rounded-[12px] border border-line bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink outline-none placeholder:text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] focus:border-transparent focus:rounded-none focus:bg-transparent focus:shadow-none"
                      placeholder={t('recipe.create.cookTimePlaceholder')}
                      type="text"
                      value={cookTimeMin}
                      onChange={(event) => {
                        setCookTimeMin(event.target.value);
                        markDirty();
                      }}
                    />
                    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-[#8B7CFF] via-[#C77DFF] to-[#FF7AC8] opacity-0 transition-opacity peer-focus:opacity-100" />
                  </div>
                </div>
              </div>

              <DndContext collisionDetection={closestCenter} onDragEnd={handleStepDrag}>
                <SortableContext
                  items={steps.map((item) => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="mt-3 grid gap-3">
                    {steps.map((item, index) => (
                      <SortableStepRow
                        key={item.id}
                        item={item}
                        index={index}
                        onChange={updateStep}
                        onDelete={removeStep}
                        onPickImage={handleStepImagePick}
                        onDeleteImage={handleStepImageDelete}
                        isUploading={isUploading}
                        isPremium={user?.premium?.isActive}
                        onPreviewImage={(url, id) => {
                          const stepGroup = (item.stepImages || []).map((stepUrl, idx) => ({
                            id: `${item.id}-${idx}`,
                            url: stepUrl,
                            alt: t('recipe.create.stepImageAlt', 'Step Image'),
                          }));
                          openImagePreview(url, id, stepGroup);
                        }}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <Button variant="outline" type="button" className="mt-3 w-full" onClick={addStep}>
                <Plus size={16} />
                {t('recipe.create.addStep')}
              </Button>
            </section>
          </div>

          {(saveSuccess || isLoading) && (
            <div className="grid gap-2">
              {isLoading && (
                <div className="rounded-[12px] border border-blue-200 bg-blue-50 px-3 py-2 text-[14px] text-blue-700">
                  {t('recipe.create.loadingRecipe')}
                </div>
              )}
              {saveSuccess && (
                <div className="rounded-[12px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[14px] text-emerald-700">
                  {saveSuccess}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <CreateRecipeModals
        showExitPrompt={showExitPrompt}
        hasPersistedDraft={Boolean(recipeId)}
        hasUnsavedChanges={hasUnsavedChanges}
        isSaving={isSaving}
        handlePromptCancel={handlePromptCancel}
        handlePromptDelete={handlePromptDelete}
        handlePromptSave={handlePromptSave}
        showDeleteImagePrompt={showDeleteImagePrompt}
        pendingDeleteCoverOnly={pendingDeleteCoverOnly}
        confirmRemoveImage={confirmRemoveImage}
        cancelRemoveImage={cancelRemoveImage}
        showAiSuccessDialog={showAiSuccessDialog}
        setShowAiSuccessDialog={setShowAiSuccessDialog}
        showIngredientBulkDelete={showIngredientBulkDelete}
        ingredients={ingredients}
        selectedIngredientIds={selectedIngredientIds}
        setSelectedIngredientIds={setSelectedIngredientIds}
        handleBulkDeleteIngredients={handleBulkDeleteIngredients}
        setShowIngredientBulkDelete={setShowIngredientBulkDelete}
        showStepBulkDelete={showStepBulkDelete}
        steps={steps}
        selectedStepIds={selectedStepIds}
        setSelectedStepIds={setSelectedStepIds}
        handleBulkDeleteSteps={handleBulkDeleteSteps}
        setShowStepBulkDelete={setShowStepBulkDelete}
        isCropOpen={isCropOpen}
        cropSource={cropSource}
        crop={crop}
        zoom={zoom}
        isCropping={isCropping}
        setCrop={setCrop}
        setZoom={setZoom}
        handleCropComplete={handleCropComplete}
        closeCropper={closeCropper}
        handleCropConfirm={handleCropConfirm}
        previewImageUrl={previewImageUrl}
        previewImagesGroup={previewImagesGroup}
        dishPreviewImages={dishPreviewImages}
        previewImageSourceId={previewImageSourceId}
        setPreviewImageUrl={setPreviewImageUrl}
        setPreviewImageSourceId={setPreviewImageSourceId}
        coverSourceId={coverSourceId}
        galleryImages={galleryImages}
        handleSelectCover={handleSelectCover}
        closeImagePreview={closeImagePreview}
        showPublishConfirm={showPublishConfirm}
        setShowPublishConfirm={setShowPublishConfirm}
        handleSaveRef={handleSaveRef}
        isDeleteConfirmOpen={isDeleteConfirmOpen}
        isDeleting={isDeleting}
        handleDeleteRecipe={handleDeleteRecipe}
        setIsDeleteConfirmOpen={setIsDeleteConfirmOpen}
        showAiCookTimeConfirm={showAiCookTimeConfirm}
        pendingAiCookTime={pendingAiCookTime}
        setCookTimeMin={setCookTimeMin}
        setPendingAiCookTime={setPendingAiCookTime}
        setShowAiCookTimeConfirm={setShowAiCookTimeConfirm}
        showAiServingsConfirm={showAiServingsConfirm}
        pendingAiServings={pendingAiServings}
        setServings={setServings}
        setPendingAiServings={setPendingAiServings}
        setShowAiServingsConfirm={setShowAiServingsConfirm}
        showAiCompletionPreview={showAiCompletionPreview}
        setShowAiCompletionPreview={setShowAiCompletionPreview}
        aiCompletionPayload={aiCompletionPayload}
        handleAiCompletionApply={handleAiCompletionApply}
        showAiReplaceConfirm={showAiReplaceConfirm}
        setShowAiReplaceConfirm={setShowAiReplaceConfirm}
        pendingAiReplaceData={pendingAiReplaceData}
        markDirty={markDirty}
      />
    </div>
  );
}
