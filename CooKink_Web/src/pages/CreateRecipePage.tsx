import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DndContext, closestCenter } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { mockCreateRecipe } from '../MOCK_DATA/recipes';
import { uploadToCloudinary } from '../services/uploads';
import { useAuth } from '../contexts/AuthContext';
import { createRecipe, getRecipe, updateRecipe } from '../services/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

type SortableItem = { id: string; text: string };

const SortableIngredientRow: React.FC<{
  item: SortableItem;
  onChange: (id: string, value: string) => void;
}> = ({ item, onChange }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`grid grid-cols-[32px_1fr_24px] items-center gap-2 rounded-[14px] border border-line bg-soft p-2 transition ${
        isDragging ? 'bg-surface shadow-app' : ''
      }`}
    >
      <button
        className="cursor-grab text-[18px] text-muted transition hover:text-ink active:scale-[0.96]"
        type="button"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <input
        className="w-full rounded-[14px] border border-line bg-surface px-3 py-2 text-[16px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
        value={item.text}
        onChange={(event) => onChange(item.id, event.target.value)}
      />
      <span className="text-center text-[20px] text-muted">⋯</span>
    </div>
  );
};

const SortableStepRow: React.FC<{
  item: SortableItem;
  index: number;
  onChange: (id: string, value: string) => void;
}> = ({ item, index, onChange }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`grid grid-cols-[36px_28px_1fr_20px] items-start gap-2 rounded-[14px] border border-line bg-soft p-2 transition ${
        isDragging ? 'bg-surface shadow-app' : ''
      }`}
    >
      <div className="grid h-[34px] w-[34px] place-items-center rounded-full border border-step-badge-border bg-step-badge-bg text-[14px] font-bold text-step-badge-text shadow-[0_6px_14px_rgba(17,17,17,0.22)]">
        {index + 1}
      </div>
      <button
        className="cursor-grab text-[18px] text-muted transition hover:text-ink active:scale-[0.96]"
        type="button"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <textarea
        className="min-h-[90px] w-full rounded-[14px] border border-line bg-surface px-3 py-2 text-[16px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
        value={item.text}
        onChange={(event) => onChange(item.id, event.target.value)}
      />
      <span className="text-center text-[20px] text-muted">⋯</span>
    </div>
  );
};

