import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { mockRecipesList } from '../MOCK_DATA/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

const TAB_META = {
  saved: { label: 'Đã lưu', items: mockRecipesList.slice(0, 1) },
  all: { label: 'Tất cả', items: mockRecipesList },
  mine: { label: 'Món của tôi', items: mockRecipesList.slice(0, 2) },
  published: { label: 'Đã lên sóng', items: mockRecipesList.slice(0, 3) },
};

const TABS = [
  { key: 'saved', label: 'Đã lưu' },
  { key: 'all', label: 'Tất cả' },
  { key: 'mine', label: 'Món của tôi' },
  { key: 'published', label: 'Đã lên sóng' },
];

export default function SavedPage() {
  const [params] = useSearchParams();
  const tabKey = (params.get('tab') || 'saved') as keyof typeof TAB_META;
  const activeTab = TAB_META[tabKey] || TAB_META.saved;
  const activeItems = activeTab.items;
  const tabBase =
    'inline-flex items-center rounded-full border border-line px-4 py-2 text-[16px] font-semibold transition';
  const tabActive = 'bg-primary text-white border-primary';
  const tabIdle = 'bg-surface text-ink hover:bg-soft';

  return (
    <div>
      <h2>Kho món ngon của bạn</h2>
      <div className="mt-3 flex items-center gap-3 rounded-full border border-white/70 bg-glass px-4 py-3 shadow-[0_14px_30px_rgba(28,40,70,0.1)] backdrop-blur">
        <span className="text-muted">🔎</span>
        <input
          placeholder="Tìm trong kho của bạn"
          className="w-full bg-transparent text-[16px] text-ink outline-none"
        />
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              to={`/saved?tab=${tab.key}`}
              className={`${tabBase} ${tabKey === tab.key ? tabActive : tabIdle}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3>{activeTab.label}</h3>
          <span className="text-muted">{activeItems.length} món</span>
        </div>
        {activeItems.length === 0 ? (
          <div className="mt-4 rounded-[24px] border border-white/70 bg-glass p-5 text-center shadow-[0_20px_45px_rgba(28,40,70,0.12)] backdrop-blur">
            <div className="text-[18px] font-bold">Chưa có món nào</div>
            <div className="mt-1 text-muted">
              Bạn chưa có công thức trong mục &quot;{activeTab.label}&quot;.
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
            {activeItems.map((item) => (
              <Link
                to={`/recipe/${item.id}`}
                className="group relative min-h-[150px] overflow-hidden rounded-[20px] bg-[#ddd] shadow-app transition hover:-translate-y-0.5 hover:shadow-app"
                key={item.id}
              >
                <img
                  src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/50" />
                <div className="absolute bottom-4 left-4 text-[16px] font-bold text-white">
                  {item.title}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6">
        <h3>Đã xem gần đây</h3>
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
          {mockRecipesList.map((item) => (
            <Link
              to={`/recipe/${item.id}`}
              className="group relative min-h-[150px] overflow-hidden rounded-[20px] bg-[#ddd] shadow-app transition hover:-translate-y-0.5 hover:shadow-app"
              key={`recent-${item.id}`}
            >
              <img
                src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                alt={item.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/50" />
              <div className="absolute bottom-4 left-4 text-[16px] font-bold text-white">
                {item.title}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
