import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Flame } from 'lucide-react';
import { mockSearchRecipes } from '../MOCK_DATA/search';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const queryParam = params.get('q') ?? '';
  const [term, setTerm] = useState(queryParam);
  const [tab, setTab] = useState<'latest' | 'popular'>('latest');
  const tabBase =
    'inline-flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold transition';
  const tabActive = 'bg-surface text-ink shadow-app';
  const tabIdle = 'text-muted hover:text-ink';

  const normalize = (value: string) =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const filtered = useMemo(() => {
    const q = normalize(queryParam.trim());
    const base = mockSearchRecipes.filter((item) => {
      if (!q) return true;
      const haystack = [
        item.title,
        item.description,
        item.author,
        item.ingredients.join(' '),
        item.keywords.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return normalize(haystack).includes(q);
    });

    const sorted =
      tab === 'latest'
        ? [...base].sort(
            (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
          )
        : [...base].sort((a, b) => b.rating - a.rating);

    return sorted;
  }, [queryParam, tab]);

  const displayCount = queryParam.toLowerCase().includes('lòng heo')
    ? 176
    : filtered.length;

  const handleSearch = () => {
    const next = term.trim();
    setParams(next ? { q: next } : {});
  };

  const highlight = filtered.slice(0, 4);

  return (
    <div className="pt-2">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-[260px] flex-1 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 shadow-app sm:min-w-[320px]">
          <Search size={18} className="text-muted" />
          <input
            placeholder="Tìm món, nguyên liệu, đầu bếp..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSearch();
            }}
            className="w-full bg-transparent text-[16px] text-ink outline-none"
          />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-soft p-1">
          <button
            className={`${tabBase} ${tab === 'latest' ? tabActive : tabIdle}`}
            onClick={() => setTab('latest')}
          >
            Mới nhất
          </button>
          <button
            className={`${tabBase} ${tab === 'popular' ? tabActive : tabIdle}`}
            onClick={() => setTab('popular')}
          >
            <Flame size={16} /> Phổ biến
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <div className="mb-4">
            <h2 className="text-[28px] font-bold">
              {queryParam || 'Gợi ý món ngon'}{' '}
              <span className="text-[18px] font-semibold text-muted">
                ({displayCount})
              </span>
            </h2>
            {filtered.some((item) => item.verified) && (
              <div className="mt-2 inline-flex items-center gap-2 text-[16px] text-muted">
                <Flame size={16} /> Món “{queryParam || 'món ngon'}” đã được kiểm chứng
              </div>
            )}
          </div>

          {highlight.length > 0 && (
            <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
              {highlight.map((item, index) => (
                <div
                  className="relative h-[140px] overflow-hidden rounded-[16px] shadow-app"
                  key={item.id}
                >
                  <img
                    src={cloudinaryUrl(item.img, cloudinaryPresets.tile)}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-2.5 top-2.5 rounded-[8px] bg-[rgba(255,255,255,0.92)] px-2 py-1 text-[14px] font-bold text-ink">
                    {index + 1}
                  </div>
                  <div className="absolute bottom-2.5 left-3 text-[16px] font-bold text-white drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]">
                    {item.title}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-3.5">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-4 rounded-[18px] border border-line bg-surface p-3 shadow-app"
              >
                <div
                  className="w-[110px] shrink-0 overflow-hidden rounded-[14px] bg-soft sm:w-[120px]"
                  style={{ aspectRatio: '3 / 4' }}
                >
                  <img
                    src={cloudinaryUrl(item.img, cloudinaryPresets.portrait)}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <div className="text-[18px] font-bold">{item.title}</div>
                  <div className="mt-1 text-[16px] text-muted">{item.description}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.ingredients.slice(0, 6).map((ing) => (
                      <span
                        key={ing}
                        className="rounded-full bg-soft px-2 py-1 text-[13px] text-ink"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 text-[14px] text-muted">
                    <span>⏱ {item.cookTime}</span>
                    <span className="mx-2">•</span>
                    <span>{item.servings}</span>
                  </div>
                  <div className="mt-1 font-semibold">{item.author}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="h-fit rounded-[18px] border border-line bg-surface p-4 shadow-app lg:sticky lg:top-24">
          <div className="mb-3 flex items-center justify-between">
            <h3>Sàng lọc</h3>
            <button className="text-[14px] font-semibold text-muted transition hover:text-ink">
              Bỏ sàng lọc
            </button>
          </div>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <div className="text-[14px] text-muted">Hiển thị các món với:</div>
              <div className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-2">
                <Search size={16} className="text-muted" />
                <input
                  placeholder="Gõ vào tên các nguyên liệu..."
                  className="w-full bg-transparent text-[14px] text-ink outline-none"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <div className="text-[14px] text-muted">Hiển thị các món không có:</div>
              <div className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-2">
                <Search size={16} className="text-muted" />
                <input
                  placeholder="Gõ vào tên các nguyên liệu..."
                  className="w-full bg-transparent text-[14px] text-ink outline-none"
                />
              </div>
            </div>
            <div className="grid gap-3 rounded-[14px] border border-[rgba(255,206,90,0.25)] bg-[rgba(255,206,90,0.18)] p-3">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <span className="grid h-[22px] w-[22px] place-items-center rounded-[6px] bg-[#ffce5a] text-[12px] font-bold text-[#5a3d00]">
                  P
                </span>
                Bộ lọc Premium
              </div>
              <label className="flex items-center justify-between gap-3 text-[14px] text-ink">
                Hiển thị món có hình trong từng bước
                <span className="relative inline-flex h-5 w-9 items-center">
                  <input type="checkbox" className="peer sr-only" />
                  <span className="block h-5 w-9 rounded-full bg-[#d9d9e6] transition peer-checked:bg-primary" />
                  <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" />
                </span>
              </label>
              <label className="flex items-center justify-between gap-3 text-[14px] text-ink">
                Món có Cooksnap
                <span className="relative inline-flex h-5 w-9 items-center">
                  <input type="checkbox" className="peer sr-only" />
                  <span className="block h-5 w-9 rounded-full bg-[#d9d9e6] transition peer-checked:bg-primary" />
                  <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" />
                </span>
              </label>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