export default function CreateRecipePage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // MOCK DATA: Khi nối backend, thay mockCreateRecipe bằng data GET /api/recipes/:id
  const [ingredients, setIngredients] = useState<SortableItem[]>(mockCreateRecipe.ingredients);
  const [steps, setSteps] = useState<SortableItem[]>(mockCreateRecipe.steps);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('');
  const [cookTimeMin, setCookTimeMin] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recipeId, setRecipeId] = useState<string | null>(searchParams.get('id'));
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const panelClass =
    'rounded-[20px] border border-line bg-surface p-4 shadow-app';
  const primaryBtn =
    'inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-2.5 font-semibold text-white shadow-app transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]';
  const outlineBtn =
    'inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]';

  const handleIngredientDrag = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setIngredients((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const handleStepDrag = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSteps((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const updateIngredient = (id: string, value: string) => {
    setIngredients((items) =>
      items.map((item) => (item.id === id ? { ...item, text: value } : item)),
    );
  };

  const updateStep = (id: string, value: string) => {
    setSteps((items) => items.map((item) => (item.id === id ? { ...item, text: value } : item)));
  };

  const makeId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

  const formatIngredient = (item: any) => {
    const parts = [item?.quantity, item?.unit, item?.name].filter(Boolean);
    let text = parts.join(' ');
    if (item?.note) text = text ? `${text} (${item.note})` : item.note;
    return text.trim();
  };

  const toNumberOrUndefined = (value: string) => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const buildPayload = (isPublic: boolean) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      throw new Error('Vui lòng nhập tên món.');
    }

    const cleanIngredients = ingredients
      .map((item) => item.text.trim())
      .filter(Boolean)
      .map((text) => ({ name: text }));

    const cleanSteps = steps
      .map((item, index) => ({ order: index + 1, text: item.text.trim() }))
      .filter((step) => step.text);

    return {
      title: cleanTitle,
      description: description.trim() || undefined,
      coverImageUrl: coverImageUrl || undefined,
      images: galleryImages.length ? galleryImages : undefined,
      servings: toNumberOrUndefined(servings),
      cookTimeMin: toNumberOrUndefined(cookTimeMin),
      ingredients: cleanIngredients,
      steps: cleanSteps,
      isPublic,
    };
  };

  const handleSave = async (isPublic: boolean) => {
    setSaveError('');
    setSaveSuccess('');
    if (!token) {
      setSaveError('Bạn cần đăng nhập để lưu công thức.');
      return;
    }
    try {
      setIsSaving(true);
      const payload = buildPayload(isPublic);
      if (recipeId) {
        await updateRecipe(recipeId, payload, token);
        setSaveSuccess('Đã cập nhật công thức.');
      } else {
        const response = await createRecipe(payload, token);
        const id = response?._id;
        if (id) {
          setRecipeId(id);
          navigate(`/create?id=${id}`, { replace: true });
        }
        setSaveSuccess('Đã tạo công thức.');
      }
    } catch (err: any) {
      setSaveError(err?.message || 'Lưu công thức thất bại.');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const id = searchParams.get('id');
    if (id && id !== recipeId) setRecipeId(id);
  }, [searchParams, recipeId]);

  useEffect(() => {
    const loadRecipe = async (id: string) => {
      setIsLoading(true);
      setSaveError('');
      try {
        const recipe = await getRecipe(id, token || undefined);
        setTitle(recipe?.title || '');
        setDescription(recipe?.description || '');
        setCoverImageUrl(recipe?.coverImageUrl || null);
        setGalleryImages(Array.isArray(recipe?.images) ? recipe.images : []);
        setServings(recipe?.servings ? String(recipe.servings) : '');
        setCookTimeMin(recipe?.cookTimeMin ? String(recipe.cookTimeMin) : '');
        const mappedIngredients = Array.isArray(recipe?.ingredients)
          ? recipe.ingredients
              .map((item: any) => formatIngredient(item))
              .filter(Boolean)
              .map((text: string) => ({ id: makeId('ing'), text }))
          : [];
        const mappedSteps = Array.isArray(recipe?.steps)
          ? recipe.steps
              .map((item: any) => item?.text?.trim())
              .filter(Boolean)
              .map((text: string, index: number) => ({ id: makeId(`step-${index}`), text }))
          : [];

        if (mappedIngredients.length) setIngredients(mappedIngredients);
        if (mappedSteps.length) setSteps(mappedSteps);
      } catch (err: any) {
        setSaveError(err?.message || 'Không thể tải công thức.');
      } finally {
        setIsLoading(false);
      }
    };

    if (recipeId) {
      loadRecipe(recipeId);
    }
  }, [recipeId, token]);

  const guardAuth = () => {
    if (token) return true;
    setUploadError('Bạn cần đăng nhập để tải ảnh.');
    return false;
  };

  const handleCoverPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !guardAuth()) return;
    setUploadError('');
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(file, token!, 'cookink/recipes/cover');
      setCoverImageUrl(url);
    } catch (err: any) {
      setUploadError(err?.message || 'Tải ảnh thất bại.');
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const handleGalleryPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0 || !guardAuth()) return;
    setUploadError('');
    try {
      setIsUploading(true);
      const uploads = await Promise.all(
        files.map((file) => uploadToCloudinary(file, token!, 'cookink/recipes/gallery'))
      );
      setGalleryImages((prev) => [...prev, ...uploads]);
    } catch (err: any) {
      setUploadError(err?.message || 'Tải ảnh thất bại.');
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-muted">Tạo công thức mới</div>
          <div className="mt-2 inline-flex gap-2 rounded-full bg-soft p-1">
            <span className="rounded-full bg-primary px-4 py-1.5 text-[14px] font-semibold text-white">
              Công thức
            </span>
            <Link
              to="/create-post"
              className="rounded-full border border-line bg-surface px-4 py-1.5 text-[14px] font-semibold text-ink transition hover:bg-soft"
            >
              Bài đăng
            </Link>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={outlineBtn} type="button">
            Xóa
          </button>
          <button
            className={outlineBtn}
            type="button"
            onClick={() => handleSave(false)}
            disabled={isSaving || isUploading}
          >
            {isSaving ? 'Đang lưu...' : 'Lưu &amp; Đóng'}
          </button>
          <button
            className={primaryBtn}
            type="button"
            onClick={() => handleSave(true)}
            disabled={isSaving || isUploading}
          >
            {isSaving ? 'Đang lưu...' : 'Lên sóng'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="grid gap-3 rounded-[22px] border border-dashed border-line bg-soft p-4">
          <div
            className="mx-auto grid w-full max-w-[300px] place-items-center overflow-hidden rounded-[18px] border border-line bg-surface"
            style={{ aspectRatio: '3 / 4' }}
          >
            {coverImageUrl ? (
              <img
                src={cloudinaryUrl(coverImageUrl, cloudinaryPresets.cover)}
                alt="Ảnh đại diện"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid place-items-center gap-2 py-10 text-center">
                <div className="text-[32px]">📷</div>
                <div className="text-muted">Bạn đã đăng hình món mình nấu ở đây chưa?</div>
                <div className="text-muted">
                  Chia sẻ với mọi người thành phẩm nấu nướng của bạn!
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={outlineBtn}
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={isUploading}
            >
              {coverImageUrl ? 'Đổi ảnh đại diện' : 'Tải ảnh đại diện'}
            </button>
            <button
              className={outlineBtn}
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={isUploading}
            >
              + Thêm ảnh món ăn
            </button>
            {isUploading && <span className="text-[14px] text-muted">Đang tải ảnh...</span>}
          </div>
          {uploadError && (
            <div className="rounded-[12px] border border-red-200 bg-red-50 px-3 py-2 text-[14px] text-red-600">
              {uploadError}
            </div>
          )}
          {galleryImages.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {galleryImages.map((url) => (
                <div
                  key={url}
                  className="h-[90px] overflow-hidden rounded-[14px] border border-line bg-surface"
                >
                  <img
                    src={cloudinaryUrl(url, cloudinaryPresets.gallery)}
                    alt="Gallery"
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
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
            multiple
            className="hidden"
            onChange={handleGalleryPick}
          />
        </div>
        <div className={panelClass}>
          <input
            className="w-full rounded-[14px] border border-line bg-surface px-3 py-2.5 text-[16px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
            placeholder="Tên món: Món canh bí ngon nhất nhà mình"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <div className="mt-3 flex items-center gap-3">
            <div className="h-9 w-9 rounded-full border border-line bg-soft" />
            <div>
              <div className="font-bold">Trần Thế Thái</div>
              <div className="text-muted">@cook_115353451</div>
            </div>
          </div>
          <textarea
            className="mt-3 min-h-[100px] w-full rounded-[14px] border border-line bg-surface px-3 py-2.5 text-[16px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
            placeholder="Hãy chia sẻ với mọi người về món này của bạn nhé..."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className={panelClass}>
          <div className="flex items-start justify-between gap-3">
            <h2>Nguyên liệu</h2>
            <div>
              <div className="text-muted">Khẩu phần</div>
              <input
                className="mt-1 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-[15px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
                placeholder="2"
                type="number"
                min="1"
                value={servings}
                onChange={(event) => setServings(event.target.value)}
              />
            </div>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleIngredientDrag}>
            <SortableContext
              items={ingredients.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="mt-3 grid gap-3">
                {ingredients.map((item) => (
                  <SortableIngredientRow key={item.id} item={item} onChange={updateIngredient} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={outlineBtn}>+ Phần</button>
            <button className={outlineBtn}>+ Nguyên liệu</button>
          </div>
        </div>

        <div className={panelClass}>
          <div className="flex items-start justify-between gap-3">
            <h2>Các bước</h2>
            <div>
              <div className="text-muted">Thời gian nấu (phút)</div>
              <input
                className="mt-1 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-[15px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
                placeholder="30"
                type="number"
                min="1"
                value={cookTimeMin}
                onChange={(event) => setCookTimeMin(event.target.value)}
              />
            </div>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleStepDrag}>
            <SortableContext
              items={steps.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="mt-3 grid gap-3">
                {steps.map((item, index) => (
                  <SortableStepRow key={item.id} item={item} index={index} onChange={updateStep} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <button className={`${outlineBtn} mt-3`}>+ Thêm bước</button>
        </div>
      </div>
      {(saveError || saveSuccess || isLoading) && (
        <div className="grid gap-2">
          {isLoading && (
            <div className="rounded-[12px] border border-blue-200 bg-blue-50 px-3 py-2 text-[14px] text-blue-700">
              Đang tải công thức...
            </div>
          )}
          {saveError && (
            <div className="rounded-[12px] border border-red-200 bg-red-50 px-3 py-2 text-[14px] text-red-600">
              {saveError}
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
  );
}
