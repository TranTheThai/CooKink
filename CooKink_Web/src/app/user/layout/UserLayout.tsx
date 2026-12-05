import React from 'react';
import { Outlet, useLocation, useMatches } from 'react-router-dom';
import FloatingAIChatWidget from '../../../components/ai/FloatingAIChatWidget';
import AppFooter from '../../../components/layout/AppFooter';
import AppHeader from '../../../components/layout/AppHeader';
import backgroundImage from '../../../assets/background/backgroundImage.png';
import backgroundImageDark from '../../../assets/background/backgroundImage_dark.png';
import { useTheme } from '../../../context/ThemeContext';

const UserLayout: React.FC = () => {
  const location = useLocation();
  const matches = useMatches();
  const { isDark } = useTheme();
  const isPostDetailPage = location.pathname.startsWith('/post/');
  const isEditProfilePage = location.pathname === '/personal';
  const isPremiumPage = location.pathname.startsWith('/premium');
  const isMessagesPage = location.pathname.startsWith('/messages');
  const isStandalonePage = matches.some((match) =>
    Boolean((match.handle as { standalone?: boolean } | undefined)?.standalone),
  );

  if (isStandalonePage) {
    return (
      <div className="relative flex min-h-[100dvh] max-w-full flex-col">
        <main className="relative z-10 min-h-0 flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div
      className={`relative flex max-w-full flex-col ${isPostDetailPage ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
        }`}
    >
      {isPremiumPage ? (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            src={isDark ? backgroundImageDark : backgroundImage}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[rgba(248,250,252,0.64)] dark:bg-[rgba(15,23,42,0.64)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.18)_38%,rgba(248,250,252,0.70)_100%)] dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.08)_0%,rgba(15,23,42,0.18)_38%,rgba(15,23,42,0.70)_100%)]" />
          <div className="absolute left-[-6rem] top-[-8rem] h-72 w-72 rounded-full bg-violet-300/10 blur-3xl dark:bg-violet-900/20" />
          <div className="absolute right-[-5rem] top-[6rem] h-80 w-80 rounded-full bg-blue-300/10 blur-3xl dark:bg-blue-900/20" />
          <div className="absolute bottom-[-9rem] left-[38%] h-96 w-96 rounded-full bg-indigo-200/10 blur-3xl dark:bg-indigo-900/20" />
        </div>
      ) : null}
      <AppHeader />
      <main
        className={`relative z-10 min-h-0 flex max-w-full flex-1 flex-col ${isPostDetailPage || isMessagesPage ? 'overflow-hidden' : 'overflow-visible'
          }`}
      >
        <div
          className={`mx-auto w-full ${isPostDetailPage || isMessagesPage
            ? 'flex min-h-0 flex-1 flex-col overflow-hidden px-0'
            : 'max-w-[1400px] px-4 py-6 sm:px-6'
            }`}
        >
          {isPostDetailPage || isMessagesPage ? (
            <div className="min-h-0 flex-1 overflow-hidden">
              <Outlet />
            </div>
          ) : (
            <Outlet />
          )}
        </div>
        {isPostDetailPage || isMessagesPage ? null : <AppFooter />}
      </main>
      {isPostDetailPage || isEditProfilePage || isPremiumPage || isMessagesPage ? null : (
        <FloatingAIChatWidget />
      )}
    </div>
  );
};

export default UserLayout;
