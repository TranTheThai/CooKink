import React from 'react';
import {
  Bell,
  ChevronRight,
  CircleHelp,
  Info,
  Lock,
  Moon,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { toDisplayUsername } from '../../services/userService';
import UserAvatar from '../../components/ui/UserAvatar';
import { getProfilePath } from '../../utils/profilePath';
import BackButton from '../../components/navigation/BackButton';

type SettingsRowProps = {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  danger?: boolean;
  trailing?: React.ReactNode;
};

const SettingsRow: React.FC<SettingsRowProps> = ({ icon, label, onClick, danger, trailing }) => {
  const toneClass = danger ? 'text-red-500 dark:text-red-300' : 'text-ink';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 border-b border-line/80 py-4 text-left transition hover:opacity-85 ${toneClass}`}
    >
      <span className="flex items-center gap-3">
        <span className={danger ? 'text-red-500 dark:text-red-300' : 'text-muted'}>{icon}</span>
        <span className="text-[15px] font-medium">{label}</span>
      </span>
      {trailing ?? <ChevronRight size={18} className="text-muted" />}
    </button>
  );
};

export default function SettingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark, theme, setTheme } = useTheme();
  const { info, warning } = useToast();

  const displayName = user?.displayName || user?.name || t('profile.defaultName');
  const displayUsername = toDisplayUsername(user?.username, user?.uid || user?.id);
  const avatarUrl = user?.avatarUrl || user?.avatar || '';
  const myProfilePath = getProfilePath(user, '/404');

  const showComingSoon = (feature: string) => {
    info({
      title: t('settings.comingSoonTitle'),
      message: t('settings.comingSoonMessage', { feature }),
      duration: 2600,
    });
  };

  const darkModeSwitch = (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex items-center gap-1 rounded-lg p-1 border border-line bg-surface"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${theme === 'light' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-ink'}`}
      >
        {t('settings.light', 'Sáng')}
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${theme === 'dark' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-ink'}`}
      >
        {t('settings.dark', 'Tối')}
      </button>
      <button
        type="button"
        onClick={() => setTheme('system')}
        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${theme === 'system' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-ink'}`}
      >
        {t('settings.system', 'Tự động')}
      </button>
    </div>
  );

  const premiumTrailing = user?.premium?.isActive ? (
    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
      {t('settings.premiumActive')}
    </span>
  ) : (
    <span className="rounded-full bg-[rgba(47,106,246,0.12)] px-3 py-1 text-xs font-bold text-[#2f6af6]">
      {t('settings.premiumUpgrade')}
    </span>
  );

  return (
    <div className="grid gap-6">
      <BackButton fallbackTo="/" />
      <button
        type="button"
        onClick={() => navigate(myProfilePath)}
        className="flex w-full items-center gap-4 rounded-[20px] border border-line bg-surface p-5 text-left shadow-app transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_rgba(28,40,70,0.12)] md:p-6"
      >
        <UserAvatar
          src={avatarUrl}
          name={(user?.id || user?.uid) ? `${displayName}|${user?.id || user?.uid}` : displayName}
          size="xl"
          className="border border-line"
          isPremium={user?.premium?.isActive}
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[24px] leading-[1.2] md:text-[32px]">{displayName}</h2>
          <p className="mt-1 truncate text-[15px] text-muted md:text-[18px]">{displayUsername}</p>
        </div>
        <ChevronRight size={24} className="text-muted" />
      </button>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[20px] border border-line bg-surface px-5 py-4 shadow-app md:px-6">
          <h3 className="pb-1 text-[16px]">{t('settings.otherSettings')}</h3>
          <SettingsRow
            icon={<UserRound size={20} />}
            label={t('settings.profileDetails')}
            onClick={() => navigate(myProfilePath)}
          />
          <SettingsRow
            icon={<Lock size={20} />}
            label={t('settings.password')}
            onClick={() => showComingSoon(t('settings.password'))}
          />
          <SettingsRow
            icon={<Sparkles size={20} />}
            label={t('settings.premium')}
            onClick={() => navigate('/premium')}
            trailing={premiumTrailing}
          />
          <SettingsRow
            icon={<Bell size={20} />}
            label={t('settings.notifications')}
            onClick={() => showComingSoon(t('settings.notifications'))}
          />
          <SettingsRow
            icon={<Moon size={20} />}
            label={t('settings.darkMode')}
            trailing={darkModeSwitch}
          />
        </section>

        <section className="rounded-[20px] border border-line bg-surface px-5 py-4 shadow-app md:px-6">
          <h3 className="pb-1 text-[16px]">{t('settings.supportAndAccount')}</h3>
          <SettingsRow
            icon={<Info size={20} />}
            label={t('settings.aboutApplication')}
            onClick={() => showComingSoon(t('settings.aboutApplication'))}
          />
          <SettingsRow
            icon={<CircleHelp size={20} />}
            label={t('settings.helpFaq')}
            onClick={() => showComingSoon(t('settings.helpFaq'))}
          />
          <SettingsRow
            icon={<Trash2 size={20} />}
            label={t('settings.deactivateAccount')}
            danger
            onClick={() =>
              warning({
                title: t('settings.deactivateAccount'),
                message: t('settings.deactivateWarning'),
                duration: 2800,
              })
            }
          />
          <div className="border-b border-transparent py-2" />
        </section>
      </div>
    </div>
  );
}
