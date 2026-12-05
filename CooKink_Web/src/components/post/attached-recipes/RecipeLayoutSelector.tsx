import React from 'react';
import type { PostRecipeLayout } from '../../../types/postRecipeLayout';
import i18n from '../../../i18n';

type RecipeLayoutSelectorProps = {
  value: PostRecipeLayout;
  onChange: (layout: PostRecipeLayout) => void;
  className?: string;
};

const previewTileClass =
  'rounded-[9px] border border-slate-200 bg-white shadow-[0_2px_6px_rgba(15,23,42,0.06)] dark:border-[#33415f] dark:bg-[#172237]';

const LayoutPreview: React.FC<{ layout: PostRecipeLayout }> = ({ layout }) => {
  if (layout === 'horizontal-grid') {
    return (
      <div className="grid gap-1">
        <div
          className={`${previewTileClass} grid grid-cols-[18px_minmax(0,1fr)] items-center gap-1 px-1.5 py-1`}
        >
          <span className="h-3 rounded-[5px] bg-slate-200 dark:bg-[#6676a4]" />
          <span className="h-2 rounded bg-slate-100 dark:bg-[#33415f]" />
        </div>
        <div
          className={`${previewTileClass} grid grid-cols-[18px_minmax(0,1fr)] items-center gap-1 px-1.5 py-1`}
        >
          <span className="h-3 rounded-[5px] bg-slate-200 dark:bg-[#6676a4]" />
          <span className="h-2 rounded bg-slate-100 dark:bg-[#33415f]" />
        </div>
      </div>
    );
  }

  if (layout === 'image-grid') {
    return (
      <div className="grid grid-cols-2 gap-1">
        <div className={`${previewTileClass} space-y-1 px-1 py-1`}>
          <span className="block h-5 rounded-[5px] bg-slate-200 dark:bg-[#6676a4]" />
          <span className="block h-1.5 rounded bg-slate-100 dark:bg-[#33415f]" />
        </div>
        <div className={`${previewTileClass} space-y-1 px-1 py-1`}>
          <span className="block h-5 rounded-[5px] bg-slate-200 dark:bg-[#6676a4]" />
          <span className="block h-1.5 rounded bg-slate-100 dark:bg-[#33415f]" />
        </div>
      </div>
    );
  }

  if (layout === 'featured') {
    return (
      <div className="grid grid-cols-[1.35fr_1fr] gap-1">
        <div className={`${previewTileClass} space-y-1 px-1 py-1`}>
          <span className="block h-8 rounded-[6px] bg-[#cfd9ff] dark:bg-[#7c73ff]" />
          <span className="block h-2 rounded bg-slate-100 dark:bg-[#33415f]" />
        </div>
        <div className="grid gap-1">
          <div className={`${previewTileClass} h-[18px] bg-slate-200 dark:bg-[#6676a4]`} />
          <div className={`${previewTileClass} h-[18px] bg-slate-100 dark:bg-[#33415f]`} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-11">
      <div
        className={`${previewTileClass} absolute left-1 top-3 h-7 w-8 -rotate-[8deg] bg-slate-100 dark:bg-[#33415f]`}
      />
      <div className={`${previewTileClass} absolute left-4 top-1 z-10 h-8 w-9 bg-[#cfd9ff] dark:bg-[#7c73ff]`} />
      <div
        className={`${previewTileClass} absolute left-8 top-3 h-7 w-8 rotate-[8deg] bg-slate-100 dark:bg-[#33415f]`}
      />
    </div>
  );
};

const layoutOptions: Array<{ value: PostRecipeLayout; label: string }> = [
  { value: 'horizontal-grid', label: i18n.t('post.create.recipeLayouts.horizontalGrid') },
  { value: 'image-grid', label: i18n.t('post.create.recipeLayouts.imageGrid') },
  { value: 'featured', label: i18n.t('post.create.recipeLayouts.featured') },
  { value: 'stack', label: i18n.t('post.create.recipeLayouts.stack') },
];

const RecipeLayoutSelector: React.FC<RecipeLayoutSelectorProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_10px_24px_rgba(15,23,42,0.06)] dark:border-[#33415f] dark:bg-[#101827] ${className}`.trim()}
    >
      <h4 className="text-[15px] font-extrabold text-slate-900 dark:text-[#f4f7ff]">
        {i18n.t('post.layoutSelector.title')}
      </h4>
      <p className="mt-1 text-[13px] font-medium text-slate-500 dark:text-[#aebbd6]">
        {i18n.t('post.layoutSelector.subtitle')}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {layoutOptions.map((option) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={isSelected}
              className={`rounded-2xl border px-2.5 py-2.5 text-left transition ${
                isSelected
                  ? 'border-[#6c63ff] bg-[#f6f5ff] shadow-[0_0_0_2px_rgba(108,99,255,0.2)] dark:bg-[#1b2a46]'
                  : 'border-slate-200 bg-white hover:border-[#9eaefb] hover:bg-[#faf9ff] dark:border-[#33415f] dark:bg-[#172237] dark:hover:border-[#6676a4] dark:hover:bg-[#1d2b45]'
              }`}
            >
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2 dark:border-[#33415f] dark:bg-[#101827]">
                <LayoutPreview layout={option.value} />
              </div>
              <p
                className={`mt-2 text-[13px] font-bold ${isSelected ? 'text-[#4a43d9] dark:text-[#b8c9ff]' : 'text-slate-700 dark:text-[#dce6ff]'}`}
              >
                {option.label}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default RecipeLayoutSelector;
