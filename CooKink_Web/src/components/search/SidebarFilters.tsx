import React, { useEffect, useState } from 'react';
import { SearchFilters, SearchSort } from '../../services/searchService';
import { useTranslation } from 'react-i18next';
import { getActiveCategories, type CategoryItem } from '../../services/categoryApi';
import { ArrowUpDown, Clock3, SlidersHorizontal, Tags } from 'lucide-react';

type SidebarFiltersProps = {
  filters: SearchFilters;
  sort: SearchSort;
  onChangeFilters: (filters: SearchFilters) => void;
  onChangeSort: (sort: SearchSort) => void;
  layout?: 'sidebar' | 'popover';
  showPromo?: boolean;
};

export default function SidebarFilters({
  filters,
  sort,
  onChangeFilters,
  onChangeSort,
  layout = 'sidebar',
  showPromo = true,
}: SidebarFiltersProps) {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  useEffect(() => {
    getActiveCategories().then(setCategories).catch(console.error);
  }, []);

  const hasActiveFilters = Object.keys(filters).length > 0 || sort !== 'newest';

  const containerClassName =
    layout === 'popover'
      ? 'w-full h-fit flex flex-col gap-4'
      : 'sticky top-24 w-full h-fit flex flex-col gap-6';

  const handleSortChange = (newSort: SearchSort) => {
    onChangeSort(newSort);
  };

  const handleTimeChange = (time: SearchFilters['time']) => {
    onChangeFilters({ ...filters, time: filters.time === time ? undefined : time });
  };

  const handleCategoryChange = (catId: string) => {
    onChangeFilters({ ...filters, category: filters.category === catId ? undefined : catId });
  };

  const clearAll = () => {
    onChangeFilters({});
    onChangeSort('newest');
  };

  if (layout === 'popover') {
    const sortOptions: Array<{ value: SearchSort; label: string }> = [
      { value: 'newest', label: t('search.latest') },
      { value: 'popular', label: t('search.popular') },
    ];
    const timeOptions: Array<{ value: NonNullable<SearchFilters['time']>; label: string }> = [
      { value: '<=15m', label: t('search.under15m') },
      { value: '<=30m', label: t('search.under30m') },
      { value: '>30m', label: t('search.over30m') },
    ];

    const optionClassName = (selected: boolean) =>
      `inline-flex h-10 items-center justify-center rounded-full border px-4 text-[14px] font-bold transition ${
        selected
          ? 'border-[#8d7cff] bg-[#f3f0ff] text-[#6d5cff] shadow-sm dark:border-[#8d7cff] dark:bg-[rgba(109,92,255,0.18)] dark:text-[#b8adff]'
          : 'border-[#e3e1ef] bg-white text-slate-600 hover:border-[#b8adff] hover:bg-[#faf9ff] hover:text-[#6d5cff] dark:border-[#38425f] dark:bg-[#111827] dark:text-slate-300 dark:hover:border-[#8d7cff] dark:hover:bg-[#1a2032] dark:hover:text-[#b8adff]'
      }`;
    const filterGridClassName =
      categories.length > 0
        ? 'grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.05fr)_minmax(0,1.35fr)]'
        : 'grid gap-4 md:grid-cols-2';

    return (
      <div className="w-full rounded-[24px] border border-[#deddf1] bg-white/95 p-5 shadow-[0_18px_44px_rgba(96,92,174,0.14)] backdrop-blur dark:border-[#38425f] dark:bg-[#111827]/95 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f1efff] text-[#6d5cff] dark:bg-[rgba(109,92,255,0.18)] dark:text-[#b8adff]">
              <SlidersHorizontal size={19} />
            </span>
            <div>
              <h3 className="text-[17px] font-extrabold leading-tight text-ink">
                {t('search.title')}
              </h3>
              <p className="mt-1 text-[13px] font-medium text-muted">
                {t('search.filterSubtitle', 'Tinh chỉnh kết quả món ngon theo nhu cầu.')}
              </p>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-9 items-center justify-center rounded-full border border-[#deddf1] bg-white px-4 text-[13px] font-extrabold text-[#6d5cff] transition hover:border-[#b8adff] hover:bg-[#f8f7ff] dark:border-[#38425f] dark:bg-[#111827] dark:hover:bg-[#1a2032]"
            >
              {t('search.clearAll')}
            </button>
          )}
        </div>

        <div className={filterGridClassName}>
          <section className="min-h-[260px] rounded-[18px] border border-[#eceaf6] bg-[#fbfbff] p-4 dark:border-[#303a55] dark:bg-[#151b2b]">
            <div className="mb-4 flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.08em] text-muted">
              <ArrowUpDown size={15} />
              {t('search.sortBy')}
            </div>
            <div className="flex flex-wrap gap-2">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSortChange(option.value)}
                  className={optionClassName(sort === option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="min-h-[260px] rounded-[18px] border border-[#eceaf6] bg-[#fbfbff] p-4 dark:border-[#303a55] dark:bg-[#151b2b]">
            <div className="mb-4 flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.08em] text-muted">
              <Clock3 size={15} />
              {t('search.cookingTime')}
            </div>
            <div className="flex flex-wrap gap-2">
              {timeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleTimeChange(option.value)}
                  className={optionClassName(filters.time === option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          {categories.length > 0 && (
            <section className="min-h-[260px] rounded-[18px] border border-[#eceaf6] bg-[#fbfbff] p-4 dark:border-[#303a55] dark:bg-[#151b2b]">
              <div className="mb-4 flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.08em] text-muted">
                <Tags size={15} />
                {t('search.categories', 'Danh mục')}
              </div>
              <div className="custom-scrollbar flex max-h-[260px] flex-wrap gap-2 overflow-y-auto pr-1">
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => handleCategoryChange(cat._id)}
                    className={optionClassName(filters.category === cat._id)}
                  >
                    <span className="max-w-[150px] truncate">{cat.name}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  return (
    <aside className={containerClassName}>
      <div className="bg-surface rounded-[18px] border border-line p-5 shadow-app">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[18px] font-bold text-ink">{t('search.title')}</h3>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="text-[14px] font-semibold text-primary hover:text-primary-hover"
            >
              {t('search.clearAll')}
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="mb-6">
          <h4 className="text-[15px] font-semibold text-ink mb-3">{t('search.sortBy')}</h4>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="radio"
                name="sort"
                checked={sort === 'newest'}
                onChange={() => handleSortChange('newest')}
                className="w-4 h-4 text-primary accent-primary cursor-pointer"
              />
              <span className="text-[14px] text-ink group-hover:text-primary transition-colors">
                {t('search.latest')}
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="radio"
                name="sort"
                checked={sort === 'popular'}
                onChange={() => handleSortChange('popular')}
                className="w-4 h-4 text-primary accent-primary cursor-pointer"
              />
              <span className="text-[14px] text-ink group-hover:text-primary transition-colors">
                {t('search.popular')}
              </span>
            </label>
          </div>
        </div>

        {/* Time */}
        <div className="mb-6">
          <h4 className="text-[15px] font-semibold text-ink mb-3">{t('search.cookingTime')}</h4>
          <div className="flex flex-col gap-2">
            {(['<=15m', '<=30m', '>30m'] as const).map((timeOpt) => (
              <label key={timeOpt} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={filters.time === timeOpt}
                  onChange={() => handleTimeChange(timeOpt)}
                  className="w-4 h-4 text-primary accent-primary rounded cursor-pointer"
                />
                <span className="text-[14px] text-ink group-hover:text-primary transition-colors">
                  {timeOpt === '<=15m'
                    ? t('search.under15m')
                    : timeOpt === '<=30m'
                      ? t('search.under30m')
                      : t('search.over30m')}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Category */}
        {categories.length > 0 && (
          <div>
            <h4 className="text-[15px] font-semibold text-ink mb-3">{t('search.categories', 'Danh mục')}</h4>
            <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
              {categories.map((cat) => (
                <label key={cat._id} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    name="category"
                    checked={filters.category === cat._id}
                    onChange={() => handleCategoryChange(cat._id)}
                    className="w-4 h-4 text-primary accent-primary cursor-pointer"
                  />
                  <span className="text-[14px] text-ink group-hover:text-primary transition-colors line-clamp-1">
                    {cat.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Promo Block */}
      {showPromo && (
        <div className="rounded-[18px] border border-[rgba(255,206,90,0.3)] bg-gradient-to-br from-[#fff6e8] to-[#fffef8] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <span className="grid h-[24px] w-[24px] place-items-center rounded-[6px] bg-[#ffce5a] text-[14px] font-bold text-[#5a3d00]">
              P
            </span>
            <span className="font-bold text-[16px] text-ink">{t('search.cookinkPremium')}</span>
          </div>
          <p className="text-[14px] text-muted mb-4 leading-relaxed">
            {t('search.cookinkPlusDesc')}
          </p>
          <button className="w-full bg-ink text-white py-2.5 rounded-full font-semibold text-[14px] hover:bg-black transition-colors">
            {t('search.upgradeNow')}
          </button>
        </div>
      )}
    </aside>
  );
}
