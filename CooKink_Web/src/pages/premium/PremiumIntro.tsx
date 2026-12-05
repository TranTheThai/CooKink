import React from 'react';
import { BadgeCheck, Check, Crown, FolderOpen, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type IntroChip = {
  label: string;
  icon: React.ElementType;
  className: string;
};

const PremiumIntro: React.FC = () => {
  const { t } = useTranslation();
  const introChips: IntroChip[] = [
    {
      label: t('premium.intro.chips.ai'),
      icon: Sparkles,
      className: 'border-[#ddd6fe] bg-[#f5f3ff] text-[#5b21b6] dark:border-[#5b21b6]/50 dark:bg-[#4c1d95]/30 dark:text-[#c4b5fd]',
    },
    {
      label: t('premium.intro.chips.collections'),
      icon: FolderOpen,
      className: 'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] dark:border-[#1d4ed8]/50 dark:bg-[#1e3a8a]/30 dark:text-[#93c5fd]',
    },
    {
      label: t('premium.intro.chips.noAds'),
      icon: BadgeCheck,
      className: 'border-[#c7d2fe] bg-white/80 text-[#0f172a] dark:border-[#4f46e5]/50 dark:bg-[#312e81]/40 dark:text-[#c7d2fe]',
    },
  ];
  const premiumPreviewItems = [
    { label: t('premium.intro.preview.aiTitle'), icon: Sparkles },
    { label: t('premium.intro.preview.collectionsTitle'), icon: FolderOpen },
    { label: t('premium.intro.preview.noAdsTitle'), icon: BadgeCheck },
  ];
  return (
    <section className="mx-auto w-full max-w-[1140px] overflow-hidden rounded-[34px] border border-[#ddd6fe]/80 bg-[linear-gradient(135deg,#eef2ff_0%,#f8fafc_48%,#dbeafe_100%)] shadow-[0_18px_50px_rgba(79,70,229,0.08)] dark:border-[#4c1d95]/40 dark:bg-[linear-gradient(135deg,#1e1b4b_0%,#0f172a_48%,#172554_100%)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.4)]">
      <div className="relative">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute right-[-3rem] top-[-3rem] h-40 w-40 rounded-full bg-violet-300/20 blur-3xl" />
          <div className="absolute left-[-2rem] bottom-[-2rem] h-36 w-36 rounded-full bg-blue-300/20 blur-3xl" />
        </div>

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] lg:items-center lg:p-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#c4b5fd]/70 bg-white/80 px-3.5 py-1.5 text-[13px] font-bold text-[#5b21b6] shadow-sm dark:border-[#7c3aed]/50 dark:bg-[#2e1065]/60 dark:text-[#ddd6fe]">
              <Crown size={15} />
              {t('premium.intro.badge')}
            </div>

            <h1 className="mt-5 max-w-[15ch] text-[30px] font-black leading-[1.08] tracking-[-0.03em] text-[#11103A] dark:text-white sm:text-[36px] lg:text-[44px]">
              {t('premium.intro.title')}
            </h1>

            <p className="mt-4 max-w-[640px] text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[16px]">
              {t('premium.intro.description')}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              {introChips.map((chip) => {
                const Icon = chip.icon;

                return (
                  <span
                    key={chip.label}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold ${chip.className}`}
                  >
                    <Icon size={14} />
                    {chip.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 -z-10 rounded-[28px] bg-gradient-to-br from-violet-400/20 via-white/0 to-blue-400/20 blur-2xl" />
            <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-[28px] border border-white/80 bg-white/80 p-5 shadow-[0_18px_42px_rgba(79,70,229,0.1)] backdrop-blur-md dark:border-white/10 dark:bg-[#1e153b]/80 dark:shadow-[0_18px_42px_rgba(0,0,0,0.4)] sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[14px] font-bold text-[#11103A] dark:text-white">{t('premium.intro.preview.title')}</p>
                  <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">{t('premium.intro.preview.subtitle')}</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#ede9fe] px-2.5 py-1 text-[12px] font-bold text-[#5b21b6] dark:bg-[#4c1d95]/40 dark:text-[#c4b5fd]">
                  {t('premium.intro.preview.newBadge')}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {premiumPreviewItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-700/50 dark:bg-[#0f172a]/60"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#7c3aed] via-[#4f46e5] to-[#2563eb] text-white shadow-[0_10px_18px_rgba(79,70,229,0.18)] dark:shadow-[0_10px_18px_rgba(79,70,229,0.3)]">
                        <Icon size={16} />
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-[#11103A] dark:text-white">{item.label}</p>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400">{t('premium.intro.preview.itemSubtitle')}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 rounded-2xl border border-[#e0e7ff] bg-[linear-gradient(135deg,rgba(124,58,237,0.08),rgba(37,99,235,0.08))] px-4 py-3 dark:border-[#4f46e5]/30 dark:bg-[linear-gradient(135deg,rgba(124,58,237,0.15),rgba(37,99,235,0.15))]">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#334155] dark:text-slate-300">
                  <Check size={14} className="text-[#4f46e5] dark:text-[#818cf8]" />
                  {t('premium.intro.optimized')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PremiumIntro;
