import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Moon,
  Sun,
  Monitor,
  UserRound,
  LogOut,
  Bell,
  Crown,
  ChevronDown,
  ChevronRight,
  SquarePen,
  Plus,
  Search,
  MessageCircle,
  KeyRound,
  CalendarDays,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useAppHeaderContext } from '../../context/AppHeaderContext';
import { useAIChat } from '../../context/AIChatContext';
import CreatePostModal, { type CreatePostIntent } from '../post/CreatePostModal';
import MealPlanModal from '../meal-plan/MealPlanModal';
import UserAvatar from '../ui/UserAvatar';
import Button from '../ui/Button';
import logoCooKink from '../../assets/logoCooKink.png';
import { NotificationBell } from '../notifications/NotificationBell';
import { getProfilePath } from '../../utils/profilePath';

const AppHeader: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const { theme, isDark, setTheme } = useTheme();
  const { config } = useAppHeaderContext();
  const { openWidget } = useAIChat();
  const [themeOpen, setThemeOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [createPostIntent, setCreatePostIntent] = useState<CreatePostIntent>('default');
  const [isMealPlanModalOpen, setIsMealPlanModalOpen] = useState(false);
  const themeRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const centerSearchRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const userAvatar = user?.avatar || user?.avatarUrl || '';
  const userRecord = user as {
    fullName?: string;
    _id?: string;
    unreadNotificationCount?: number;
  } | null;
  const profileName =
    userRecord?.fullName || user?.displayName || user?.name || t('header.userFallbackName');
  const rawUsername = typeof user?.username === 'string' ? user.username.trim() : '';
  const normalizedUsername = rawUsername.replace(/^@+/, '');
  const fallbackUid = (userRecord?._id || user?.id || user?.uid || '').trim();
  const usernameSuffix = fallbackUid ? fallbackUid.slice(-6).toLowerCase() : '';
  const profileUsername = normalizedUsername
    ? `@${normalizedUsername}`
    : usernameSuffix
      ? `@cook_${usernameSuffix}`
      : '@cook_user';
  const unreadNotificationCount = Number(
    userRecord?.unreadNotificationCount ??
      (user as { notificationUnreadCount?: number } | null)?.notificationUnreadCount ??
      0,
  );
  const hasUnreadNotifications = Number.isFinite(unreadNotificationCount)
    ? unreadNotificationCount > 0
    : Boolean((user as { hasUnreadNotifications?: boolean } | null)?.hasUnreadNotifications);
  const isPremium = user?.premium?.isActive === true;
  const myProfilePath = getProfilePath(user, '/404');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (themeRef.current && !themeRef.current.contains(target)) {
        setThemeOpen(false);
      }

      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }

      if (
        centerSearchRef.current &&
        !centerSearchRef.current.contains(target) &&
        !searchValue.trim()
      ) {
        setIsSearchOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setThemeOpen(false);
        setAccountMenuOpen(false);
        if (!searchValue.trim()) setIsSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [searchValue]);

  const themeItemBase =
    'flex w-full items-center gap-3 rounded-[12px] px-3 py-3 text-[14px] transition';
  const themeItemIdle = isDark
    ? 'text-[#d7d3ee] hover:bg-[rgba(124,92,255,0.12)]'
    : 'text-[#2b2b35] hover:bg-[rgba(124,92,255,0.08)]';
  const themeItemActive = isDark
    ? 'bg-[rgba(124,92,255,0.2)] text-[#c7b5ff]'
    : 'bg-[rgba(124,92,255,0.18)] text-[#4a2cff]';
  const themeMenuClass = isDark
    ? 'border border-[rgba(158,122,255,0.18)] bg-[#0b0d17] shadow-[0_18px_36px_rgba(5,8,20,0.55)]'
    : 'border border-[rgba(124,92,255,0.18)] bg-white shadow-[0_18px_36px_rgba(85,60,180,0.18)]';
  const defaultActionsMode = config.defaultActionsMode ?? 'full';
  const showDefaultActions = config.showDefaultActions !== false && defaultActionsMode !== 'none';
  const isHomePage = location.pathname === '/';
  const isExplorePage = isHomePage && new URLSearchParams(location.search).get('tab') === 'explore';
  const headerZClass = themeOpen || accountMenuOpen ? 'z-[120]' : 'z-50';
  const isSearchActive = isSearchOpen || searchValue.trim().length > 0;

  useEffect(() => {
    if (!showDefaultActions || defaultActionsMode !== 'full') {
      setThemeOpen(false);
      setAccountMenuOpen(false);
    }
  }, [defaultActionsMode, showDefaultActions]);

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!(location.state as { focusSearch?: boolean } | null)?.focusSearch) return;
    setIsSearchOpen(true);
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  const handleLogout = () => {
    setAccountMenuOpen(false);
    logout();
    navigate('/');
  };

  const handleSearchActivate = () => {
    if (!isSearchActive) {
      setIsSearchOpen(true);
    }
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  };

  const handleHeaderSearch = () => {
    const term = searchValue.trim();
    // If empty, just blur the input — no search, no reload
    if (!term) {
      searchInputRef.current?.blur();
      return;
    }
    const destination = `/search?q=${encodeURIComponent(term)}`;
    if (location.pathname === '/search') {
      navigate(destination, { replace: true });
    } else {
      navigate(destination);
    }
    setSearchValue('');
    setIsSearchOpen(false);
  };

  const handleOpenCreatePost = (intent: CreatePostIntent = 'default') => {
    setCreatePostIntent(intent);
    setIsCreatePostOpen(true);
  };

  const renderAssistantAction = (withMarginLeft = true) => (
    <button
      type="button"
      onClick={openWidget}
      className={`ai-assistant-btn ${withMarginLeft ? 'ml-1 sm:ml-3' : ''} inline-flex items-center gap-2 rounded-[12px] border-2 border-primary px-3 py-2 font-semibold text-ink shadow-[0_0_0_1px_rgba(98,117,245,0.35),0_10px_22px_rgba(98,117,245,0.22)] transition duration-200 hover:text-primary-2 active:scale-[0.98] dark:text-[#e7efff] dark:shadow-[0_0_0_1px_rgba(129,140,248,0.45),0_12px_26px_rgba(2,8,23,0.52)] dark:hover:text-[#cfd8ff] sm:px-4 sm:py-2.5`}
    >
      <Sparkles size={18} />
      <span className="max-[520px]:hidden">{t('header.aiAssistant')}</span>
    </button>
  );

  const renderFullDefaultActions = () => (
    <>
      <div className="relative" ref={themeRef}>
        <button
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-ink shadow-[0_4px_12px_rgba(120,120,160,0.12)] transition duration-200 hover:border-[#8fa8ff]  hover:text-[#5176ff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.26),0_12px_24px_rgba(108,99,255,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fa8ff]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:scale-[0.98] dark:border-[#6f7ca8]/60 dark:bg-[#111a2d] dark:text-[#d9e4ff] dark:shadow-[0_6px_16px_rgba(2,6,23,0.48)] dark:hover:border-[#9ca9d6] dark:hover:text-[#9cc2ff]"
          type="button"
          onClick={() => setThemeOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={themeOpen}
          aria-label={t('header.chooseTheme')}
        >
          {isDark ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        {themeOpen && (
          <div
            className={`absolute right-0 z-[130] mt-2 w-[220px] overflow-hidden rounded-[18px] p-2 ${themeMenuClass}`}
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
                <Sun size={18} /> {t('header.lightTheme')}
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
                <Moon size={18} /> {t('header.darkTheme')}
              </span>
            </button>
            <button
              className={`${themeItemBase} ${theme === 'system' ? themeItemActive : themeItemIdle}`}
              type="button"
              onClick={() => {
                setTheme('system');
                setThemeOpen(false);
              }}
              role="menuitem"
            >
              <span className="inline-flex items-center gap-3">
                <Monitor size={18} /> {t('header.deviceDefaultTheme')}
              </span>
            </button>
          </div>
        )}
      </div>
      {renderAssistantAction(true)}
      {isAuthenticated ? (
        <>
          <div className="ml-2 sm:ml-3 flex items-center">
            <NotificationBell />
          </div>
          {isExplorePage ? (
            <Button
              variant="primary"
              size="sm"
              type="button"
              className="ml-2 sm:ml-3 !h-12 !px-5 !text-[14px] !font-bold"
              onClick={() => handleOpenCreatePost()}
            >
              <Plus size={18} strokeWidth={2.4} />
              <span>{t('feed.createPost')}</span>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              type="button"
              className="ml-2 sm:ml-3 !h-12 !px-5 !text-[14px] !font-bold"
              onClick={() => navigate('/recipes/new')}
            >
              <Plus size={18} strokeWidth={2.4} />
              <span>{t('header.createNewRecipe')}</span>
            </Button>
          )}
        </>
      ) : (
        <Button
          variant="outline"
          size="sm"
          to="/auth"
          state={{ backgroundLocation: location }}
          className="ml-2 sm:ml-3"
        >
          {t('common.login')}
        </Button>
      )}
      {!config.showAvatar && isAuthenticated && renderUserAvatarMenu()}
    </>
  );

  const renderUserAvatarMenu = () => {
    if (!isAuthenticated) return null;
    return (
      <div className="relative ml-2" ref={accountMenuRef}>
        <button
          type="button"
          onClick={() => setAccountMenuOpen((prev) => !prev)}
          className="inline-flex h-[52px] items-center gap-1.5 rounded-full border border-line bg-white pl-1 pr-2.5 text-[15px] font-bold text-ink shadow-[0_4px_12px_rgba(120,120,160,0.12)] transition duration-200 hover:border-[#8fa8ff]  hover:shadow-[0_0_0_2px_rgba(143,168,255,0.24),0_12px_24px_rgba(108,99,255,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fa8ff]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:scale-[0.98] dark:border-[#6877a5]/55 dark:bg-[#0f182a] dark:text-[#e4edff] dark:shadow-[0_8px_18px_rgba(2,6,23,0.54)] dark:hover:border-[#8da0da] dark:hover:shadow-[0_12px_24px_rgba(2,6,23,0.64)]"
          aria-haspopup="menu"
          aria-expanded={accountMenuOpen}
          aria-label={t('sidebar.openAccountMenu')}
        >
          <UserAvatar
            src={userAvatar}
            name={fallbackUid ? `${profileName}|${fallbackUid}` : profileName || normalizedUsername}
            size="md"
            isPremium={isPremium}
          />
          <ChevronDown
            size={16}
            className={`text-[#6375f5] transition-transform duration-200 dark:text-[#90a3ff] ${accountMenuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {accountMenuOpen && (
          <div
            className="absolute right-2 top-[calc(100%+12px)] z-[130] w-[340px] max-w-[calc(100vw-32px)] rounded-[20px] border border-[#eef0f6] bg-white p-4 text-[#1f2a44] shadow-[0_12px_40px_rgba(15,23,42,0.08)] dark:border-[#2f3b58] dark:bg-[#101827] dark:text-[#eef4ff] dark:shadow-[0_18px_50px_rgba(0,0,0,0.52)] max-[768px]:fixed max-[768px]:right-4 max-[768px]:top-[calc(var(--ck-header-h)+8px)] max-[768px]:w-[calc(100vw-32px)]"
            role="menu"
            aria-label={t('sidebar.accountMenu')}
          >
            <span
              className="absolute -top-2 right-8 h-4 w-4 rotate-45 border-l border-t border-[#eef0f6] bg-white dark:border-[#2f3b58] dark:bg-[#101827] max-[768px]:right-8"
              aria-hidden
            />

            <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#eef0f6] pb-3 dark:border-[#2f3b58]">
              <span className="inline-flex min-w-0 items-center gap-3">
                <UserAvatar
                  src={userAvatar}
                  name={
                    fallbackUid
                      ? `${profileName}|${fallbackUid}`
                      : profileName || normalizedUsername
                  }
                  size="lg"
                  isPremium={isPremium}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[18px] font-semibold leading-tight text-[#1f2a44] dark:text-[#f4f7ff]">
                    {profileName}
                  </span>
                  <span className="block truncate text-[14px] font-medium text-[#7180a0] dark:text-[#aebbd6]">
                    {profileUsername}
                  </span>
                </span>
              </span>

              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  navigate('/personal');
                }}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#e9edf7] text-[#6072de] transition hover:bg-[#f6f8ff] hover:text-[#4358d6] dark:border-[#33415f] dark:text-[#b8c9ff] dark:hover:bg-[#1b2a46] dark:hover:text-[#d7e1ff]"
                aria-label={t('header.account.editProfileAria')}
              >
                <SquarePen size={22} />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-semibold text-[#1f2a44] transition hover:bg-[#f6f8ff] dark:text-[#eef4ff] dark:hover:bg-[#172237]"
                onClick={() => {
                  setAccountMenuOpen(false);
                  navigate(myProfilePath);
                }}
                role="menuitem"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#f5f7ff] text-[#5d6de0] dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                  <UserRound size={20} />
                </span>
                <span className="flex-1">{t('header.account.profile')}</span>
                <ChevronRight size={18} className="text-[#9aa7c3] dark:text-[#7081a8]" />
              </button>

              <button
                type="button"
                className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-semibold text-[#1f2a44] transition hover:bg-[#f6f8ff] dark:text-[#eef4ff] dark:hover:bg-[#172237]"
                onClick={() => {
                  setAccountMenuOpen(false);
                  navigate('/messages');
                }}
                role="menuitem"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#f5f7ff] text-[#5d6de0] dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                  <MessageCircle size={20} />
                </span>
                <span className="flex-1">{t('header.account.messages')}</span>
                <ChevronRight size={18} className="text-[#9aa7c3] dark:text-[#7081a8]" />
              </button>

              <button
                type="button"
                className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-semibold text-[#1f2a44] transition hover:bg-[#f6f8ff] dark:text-[#eef4ff] dark:hover:bg-[#172237]"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setIsMealPlanModalOpen(true);
                }}
                role="menuitem"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#f5f7ff] text-[#5d6de0] dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                  <CalendarDays size={20} />
                </span>
                <span className="flex-1">{t('header.account.mealPlan', 'Kế hoạch nấu ăn')}</span>
                <ChevronRight size={18} className="text-[#9aa7c3] dark:text-[#7081a8]" />
              </button>

              <button
                type="button"
                className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-semibold text-[#1f2a44] transition hover:bg-[#f6f8ff] dark:text-[#eef4ff] dark:hover:bg-[#172237]"
                onClick={() => {
                  setAccountMenuOpen(false);
                  navigate('/change-password');
                }}
                role="menuitem"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#f5f7ff] text-[#5d6de0] dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                  <KeyRound size={20} />
                </span>
                <span className="flex-1">{t('header.account.changePassword')}</span>
                <ChevronRight size={18} className="text-[#9aa7c3] dark:text-[#7081a8]" />
              </button>

              {!isPremium && (
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-[14px] border border-transparent bg-gradient-to-r from-[#6d59e8] via-[#8b7cff] to-[#cd8cff] px-3 py-3 text-left shadow-[0_10px_24px_rgba(109,89,232,0.28)] transition hover:brightness-105 hover:shadow-[0_14px_30px_rgba(109,89,232,0.34)] dark:border-[#7568f2]/45 dark:from-[#241f4a] dark:via-[#33286f] dark:to-[#4b2f78] dark:shadow-[0_12px_28px_rgba(0,0,0,0.34),0_0_0_1px_rgba(117,104,242,0.18)] dark:hover:border-[#9b8cff]/70 dark:hover:brightness-110 dark:hover:shadow-[0_14px_32px_rgba(0,0,0,0.42),0_0_22px_rgba(139,124,255,0.2)]"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    navigate('/premium');
                  }}
                  role="menuitem"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-white/20 text-white ring-1 ring-white/25 dark:bg-[#c77dff]/20 dark:text-[#f1dcff] dark:ring-[#c77dff]/35">
                    <Crown size={20} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[15px] font-semibold text-white">
                      {t('header.account.premiumTitle')}
                    </span>
                    <span className="block text-[13px] font-medium text-white/85 dark:text-[#d9ccff]">
                      {t('header.account.premiumSubtitle')}
                    </span>
                  </span>
                  <ChevronRight size={18} className="text-white/80 dark:text-[#d8ccff]" />
                </button>
              )}

              <button
                type="button"
                className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-semibold text-[#1f2a44] transition hover:bg-[#fff0f0] hover:text-[#d14343] dark:text-[#eef4ff] dark:hover:bg-[#3a1822] dark:hover:text-[#ff9aac]"
                onClick={handleLogout}
                role="menuitem"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#fff3f3] text-[#e25353] dark:bg-[#3a1822] dark:text-[#ff9aac]">
                  <LogOut size={20} />
                </span>
                <span className="flex-1">{t('common.logout')}</span>
                <ChevronRight size={18} className="text-[#d4a0a0] dark:text-[#b97986]" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderDefaultActions = () => {
    if (defaultActionsMode === 'assistant-only') {
      return renderAssistantAction(false);
    }
    return renderFullDefaultActions();
  };

  return (
    <>
      <header
        className={`sticky top-0 ${headerZClass} w-full border-b border-[#ececf5] bg-[rgba(255,255,255,0.92)] shadow-[0_2px_20px_rgba(120,120,160,0.06)] backdrop-blur-[10px] dark:border-[#2b3859] dark:bg-[rgba(20,24,33,0.9)]`}
      >
        <div className="mx-auto grid h-[var(--ck-header-h)] w-full max-w-[1400px] grid-cols-[auto_1fr_auto] items-center gap-6 px-8 max-[1280px]:px-6 max-[960px]:gap-4 max-[960px]:px-4">
          <div className="min-w-0 flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex shrink-0 items-center gap-2"
              aria-label={t('header.brandHomeAria')}
            >
              <img src={logoCooKink} alt="CooKink" className="h-12 w-auto object-contain sm:h-14" />
              <span className="select-none text-[30px] font-['Dancing_Script'] font-bold leading-none sm:text-[36px]">
                <span className="text-[#3b3146] dark:text-[#eaeef7]">CooK</span>
                <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
                  ink
                </span>
              </span>
            </button>

            <nav className="ml-2 hidden items-center gap-4 lg:flex">
              <NavLink
                to="/"
                className="mr-1 text-[16px] font-medium text-neutral-500 transition-colors hover:text-neutral-900 dark:text-[#9aa8c5] dark:hover:text-[#d8e4ff]"
              >
                {t('header.nav.home')}
              </NavLink>
              {isAuthenticated ? (
                <NavLink
                  to={myProfilePath}
                  className="text-[16px] font-medium text-neutral-500 transition-colors hover:text-neutral-900 dark:text-[#9aa8c5] dark:hover:text-[#d8e4ff]"
                >
                  {t('header.nav.myProfile')}
                </NavLink>
              ) : null}
              {!isPremium && (
                <NavLink
                  to="/premium"
                  className="group relative inline-flex items-center justify-center overflow-hidden rounded-full p-[2px] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_20px_rgba(199,125,255,0.4)] active:scale-[0.97] active:duration-150 dark:hover:shadow-[0_0_20px_rgba(199,125,255,0.2)]"
                >
                  {/* Spinning Gradient Border */}
                  <div className="absolute inset-[-1000%] animate-[spin_4s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF7AC8_0%,#C77DFF_25%,#8B7CFF_50%,#C77DFF_75%,#FF7AC8_100%)]" />

                  {/* Inner Content Container */}
                  <div className="relative flex h-full w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-[6px] transition-all duration-300 group-hover:bg-transparent dark:bg-[#0f1a30] dark:group-hover:bg-transparent">
                    <Crown
                      size={16}
                      className="text-[#C77DFF] transition-all duration-300 group-hover:-rotate-12 group-hover:scale-110 group-hover:text-white group-hover:drop-shadow-sm"
                    />
                    <span className="bg-gradient-to-r from-[#8B7CFF] to-[#FF7AC8] bg-clip-text text-[15px] font-bold text-transparent transition-all duration-300 group-hover:text-white group-hover:drop-shadow-md">
                      {t('header.nav.premium')}
                    </span>
                  </div>
                </NavLink>
              )}
            </nav>
          </div>

          <div className="min-w-0 px-2">
            {!config.hideSearch && (
              <div className="flex min-w-0 justify-center">
                <div
                  ref={centerSearchRef}
                  onClick={handleSearchActivate}
                  className={`flex h-12 min-w-0 items-center rounded-full transition-all duration-300 ease-out ${
                    isSearchActive
                      ? 'w-full max-w-[560px] border border-indigo-300/70 bg-white px-5 shadow-[0_0_22px_rgba(99,102,241,0.24)] ring-1 ring-indigo-300/80 dark:border-[#5b6a96] dark:bg-[#121c30] dark:shadow-[0_0_24px_rgba(59,130,246,0.22)] dark:ring-[#7c8cff]/45'
                      : 'w-[280px] max-w-full border border-transparent bg-transparent px-3'
                  }`}
                >
                  <Search
                    className={`h-5 w-5 shrink-0 text-slate-600 transition-all duration-300 ease-out dark:text-slate-400 ${
                      isSearchActive ? 'translate-x-0 opacity-100' : 'translate-x-0.5 opacity-90'
                    }`}
                  />

                  <span
                    className={`ml-3 overflow-hidden whitespace-nowrap text-[17px] text-slate-500 transition-all duration-300 ease-out dark:text-slate-400 ${
                      isSearchActive
                        ? 'pointer-events-none w-0 -translate-x-1 opacity-0'
                        : 'w-auto translate-x-0 opacity-100'
                    }`}
                  >
                    {t('header.searchPlaceholder')}
                  </span>

                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchValue}
                    onChange={(event) => setSearchValue(event.target.value)}
                    onFocus={() => setIsSearchOpen(true)}
                    onBlur={() => {
                      if (!searchValue.trim()) setIsSearchOpen(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleHeaderSearch();
                      }
                    }}
                    placeholder={t('header.searchPlaceholder')}
                    className={`min-w-0 bg-transparent text-[17px] text-slate-800 placeholder:text-slate-500 outline-none transition-all duration-300 ease-out dark:text-slate-100 dark:placeholder:text-slate-500 ${
                      isSearchActive ? 'ml-3 w-full opacity-100' : 'w-0 opacity-0'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            {showDefaultActions ? renderDefaultActions() : null}
            {config.actions ? (
              <div
                className={`${showDefaultActions ? 'ml-2 sm:ml-3' : ''} flex items-center gap-2`}
              >
                {config.actions}
              </div>
            ) : null}
            {config.showAvatar && renderUserAvatarMenu()}
          </div>
        </div>
      </header>

      <CreatePostModal
        open={isCreatePostOpen}
        onClose={() => setIsCreatePostOpen(false)}
        currentUser={user}
        initialIntent={createPostIntent}
      />
      <MealPlanModal
        open={isMealPlanModalOpen}
        onClose={() => setIsMealPlanModalOpen(false)}
      />
    </>
  );
};

export default AppHeader;
