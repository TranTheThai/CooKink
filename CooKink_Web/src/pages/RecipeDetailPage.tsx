import React from 'react';
import { Globe, Lock, Copy, Share2, Bookmark, Star } from 'lucide-react';
import { mockRecipeDetail } from '../MOCK_DATA/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

export default function RecipeDetailPage() {
  // MOCK DATA: Khi nối backend, thay mockRecipeDetail bằng fetch GET /api/recipes/:id
  const recipe = mockRecipeDetail;
  const roundedRating = Math.round(recipe.rating.avg);
  const panelClass =
    'rounded-[20px] border border-line bg-surface p-5 shadow-app';
  const primaryBtn =
    'inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-2.5 font-semibold text-white shadow-app transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]';
  const outlineBtn =
    'inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]';
  const visibilityClass = recipe.isPublic
    ? 'border-[rgba(47,111,246,0.35)] bg-[rgba(47,111,246,0.12)] text-primary'
    : 'border-line bg-soft text-muted';

  const handleCopy = async () => {
    const ingredientLines = recipe.ingredients
      .map((item) => {
        const name = item.name ? ` ${item.name}` : '';
        return `${item.amount}${name}`.trim();
      })
      .join('\n');

    const stepsLines = recipe.steps
      .map((step, index) => `${index + 1}. ${step.text}`)
      .join('\n');

    const text = `${recipe.title}\n\n${recipe.description}\n\n${recipe.cookTime}\n\nNguyên liệu\n${recipe.servings}\n${ingredientLines}\n\nHướng dẫn cách làm\n${stepsLines}`;

    try {
      await navigator.clipboard.writeText(text);
      alert('Đã copy công thức thành văn bản.');
    } catch (error) {
      alert('Không thể copy. Vui lòng thử lại.');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="min-h-[320px] overflow-hidden rounded-[22px] bg-surface shadow-app">
          <img
            src={cloudinaryUrl(recipe.heroImage, cloudinaryPresets.hero)}
            alt="Recipe"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col gap-3 rounded-[22px] border border-line bg-surface p-5 shadow-app">
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-[28px] font-bold">{recipe.title}</div>
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[14px] font-semibold ${visibilityClass}`}
            >
              {recipe.isPublic ? (
                <>
                  <Globe size={16} /> Public
                </>
              ) : (
                <>
                  <Lock size={16} /> Private
                </>
              )}
            </span>
          </div>
          <div className="text-muted">{recipe.description}</div>
          <div className="flex flex-wrap gap-2">
            {recipe.reactions.map((item) => (
              <span
                key={item.label}
                className="rounded-full border border-line bg-soft px-3 py-1 text-[15px] font-semibold"
              >
                {item.label} {item.count}
              </span>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-[16px] border border-line bg-soft px-3 py-2">
            <div>
              <div className="text-[22px] font-bold">{recipe.rating.avg.toFixed(1)}</div>
              <div className="text-muted">{recipe.rating.count} đánh giá</div>
            </div>
            <div className="flex gap-1">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  size={18}
                  className={
                    index < roundedRating
                      ? 'text-primary fill-[var(--primary)]'
                      : 'text-muted'
                  }
                />
              ))}
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-[16px] border border-line bg-soft p-3">
            <div className="h-9 w-9 rounded-full border border-line bg-soft" />
            <div>
              <div className="font-bold">{recipe.author.name}</div>
              <div className="text-muted">
                {recipe.author.handle} · {recipe.author.location}
              </div>
              <div className="mt-1">{recipe.author.note}</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={primaryBtn}>
              <Bookmark size={16} /> Lưu công thức
            </button>
            <button className={outlineBtn} onClick={handleCopy}>
              <Copy size={16} /> Copy văn bản
            </button>
            <button className={outlineBtn}>
              <Share2 size={16} /> Chia sẻ
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className={panelClass}>
          <div className="flex items-center justify-between">
            <h2>Nguyên liệu</h2>
            <span className="text-muted">{recipe.servings}</span>
          </div>
          <ul className="mt-3 grid gap-3">
            {recipe.ingredients.map((item) => (
              <li key={`${item.amount}-${item.name}`} className="border-b border-dashed border-line pb-2 font-semibold">
                <strong>{item.amount}</strong> {item.name}
              </li>
            ))}
          </ul>
        </div>

        <div className={panelClass}>
          <div className="flex items-center justify-between">
            <h2>Hướng dẫn cách làm</h2>
            <span className="text-muted">{recipe.cookTime}</span>
          </div>
          <div className="mt-3">
            {recipe.steps.map((step, index) => (
              <div
                key={step.id}
                className="mb-3 grid grid-cols-[44px_1fr] items-start gap-3 rounded-[16px] border border-line bg-soft p-3"
              >
                <div className="grid h-[34px] w-[34px] place-items-center rounded-full bg-ink text-[14px] font-bold text-white">
                  {index + 1}
                </div>
                <div>{step.text}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {recipe.gallery.map((img) => (
              <div key={img} className="h-[110px] overflow-hidden rounded-[14px] bg-[#d9dcea]">
                <img src={cloudinaryUrl(img, cloudinaryPresets.gallery)} alt="step" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`${panelClass} mt-2`}>
        <div className="flex items-center justify-between">
          <h2>Đánh giá món ăn</h2>
          <span className="text-muted">Chia sẻ cảm nhận của bạn</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="text-muted">Chọn số sao:</span>
          <div className="flex gap-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} size={18} className="text-muted" />
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            className="w-full rounded-[14px] border border-line bg-surface px-3 py-2.5 text-[16px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
            placeholder="Viết đánh giá của bạn..."
          />
          <button className={primaryBtn}>Gửi đánh giá</button>
        </div>
      </div>
    </div>
  );
}
