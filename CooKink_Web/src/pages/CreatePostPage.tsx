import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { mockRecipesList } from '../MOCK_DATA/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

export default function CreatePostPage() {
  // MOCK DATA: Khi nối backend, thay mockRecipesList bằng GET /api/recipes?owner=me
  const [caption, setCaption] = useState('');
  const [recipeQuery, setRecipeQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([mockRecipesList[0]?.id].filter(Boolean));
  const panelClass =
    'rounded-[20px] border border-line bg-surface p-5 shadow-app';
  const primaryBtn =
    'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-2.5 font-semibold text-white shadow-app transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]';
  const outlineBtn =
    'inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]';

  const selectedRecipes = useMemo(
    () => mockRecipesList.filter((item) => selectedIds.includes(item.id)),
    [selectedIds]
  );

  const filteredRecipes = useMemo(() => {
    const q = recipeQuery.trim().toLowerCase();
    if (!q) return mockRecipesList;
    return mockRecipesList.filter((item) => item.title.toLowerCase().includes(q));
  }, [recipeQuery]);

  const toggleRecipe = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2>Tạo bài đăng</h2>
          <div className="text-muted">Kể câu chuyện và đính kèm công thức của bạn.</div>
          <div className="mt-2 inline-flex gap-2 rounded-full bg-soft p-1">
            <Link
              to="/create"
              className="rounded-full border border-line bg-surface px-4 py-1.5 text-[14px] font-semibold text-ink transition hover:bg-soft"
            >
              Công thức
            </Link>
            <span className="rounded-full bg-primary px-4 py-1.5 text-[14px] font-semibold text-white">
              Bài đăng
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={primaryBtn}>Đăng bài</button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)]">
        <div className="grid gap-5">
          <div className={panelClass}>
            <div className="flex items-start justify-between gap-3">
              <h3>Caption</h3>
              <span className="text-muted">Chia sẻ cảm hứng nấu ăn của bạn</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full border border-line bg-soft" />
              <div>
                <div className="font-bold">Trần Thế Thái</div>
                <div className="text-muted">Chia sẻ cùng cộng đồng CooKink</div>
              </div>
            </div>
            <textarea
              className="mt-3 min-h-[120px] w-full rounded-[14px] border border-line bg-surface px-3 py-2.5 text-[16px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
              placeholder="Hôm nay mình nấu..."
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
            />
          </div>

          <div className={panelClass}>
            <div className="flex items-start justify-between gap-3">
              <h3>Đính kèm công thức</h3>
              <span className="text-muted">Chọn món đã tạo để chia sẻ cùng bài đăng</span>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-[14px] border border-line bg-surface px-3 py-2.5">
              <span className="text-muted">🔎</span>
              <input
                placeholder="Tìm trong công thức của bạn..."
                value={recipeQuery}
                onChange={(event) => setRecipeQuery(event.target.value)}
                className="w-full bg-transparent text-[16px] text-ink outline-none"
              />
            </div>
            <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
              {filteredRecipes.map((item) => {
                const isActive = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`overflow-hidden rounded-[18px] border border-line bg-surface text-left transition hover:-translate-y-0.5 hover:shadow-app ${
                      isActive ? 'border-primary shadow-app' : ''
                    }`}
                    onClick={() => toggleRecipe(item.id)}
                  >
                    <img
                      src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                      alt={item.title}
                      className="h-[140px] w-full object-cover"
                    />
                    <div className="p-3 text-[16px] font-semibold text-ink">{item.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid gap-5">
          <div className={`${panelClass} lg:sticky lg:top-24`}>
            <div className="flex items-center justify-between">
              <h3>Đã chọn</h3>
              <span className="text-muted">{selectedRecipes.length} món</span>
            </div>
            <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
              {selectedRecipes.length === 0 ? (
                <div className="text-muted">Chưa chọn công thức nào</div>
              ) : (
                selectedRecipes.map((item) => (
                  <div
                    key={item.id}
                    className="relative overflow-hidden rounded-[16px] border border-line bg-soft text-left transition hover:-translate-y-0.5"
                  >
                    <img
                      src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                      alt={item.title}
                      className="h-[120px] w-full object-cover"
                    />
                    <div className="p-3 text-[16px] font-semibold text-ink">
                      {item.title}
                    </div>
                    <button
                      type="button"
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-[14px] font-bold text-white transition hover:bg-black/80"
                      aria-label="Bỏ chọn"
                      onClick={() => toggleRecipe(item.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={panelClass}>
            <h3 className="mb-2">Lưu ý khi đăng bài</h3>
            <ul className="list-disc pl-4 text-[15px] leading-[1.7] text-muted">
              <li>Công thức đính kèm sẽ được lên sóng (public).</li>
              <li>Đảm bảo caption rõ ràng, dễ hiểu.</li>
              <li>Bạn có thể chỉnh sửa bài đăng sau khi đăng.</li>
            </ul>
            <button className={`${primaryBtn} mt-4 w-full`}>Đăng bài</button>
          </div>
        </div>
      </div>
    </div>
  );
}
