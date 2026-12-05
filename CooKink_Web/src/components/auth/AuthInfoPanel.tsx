import React from 'react';
import { BookOpenCheck, ChefHat, Heart, Search, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import logoCooKink from '../../assets/logoCooKink.png';

type Feature = {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
};

const AuthInfoPanel: React.FC = () => {
  const { t } = useTranslation();
  const features: Feature[] = [
    {
      id: 'personal-recipes',
      title: t('auth.panel.features.recipes.title'),
      description: t('auth.panel.features.recipes.subtitle'),
      icon: <BookOpenCheck size={20} />,
    },
    {
      id: 'community-sharing',
      title: t('auth.panel.features.community.title'),
      description: t('auth.panel.features.community.subtitle'),
      icon: <UsersRound size={20} />,
    },
    {
      id: 'daily-discovery',
      title: t('auth.info.discoveryTitle'),
      description: t('auth.info.discoveryDescription'),
      icon: <Search size={20} />,
    },
    {
      id: 'favorites-follow',
      title: t('auth.info.followTitle'),
      description: t('auth.info.followDescription'),
      icon: <Heart size={20} />,
    },
  ];

  return (
    <aside className="relative hidden overflow-hidden md:flex md:flex-col justify-center px-8 py-10 lg:px-12 bg-white dark:bg-[#1E1E2E]">
      {/* Soft abstract Dreamy CSS Mesh Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#E0E7FF] via-[#F3E8FF] to-[#E0F2FE] dark:from-[#0F172A] dark:via-[#1E1B4B] dark:to-[#0F172A]" />
      <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-[#8B5CF6]/30 blur-[80px]" />
      <div className="absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-[#3B82F6]/30 blur-[80px]" />
      <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EC4899]/20 blur-[80px]" />

      {/* Content wrapper with Glassmorphism */}
      <div className="relative z-10 rounded-[32px] border border-white/60 bg-white/40 p-8 shadow-[0_8px_32px_rgba(31,38,135,0.05)] backdrop-blur-xl dark:border-white/10 dark:bg-black/30 dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
        <div className="inline-flex items-center gap-3">
          <img src={logoCooKink} alt="CooKink" className="h-12 w-auto object-contain sm:h-20" />
          <span className="select-none text-[30px] font-['Dancing_Script'] font-bold leading-none sm:text-[56px]">
            <span className="text-[#3b3146] dark:text-[#eaeef7]">CooK</span>
            <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
              ink
            </span>
          </span>
        </div>

        <p className="mt-5 text-[28px] font-bold leading-[1.25] text-[#1E1B4B] dark:text-white">
          {t('auth.info.headline')}
        </p>
        <p className="mt-3 text-[16px] leading-[1.6] text-[#4338CA] dark:text-indigo-200">
          {t('auth.panel.description')}
        </p>

        <div className="mt-8 grid gap-6">
          {features.map((feature) => (
            <article key={feature.id} className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-indigo-200/50 bg-indigo-50/50 text-[#4F46E5] shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-indigo-300">
                {feature.icon}
              </span>
              <div>
                <h3 className="text-[20px] font-bold leading-[1.2] text-[#1E1B4B] dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-1 text-[15px] leading-[1.5] text-[#4338CA] dark:text-indigo-200">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default AuthInfoPanel;
