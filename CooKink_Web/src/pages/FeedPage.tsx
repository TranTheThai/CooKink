import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Bookmark,
  Share2,
  Search,
  BookOpen,
  ChefHat,
} from 'lucide-react';
import { mockRecipesList } from '../MOCK_DATA/recipes';
import { mockPosts } from '../MOCK_DATA/posts';
import logoSearch from '../assets/logoTransparent.png';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

const tabs = [
  { key: 'explore', label: 'Khám phá', icon: <BookOpen size={22} /> },
  { key: 'recipes', label: 'Món ngon', icon: <ChefHat size={22} /> },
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

  const attachmentGridClass = (layoutCount: number) =>
    layoutCount === 1 ? 'grid-cols-1' : 'grid-cols-2';

  const attachmentCardClass = (layoutCount: number, index: number) => {
    if (layoutCount === 1) {
      return 'h-[clamp(210px,32vw,260px)] max-[720px]:h-[clamp(170px,55vw,210px)]';
    }
    if (layoutCount === 3 && index === 2) {
      return 'col-span-2 h-[clamp(180px,28vw,220px)] max-[720px]:h-[clamp(160px,50vw,200px)]';
    }
    return 'min-h-[150px] max-[720px]:min-h-[120px]';
  };

  const actionBtnClass =
    'inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-[16px] font-semibold text-ink transition hover:bg-soft';

  return (
    <div>
      <div className="mb-6 flex flex-col items-center gap-4">
        <div className="flex w-full justify-center">
          <div className="relative grid w-full min-w-[280px] max-w-[420px] grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1.5 shadow-[0_14px_28px_rgba(23,36,70,0.12)] sm:min-w-[360px]">
            <span
              className="absolute left-1.5 top-1.5 h-[calc(100%-12px)] w-[calc(50%-6px)] rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] shadow-[0_10px_18px_rgba(47,111,246,0.28)] transition-transform duration-200"
              style={{
                transform: `translateX(${activeTab === 'explore' ? 0 : 100}%)`,
              }}
            />
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[17px] font-bold transition-colors ${
                    isActive ? 'text-white' : 'text-muted'
                  }`}
                  onClick={() => handleTabChange(tab.key as 'explore' | 'recipes')}
                  aria-pressed={isActive}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === 'recipes' ? (
        <div>
          <div className="mt-6">
            <div className="flex flex-col items-center gap-4 py-4 pb-2 text-center">
              <div className="flex items-center gap-3.5">
                <div className="grid h-[72px] w-[72px] place-items-center overflow-hidden rounded-[20px] bg-transparent text-[20px] font-bold text-white">
                  <img src={logoSearch} alt="CooKink logo" className="h-full w-full object-cover" />
                </div>
                <div className="bg-gradient-to-br from-[#3b2fff] via-[#7b61ff] to-[#2f6ff6] bg-clip-text text-[34px] font-bold tracking-[0.6px] text-transparent font-['Sora']">
                  CooKink
                </div>
              </div>
              <div className="w-full max-w-[720px]">
                <div className="flex items-center gap-3.5 rounded-[18px] border border-line bg-surface p-3 shadow-[0_16px_34px_rgba(27,44,88,0.12)] transition">
                  <span className="grid h-[42px] w-[42px] place-items-center rounded-[14px] bg-[rgba(47,111,246,0.12)] text-primary">
                    <Search size={20} />
                  </span>
                  <input
                    className="flex-1 bg-transparent text-[17px] outline-none"
                    placeholder="Tìm tên món hay nguyên liệu"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') handleSearch();
                    }}
                  />
                  <button
                    className="rounded-[14px] bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-5 py-3 text-[16px] font-bold text-white shadow-[0_10px_20px_rgba(47,111,246,0.24)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_26px_rgba(47,111,246,0.3)] active:scale-[0.98]"
                    onClick={handleSearch}
                  >
                    Tìm kiếm
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-baseline justify-between">
              <h2>Từ khóa thịnh hành</h2>
              <span className="text-[16px] text-muted">Cập nhật 04:39</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
              {trendingRecipes.map((item) => (
                <Link
                  to={`/recipe/${item.id}`}
                  className="group relative min-h-[100px] overflow-hidden rounded-[16px] shadow-app transition hover:-translate-y-0.5"
                  key={item.id}
                >
                  <img
                    src={cloudinaryUrl(item.img, cloudinaryPresets.tile)}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/50" />
                  <div className="absolute bottom-3 left-3 text-[16px] font-bold text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
                    {item.title}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-baseline justify-between">
              <h2>Món bạn mới xem gần đây</h2>
              <button
                className="inline-flex items-center justify-center rounded-full border border-line bg-surface px-3 py-2 text-[16px] font-semibold text-ink transition hover:bg-soft"
                type="button"
                aria-label="Xem thêm"
              >
                →
              </button>
            </div>
            <div className="grid w-full max-w-full auto-cols-[minmax(220px,1fr)] grid-flow-col gap-4 overflow-x-auto pb-2 snap-x snap-proximity">
              {recentRecipes.map((item) => (
                <Link
                  to={`/recipe/${item.id}`}
                  className="min-w-[220px] snap-start overflow-hidden rounded-[18px] border border-line bg-surface shadow-app transition hover:-translate-y-0.5"
                  key={item.id}
                >
                  <img
                    src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                    alt={item.title}
                    loading="lazy"
                    className="h-[140px] w-full object-cover"
                  />
                  <div className="p-3">
                    <div className="mb-1 text-[16px] font-bold">{item.title}</div>
                    <div className="flex items-center gap-2 text-[16px] text-muted">
                      <span className="h-[22px] w-[22px] rounded-full border border-line bg-soft" />
                      {item.author}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-baseline justify-between">
              <h2>{recipeFilter === 'latest' ? 'Vừa lên sóng' : 'Được đánh giá cao'}</h2>
              <span className="text-[16px] text-muted">Danh sách công thức được chia sẻ</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                className={`rounded-full border px-4 py-2 text-[16px] font-semibold transition ${
                  recipeFilter === 'latest'
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-surface text-ink hover:bg-soft'
                }`}
                onClick={() => setRecipeFilter('latest')}
              >
                Vừa lên sóng
              </button>
              <button
                type="button"
                className={`rounded-full border px-4 py-2 text-[16px] font-semibold transition ${
                  recipeFilter === 'top'
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-surface text-ink hover:bg-soft'
                }`}
                onClick={() => setRecipeFilter('top')}
              >
                Được đánh giá cao
              </button>
            </div>
            <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
              {filteredRecipes.map((item) => (
                <Link
                  to={`/recipe/${item.id}`}
                  className="group relative min-h-[150px] overflow-hidden rounded-[20px] bg-[#ddd] shadow-app transition hover:-translate-y-0.5"
                  key={item.id}
                >
                  <img
                    src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                    alt={item.title}
                    loading="lazy"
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
      ) : (
        <div>
          <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2>Khám phá câu chuyện bếp</h2>
              <div className="text-muted">Chia sẻ cảm hứng nấu ăn cùng cộng đồng</div>
            </div>
            <Link
              to="/create-post"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-5 py-2.5 font-semibold text-white shadow-app transition hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
            >
              Đăng bài
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,800px)_280px] lg:items-start lg:justify-center">
            <div className="flex w-full flex-col gap-5">
              {mockPosts.map((post) => {
                const attached = post.recipeIds.map((id) => recipesById[id]).filter(Boolean);
                const layoutCount = Math.min(attached.length, 4) || 0;
                const overflowCount = attached.length - 4;
                return (
                  <div key={post.id} className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4 pb-3 shadow-[0_18px_36px_rgba(18,30,60,0.12)]">
                    <div
                      role="button"
                      tabIndex={0}
                      className="flex flex-col gap-3 text-left"
                      onClick={() => openPost(post.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          openPost(post.id);
                        }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full border border-line bg-soft" />
                        <div>
                          <div className="text-[16px] font-bold">{post.author.name}</div>
                          <div className="text-muted">
                            {post.author.handle} · {post.time}
                          </div>
                        </div>
                      </div>
                      <div className="text-[16px] leading-[1.5]">{post.caption}</div>

                      {attached.length > 0 && (
                        <div className={`grid gap-2.5 ${attachmentGridClass(layoutCount)}`}>
                          {attached.slice(0, 4).map((item, index) => {
                            const isOverflow = overflowCount > 0 && index === 3;
                            return (
                              <Link
                                key={item.id}
                                to={`/recipe/${item.id}`}
                                className={`relative overflow-hidden rounded-[16px] border border-line bg-soft ${attachmentCardClass(layoutCount, index)}`}
                                onClick={(event) => event.stopPropagation()}
                              >
                                <img
                                  src={cloudinaryUrl(item.img, cloudinaryPresets.thumb)}
                                  alt={item.title}
                                  className="h-full w-full object-cover"
                                />
                                <div className="absolute bottom-3 left-3 z-[2] rounded-full bg-[rgba(17,24,39,0.6)] px-2.5 py-1.5 text-[13px] font-bold text-white">
                                  {item.title}
                                </div>
                                {isOverflow && (
                                  <>
                                    <div className="absolute inset-0 z-[1] bg-[rgba(17,24,39,0.55)]" />
                                    <div className="absolute inset-0 z-[2] grid place-items-center text-[28px] font-bold text-white">
                                      +{overflowCount}
                                    </div>
                                  </>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-line pt-2">
                      <button className={actionBtnClass} type="button">
                        <ThumbsUp size={18} /> {post.likes}
                      </button>
                      <button className={actionBtnClass} type="button">
                        <ThumbsDown size={18} /> {post.dislikes}
                      </button>
                      <button className={actionBtnClass} type="button" onClick={() => openPost(post.id, true)}>
                        <MessageCircle size={18} /> {post.comments}
                      </button>
                      <button className={actionBtnClass} type="button">
                        <Bookmark size={18} /> {post.saves}
                      </button>
                      <button className={actionBtnClass} type="button">
                        <Share2 size={18} /> {post.shares}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-1 lg:sticky lg:top-24">
              <div className="rounded-[18px] border border-line bg-glass p-3.5 shadow-app">
                <div className="mb-1.5 text-[16px] font-bold">Bảng tin cộng đồng</div>
                <div className="text-muted">Chia sẻ cảm hứng nấu ăn, câu chuyện bếp và mẹo hay.</div>
                <div className="mt-2.5 grid gap-2.5">
                  <div className="grid gap-1">
                    <strong className="text-[18px]">128</strong>
                    <span className="text-[13px] text-muted">Bài mới hôm nay</span>
                  </div>
                  <div className="grid gap-1">
                    <strong className="text-[18px]">24</strong>
                    <span className="text-[13px] text-muted">Câu chuyện nổi bật</span>
                  </div>
                </div>
              </div>
              <div className="rounded-[18px] border border-line bg-glass p-3.5 shadow-app">
                <div className="mb-1.5 text-[16px] font-bold">Mẹo đăng bài</div>
                <ul className="grid list-disc gap-1.5 pl-4 text-[15px] text-muted">
                  <li>Nêu nguyên liệu chính và khẩu vị.</li>
                  <li>Đính kèm công thức để mọi người nấu theo.</li>
                  <li>Chia sẻ khoảnh khắc bếp đáng nhớ.</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
