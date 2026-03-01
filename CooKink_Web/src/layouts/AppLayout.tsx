import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Home,
  Search,
  Bookmark,
  PlusCircle,
  User,
  Settings,
  MessageSquare,
  Sparkles,
  ChevronsLeft,
  ChevronsRight,
  Moon,
  Sun,
  Monitor,
} from 'lucide-react';
import { mockLibraryStats } from '../MOCK_DATA/sidebar';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import logoSidebar from '../assets/logoWithoutNameApp.png';

const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const { theme, isDark, setTheme } = useTheme();
  const [themeOpen, setThemeOpen] = useState(false);
  const themeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!themeRef.current) return;
      if (!themeRef.current.contains(event.target as Node)) {
        setThemeOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setThemeOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const navBase =
    'group flex items-center gap-3 rounded-[14px] border border-transparent text-[15px] font-semibold text-muted transition-all duration-200';
  const navHover =
    'hover:bg-soft hover:border-line hover:text-ink hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(88,102,140,0.14)] active:translate-y-0 active:scale-[0.98] active:shadow-none';
  const navActive =
    'text-white bg-gradient-to-br from-[#596ef3] to-[#8a58f2] border-[rgba(122,95,231,0.95)] ring-1 ring-[rgba(122,95,231,0.6)] shadow-none hover:from-[#6276f5] hover:to-[#935cf4]';
  const themeItemBase =
    'flex w-full items-center gap-3 rounded-[12px] px-3 py-3 text-[15px] transition';
  const themeItemIdle = isDark
    ? 'text-[#d7d3ee] hover:bg-[rgba(124,92,255,0.12)]'
    : 'text-[#2b2b35] hover:bg-[rgba(124,92,255,0.08)]';
  const themeItemActive = isDark
    ? 'bg-[rgba(124,92,255,0.2)] text-[#c7b5ff]'
    : 'bg-[rgba(124,92,255,0.18)] text-[#4a2cff]';
  const themeMenuClass = isDark
    ? 'border border-[rgba(158,122,255,0.18)] bg-[#0b0d17] shadow-[0_18px_36px_rgba(5,8,20,0.55)]'
    : 'border border-[rgba(124,92,255,0.18)] bg-white shadow-[0_18px_36px_rgba(85,60,180,0.18)]';

  const navItems = [
    { label: 'Trang', to: '/', icon: <Home size={24} /> },
    { label: 'Tìm kiếm', to: '/search', icon: <Search size={24} /> },
    { label: 'Trợ lý AI', to: '/assistant', icon: <Sparkles size={24} /> },
    { label: 'Kho món', to: '/saved', icon: <Bookmark size={24} /> },
    { label: 'Tạo món', to: '/create', icon: <PlusCircle size={24} /> },
    { label: 'Cá nhân', to: '/profile', icon: <User size={24} /> },
    { label: 'Cài đặt', to: '/settings', icon: <Settings size={24} /> },
    { label: 'Tương tác', to: '', icon: <MessageSquare size={24} />, disabled: true },
  ];

  return (
    <div className="flex min-h-screen max-w-full">
      <aside
        className={`sticky top-0 flex h-screen shrink-0 flex-col gap-4 overflow-x-hidden border-r border-line bg-glass backdrop-blur-xl transition-all duration-200 ${
          collapsed ? 'w-[84px] flex-[0_0_84px] px-3 py-4' : 'w-[264px] flex-[0_0_264px] px-4 py-5'
        }`}
      >
        <div
          className={`flex ${
            collapsed ? 'flex-col items-center gap-3' : 'items-center justify-between gap-3'
          }`}
        >
          <button
            className={`inline-flex items-center justify-center rounded-[10px] p-1.5 text-muted transition-all duration-200 hover:bg-soft ${
              collapsed ? 'order-1' : 'order-2'
            }`}
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}
          </button>
          <div className={`flex items-center gap-3 ${collapsed ? 'order-2 flex-col' : 'order-1'}`}>
            <div className="h-[42px] w-[42px] overflow-hidden rounded-[14px]">
              <img src={logoSidebar} alt="CooKink logo" className="h-full w-full object-cover" />
            </div>
            <div
              className={`text-[18px] font-bold tracking-[0.4px] font-['Sora'] bg-gradient-to-br from-[#3b2fff] via-[#7b61ff] to-[#2f6ff6] bg-clip-text text-transparent ${
                collapsed ? 'hidden' : ''
              }`}
            >
              CooKink
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto pr-1">
          <div
            className={`flex w-full min-w-0 items-center gap-2.5 rounded-[14px] border border-white/70 bg-glass px-3 py-2.5 backdrop-blur ${
              collapsed ? 'hidden' : ''
            }`}
          >
            <Search size={18} />
            <input
              placeholder="Tìm trong kho món ngon"
              className="min-w-0 flex-1 bg-transparent text-[16px] outline-none"
            />
          </div>

          <nav className="grid w-full gap-2">
            {navItems.map((item) =>
              item.to ? (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `${navBase} ${
                      collapsed
                        ? 'mx-auto h-12 w-12 justify-center p-0'
                        : 'w-full justify-start px-3 py-1.5'
                    } ${isActive ? navActive : navHover}`
                  }
                >
                  <span
                    className={`grid shrink-0 place-items-center text-[20px] ${
                      collapsed ? 'h-11 w-11' : 'h-9 w-9'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`${collapsed ? 'hidden' : ''} min-w-0 flex-1 truncate text-left text-[16px]`}
                  >
                    {item.label}
                  </span>
                </NavLink>
              ) : (
                <div
                  key={item.label}
                  className={`${navBase} ${
                    collapsed
                      ? 'mx-auto h-12 w-12 justify-center p-0'
                      : 'w-full justify-start px-3 py-1.5'
                  } opacity-45 pointer-events-none`}
                >
                  <span
                    className={`grid shrink-0 place-items-center text-[20px] ${
                      collapsed ? 'h-11 w-11' : 'h-9 w-9'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`${collapsed ? 'hidden' : ''} min-w-0 flex-1 truncate text-left text-[16px]`}
                  >
                    {item.label}
                  </span>
                </div>
              ),
            )}
          </nav>

          <div className={`mt-auto grid gap-2.5 ${collapsed ? 'hidden' : ''}`}>
            <div className="text-[16px] font-bold text-ink">Kho món ngon của bạn</div>
            <div className="grid gap-2">
              {mockLibraryStats.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className="flex w-full items-center gap-2.5 rounded-[14px] border border-line bg-soft p-2.5 transition hover:-translate-y-0.5 hover:shadow-app"
                >
                  <span className="grid h-10 w-10 place-items-center text-[18px]">{item.icon}</span>
                  <div className="min-w-0">
                    <div className="text-[16px] font-bold">{item.label}</div>
                    <div className="text-[16px] text-muted">{item.count} món</div>
                  </div>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-x-hidden">
        <header className="sticky top-0 z-20 w-full">
          <div className="mx-auto flex w-full max-w-[1400px] items-center justify-end px-6 py-[18px]">
            <div className="relative" ref={themeRef}>
              <button
                className="inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-bold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
                type="button"
                onClick={() => setThemeOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={themeOpen}
                aria-label="Chọn giao diện"
              >
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
                {/* <span>Theme</span> */}
              </button>
              {themeOpen && (
                <div
                  className={`absolute right-0 z-30 mt-2 w-[220px] overflow-hidden rounded-[18px] p-2 ${themeMenuClass}`}
                >
                  <button
                    className={`${themeItemBase} ${theme === 'light' ? themeItemActive : themeItemIdle}`}
                    type="button"
                    onClick={() => {
                      setTheme('light');
                      setThemeOpen(false);
                    }}
                    role="menuitem"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Sun size={18} /> Light theme
                    </span>
                  </button>
                  <button
                    className={`${themeItemBase} ${theme === 'dark' ? themeItemActive : themeItemIdle}`}
                    type="button"
                    onClick={() => {
                      setTheme('dark');
                      setThemeOpen(false);
                    }}
                    role="menuitem"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Moon size={18} /> Dark theme
                    </span>
                  </button>
                  <button
                    className={`${themeItemBase} ${
                      theme === 'system' ? themeItemActive : themeItemIdle
                    }`}
                    type="button"
                    onClick={() => {
                      setTheme('system');
                      setThemeOpen(false);
                    }}
                    role="menuitem"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Monitor size={18} /> Device default
                    </span>
                  </button>
                </div>
              )}
            </div>
            <NavLink
              to="/assistant"
              className={`ml-3 inline-flex items-center gap-2 rounded-full border-2 border-primary px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(98,117,245,0.35),0_10px_22px_rgba(98,117,245,0.22)] transition duration-200 hover:-translate-y-0.5 hover:text-primary-2 hover:shadow-none active:scale-[0.98] ${
                isDark ? 'bg-[#14181d]' : 'bg-[#F1F2F9]'
              }`}
            >
              <Sparkles size={18} />
              Trợ lý AI
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/profile"
                  className="ml-3 inline-flex items-center gap-2 rounded-full border border-line bg-soft px-2.5 py-1.5 text-[15px] font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
                  aria-label="Trang cá nhân"
                >
                  <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-full border border-line bg-white text-[17px] font-bold text-ink">
                    {user?.name?.trim()?.charAt(0).toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[160px] truncate">{user?.name || 'Tài khoản'}</span>
                </NavLink>
                <NavLink
                  to="/create"
                  className="ml-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-2.5 font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
                >
                  Tạo món mới
                </NavLink>
              </>
            ) : (
              <NavLink
                to="/auth"
                className="ml-3 inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
              >
                Đăng nhập
              </NavLink>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-full">
          <div className="mx-auto w-full max-w-[1400px] px-6 py-6">
            <Outlet />
          </div>
        </main>
        <footer className="py-6 text-center text-sm text-muted">
          CooKink © 2026. Crafted for home cooks.
        </footer>
      </div>
    </div>
  );
};

export default AppLayout;
