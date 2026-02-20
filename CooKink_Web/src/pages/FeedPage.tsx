import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ThumbsUp, ThumbsDown, MessageCircle, Bookmark, Share2, Search } from 'lucide-react';
import { mockRecipesList } from '../MOCK_DATA/recipes';
import { mockPosts } from '../MOCK_DATA/posts';
import logoSearch from '../assets/logoTransparent.png';

const tabs = [
  { key: 'explore', label: 'Khám phá' },
  { key: 'recipes', label: 'Món ngon' },
];

export default function FeedPage() {
  const [params, setParams] = useSearchParams();
  const initialTab = params.get('tab') === 'explore' ? 'explore' : 'recipes';
  const [activeTab, setActiveTab] = useState<'explore' | 'recipes'>(initialTab);
  const [recipeFilter, setRecipeFilter] = useState<'latest' | 'top'>('latest');
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const restoredRef = useRef(false);

  const recipesById = useMemo(() => {
    return mockRecipesList.reduce<Record<string, (typeof mockRecipesList)[number]>>((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {});
  }, []);

  const latestRecipes = useMemo(
    () =>
      [...mockRecipesList].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      ),
    []
  );

  const topRatedRecipes = useMemo(
    () => [...mockRecipesList].sort((a, b) => b.rating - a.rating),
    []
  );

  const filteredRecipes = recipeFilter === 'latest' ? latestRecipes : topRatedRecipes;
  const trendingRecipes = topRatedRecipes.slice(0, 8);
  const recentRecipes = latestRecipes.slice(0, 6);
  const handleSearch = () => {
    const term = searchTerm.trim();
    navigate(`/search${term ? `?q=${encodeURIComponent(term)}` : ''}`);
  };

  useEffect(() => {
    const paramTab = params.get('tab') === 'explore' ? 'explore' : 'recipes';
    if (paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [params, activeTab]);

  useEffect(() => {
    const scrollY = (location.state as { scrollY?: number } | undefined)?.scrollY;
    if (!restoredRef.current && typeof scrollY === 'number') {
      requestAnimationFrame(() => window.scrollTo(0, scrollY));
      restoredRef.current = true;
    }
  }, [location.state]);

  const handleTabChange = (nextTab: 'explore' | 'recipes') => {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(params);
    if (nextTab === 'explore') {
      nextParams.set('tab', 'explore');
    } else {
      nextParams.delete('tab');
    }
    setParams(nextParams, { replace: true });
  };

  const openPost = (postId: string, focusComment = false) =>
    navigate(`/post/${postId}`, {
      state: {
        from: `${location.pathname}${location.search}`,
        scrollY: window.scrollY,
        focusComment,
      },
    });

  return (
    <div>
      <div className="feed-top">
        <div className="page-tabs feed-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`page-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.key as 'explore' | 'recipes')}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'recipes' ? (
        <div>
          <div className="section">
            <div className="feed-hero">
              <div className="feed-logo">
                <div className="feed-logo-badge logo-mark">
                  <img src={logoSearch} alt="CooKink logo" />
                </div>
                <div className="feed-logo-text">CooKink</div>
              </div>
              <div className="feed-search">
                <div className="search-box feed-search-box">
                  <Search size={18} className="muted" />
                  <input
                    placeholder="Tìm tên món hay nguyên liệu"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') handleSearch();
                    }}
                  />
                  <button className="btn" onClick={handleSearch}>
                    Tìm kiếm
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-header feed-header">
              <h2>Từ khóa thịnh hành</h2>
              <span className="muted">Cập nhật 04:39</span>
            </div>
            <div className="trend-grid">
              {trendingRecipes.map((item) => (
                <Link
                  to={`/recipe/${item.id}`}
                  className="card trend-card clickable"
                  key={item.id}
                >
                  <img src={item.img} alt={item.title} loading="lazy" />
                  <div className="card-overlay" />
                  <div className="trend-title">{item.title}</div>
                </Link>
              ))}
            </div>
          </div>

          <div className="section">
            <div className="section-header feed-header">
              <h2>Món bạn mới xem gần đây</h2>
              <button className="icon-btn" type="button" aria-label="Xem thêm">
                →
              </button>
            </div>
            <div className="row-scroll">
              {recentRecipes.map((item) => (
                <Link to={`/recipe/${item.id}`} className="row-card clickable" key={item.id}>
                  <img src={item.img} alt={item.title} loading="lazy" />
                  <div className="row-card-body">
                    <div className="row-card-title">{item.title}</div>
                    <div className="row-card-meta">
                      <span className="mini-avatar" />
                      {item.author}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="section">
            <div className="section-header feed-header">
              <h2>{recipeFilter === 'latest' ? 'Vừa lên sóng' : 'Được đánh giá cao'}</h2>
              <span className="muted">Danh sách công thức được chia sẻ</span>
            </div>
            <div className="chips" style={{ marginTop: 12 }}>
              <button
                type="button"
                className={`chip ${recipeFilter === 'latest' ? 'active' : ''}`}
                onClick={() => setRecipeFilter('latest')}
              >
                Vừa lên sóng
              </button>
              <button
                type="button"
                className={`chip ${recipeFilter === 'top' ? 'active' : ''}`}
                onClick={() => setRecipeFilter('top')}
              >
                Được đánh giá cao
              </button>
            </div>
            <div className="grid" style={{ marginTop: 16 }}>
              {filteredRecipes.map((item) => (
                <Link to={`/recipe/${item.id}`} className="card clickable" key={item.id}>
                  <img src={item.img} alt={item.title} loading="lazy" />
                  <div className="card-overlay" />
                  <div className="card-title">{item.title}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div className="section explore-header">
            <div>
              <h2>Khám phá câu chuyện bếp</h2>
              <div className="muted">Chia sẻ cảm hứng nấu ăn cùng cộng đồng</div>
            </div>
            <Link to="/create-post" className="btn">
              Đăng bài
            </Link>
          </div>

          <div className="post-list">
            {mockPosts.map((post) => {
              const attached = post.recipeIds.map((id) => recipesById[id]).filter(Boolean);
              return (
                <div key={post.id} className="post-card">
                  <div
                    role="button"
                    tabIndex={0}
                    className="post-body-link"
                    onClick={() =>
                      openPost(post.id)
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        openPost(post.id);
                      }
                    }}
                  >
                    <div className="post-header">
                      <div className="avatar" />
                      <div>
                        <div className="post-author">{post.author.name}</div>
                        <div className="muted">
                          {post.author.handle} · {post.time}
                        </div>
                      </div>
                    </div>
                    <div className="post-caption">{post.caption}</div>

                    {attached.length > 0 && (
                      <div className="post-recipes">
                        {attached.map((item) => (
                          <Link
                            key={item.id}
                            to={`/recipe/${item.id}`}
                            className="mini-card clickable"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <img src={item.img} alt={item.title} />
                            <div className="mini-title">{item.title}</div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="post-actions">
                    <button className="icon-btn" type="button">
                      <ThumbsUp size={18} /> {post.likes}
                    </button>
                    <button className="icon-btn" type="button">
                      <ThumbsDown size={18} /> {post.dislikes}
                    </button>
                    <button className="icon-btn" type="button" onClick={() => openPost(post.id, true)}>
                      <MessageCircle size={18} /> {post.comments}
                    </button>
                    <button className="icon-btn" type="button">
                      <Bookmark size={18} /> {post.saves}
                    </button>
                    <button className="icon-btn" type="button">
                      <Share2 size={18} /> {post.shares}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
