import React, { useCallback, useEffect } from 'react';
import { X } from 'lucide-react';
import { type Location as RouterLocation, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthPage from './AuthPage';

type AuthModalProps = {
  mode: 'signin' | 'signup';
};

type AuthRouteState = {
  backgroundLocation?: RouterLocation;
  from?: RouterLocation;
};

const toPath = (location: RouterLocation) =>
  `${location.pathname}${location.search}${location.hash}`;

const AuthModal: React.FC<AuthModalProps> = ({ mode }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as AuthRouteState | null) ?? null;
  const fallbackPath = state?.backgroundLocation ? toPath(state.backgroundLocation) : '/';

  const closeModal = useCallback(() => {
    navigate(fallbackPath, { replace: true });
  }, [fallbackPath, navigate]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };

    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('keydown', onEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeModal]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgba(15,23,42,0.5)] px-3 py-4 backdrop-blur-md sm:px-5 sm:py-6"
      onMouseDown={closeModal}
      role="presentation"
    >
      <div
        className="relative w-full max-w-[1220px]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'signin' ? t('auth.panel.tabs.signIn') : t('auth.panel.tabs.signUp')}
      >
        <button
          className="absolute right-8 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] shadow-[0_8px_20px_rgba(17,24,39,0.08)] transition hover:text-[#7C4DFF] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:shadow-none dark:hover:text-[#A78BFA]"
          type="button"
          onClick={closeModal}
          aria-label={t('common.close')}
        >
          <X size={18} />
        </button>
        <AuthPage initialMode={mode} />
      </div>
    </div>
  );
};

export default AuthModal;
