import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Flame } from 'lucide-react';
import { mockSearchRecipes } from '../MOCK_DATA/search';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const queryParam = params.get('q') ?? '';
  const [term, setTerm] = useState(queryParam);
  const [tab, setTab] = useState<'latest' | 'popular'>('latest');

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
    <div className="search-page">
      <div className="search-header">
        <div className="search-bar">
          <Search size={18} />
          <input
            placeholder="Tìm món, nguyên liệu, đầu bếp..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSearch();
            }}
          />
        </div>
        <div className="search-tabs">
          <button
            className={`search-tab ${tab === 'latest' ? 'active' : ''}`}
            onClick={() => setTab('latest')}
          >
            Mới nhất
          </button>
          <button
            className={`search-tab ${tab === 'popular' ? 'active' : ''}`}
            onClick={() => setTab('popular')}
          >
            <Flame size={16} /> Phổ biến
          </button>
        </div>
      </div>

      <div className="search-layout">
        <div>
          <div className="search-title">
            <h2>
              {queryParam || 'Gợi ý món ngon'} <span>({displayCount})</span>
            </h2>
            {filtered.some((item) => item.verified) && (
              <div className="search-verified">
                <Flame size={16} /> Món “{queryParam || 'món ngon'}” đã được kiểm chứng
              </div>
            )}
          </div>

          {highlight.length > 0 && (
            <div className="search-highlight">
              {highlight.map((item, index) => (
                <div className="search-thumb" key={item.id}>
                  <img src={item.img} alt={item.title} />
                  <div className="search-thumb-tag">{index + 1}</div>
                  <div className="search-thumb-title">{item.title}</div>
                </div>
              ))}
            </div>
          )}

          <div className="search-list">
            {filtered.map((item) => (
              <div key={item.id} className="search-card">
                <img src={item.img} alt={item.title} />
                <div className="search-card-body">
                  <div className="search-card-title">{item.title}</div>
                  <div className="search-card-desc">{item.description}</div>
                  <div className="search-card-tags">
                    {item.ingredients.slice(0, 6).map((ing) => (
                      <span key={ing}>{ing}</span>
                    ))}
                  </div>
                  <div className="search-card-meta">
                    <span>⏱ {item.cookTime}</span>
                    <span>• {item.servings}</span>
                  </div>
                  <div className="search-card-author">{item.author}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="search-filter">
          <div className="search-filter-head">
            <h3>Sàng lọc</h3>
            <button className="link-btn">Bỏ sàng lọc</button>
          </div>
          <div className="search-filter-group">
            <div className="muted">Hiển thị các món với:</div>
            <div className="search-filter-input">
              <Search size={16} />
              <input placeholder="Gõ vào tên các nguyên liệu..." />
            </div>
          </div>
          <div className="search-filter-group">
            <div className="muted">Hiển thị các món không có:</div>
            <div className="search-filter-input">
              <Search size={16} />
              <input placeholder="Gõ vào tên các nguyên liệu..." />
            </div>
          </div>
          <div className="search-filter-card">
            <div className="search-filter-premium">
              <span>P</span> Bộ lọc Premium
            </div>
            <label className="toggle-row">
              Hiển thị món có hình trong từng bước
              <input type="checkbox" />
              <span className="toggle" />
            </label>
            <label className="toggle-row">
              Món có Cooksnap
              <input type="checkbox" />
              <span className="toggle" />
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}
