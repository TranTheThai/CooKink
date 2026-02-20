import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { mockRecipesList } from '../MOCK_DATA/recipes';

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

  return (
    <div>
      <h2>Kho món ngon của bạn</h2>
      <div className="search-box" style={{ marginTop: 12 }}>
        <span className="muted">🔎</span>
        <input placeholder="Tìm trong kho của bạn" />
      </div>

      <div className="section">
        <div className="chips">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              to={`/saved?tab=${tab.key}`}
              className={`chip ${tabKey === tab.key ? 'active' : ''}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <h3>{activeTab.label}</h3>
          <span className="muted">{activeItems.length} món</span>
        </div>
        {activeItems.length === 0 ? (
          <div className="card-soft empty-state">
            <div className="empty-title">Chưa có món nào</div>
            <div className="muted">Bạn chưa có công thức trong mục "{activeTab.label}".</div>
          </div>
        ) : (
          <div className="grid">
            {activeItems.map((item) => (
              <Link to={`/recipe/${item.id}`} className="card clickable" key={item.id}>
                <img src={item.img} alt={item.title} />
                <div className="card-overlay" />
                <div className="card-title">{item.title}</div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="section">
        <h3>Đã xem gần đây</h3>
        <div className="grid">
          {mockRecipesList.map((item) => (
            <Link to={`/recipe/${item.id}`} className="card clickable" key={`recent-${item.id}`}>
              <img src={item.img} alt={item.title} />
              <div className="card-overlay" />
              <div className="card-title">{item.title}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
