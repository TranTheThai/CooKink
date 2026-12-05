import React from 'react';
import { Crown, Sparkles, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import crownCutleryImg from '../../assets/crownPremium.png';

const PremiumActiveIntro: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();

  const userName = user?.name || user?.username || t('premium.active.userFallback', 'bạn');

  return (
    <section className="group relative mx-auto w-full max-w-[1140px] overflow-hidden rounded-[34px] border border-[#d8b4fe] bg-gradient-to-b from-[#faf5ff] via-[#f3e8ff] to-[#eff6ff] p-[2px] shadow-[0_20px_50px_rgba(109,89,232,0.25)] dark:border-[#382b6b]/40 dark:from-[#2a1b4d] dark:via-[#1f1640] dark:to-[#161033] dark:shadow-[0_20px_40px_rgba(2,6,23,0.8)]">
      {/* Animated glowing border effect */}
      <div className="absolute inset-0 z-0 bg-[conic-gradient(from_0deg,transparent_0_340deg,#9333ea_360deg)] opacity-60 transition-transform duration-[3000ms] group-hover:rotate-180 dark:bg-[conic-gradient(from_0deg,transparent_0_340deg,white_360deg)] dark:opacity-20" />

      <div className="relative z-[2] flex h-full flex-col justify-between rounded-[32px] bg-gradient-to-br from-white/95 to-[#f5f3ff]/95 p-8 backdrop-blur-2xl dark:from-[#1e153b] dark:to-[#120b29] sm:p-12 lg:p-16">
        {/* Background decorative elements */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#9333ea] opacity-25 blur-[60px] dark:bg-[#7c3aed] dark:opacity-20" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-[#3b82f6] opacity-20 blur-[60px] dark:bg-[#3b82f6] dark:opacity-15" />

        <div className="relative flex flex-col items-center justify-center text-center">
          <div className="mb-4 inline-flex animate-bounce items-center justify-center">
            <img
              src={crownCutleryImg}
              alt="Premium Crown"
              className="h-[80px] w-[80px] object-contain mix-blend-multiply"
              style={{ WebkitMaskImage: 'radial-gradient(circle, black 70%, transparent 100%)' }}
            />
          </div>

          <div className="mb-6 inline-flex items-center justify-center rounded-full border border-[#a855f7]/30 bg-gradient-to-r from-[#a855f7]/15 to-[#3b82f6]/10 px-4 py-1.5 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
            <Crown size={20} className="-rotate-12 bottom-1 mr-2 text-[#cd8cff]" />
            <span className="bg-gradient-to-r from-[#6d59e8] to-[#cd8cff] bg-clip-text text-[14px] font-bold uppercase tracking-wider text-transparent  dark:from-[#a89bfd] dark:via-[#8b5cf6] dark:to-[#d988e7]">
              {t('premium.active.badge', 'Premium Member')}
            </span>
          </div>

          <h1 className="max-w-[24ch] text-[32px] font-black leading-[1.1] tracking-[-0.02em] text-[#2e1065] dark:text-white sm:text-[40px] lg:text-[48px]">
            {t('premium.active.titlePrefix', 'Chào')}{' '}
            <span className="inline-block bg-gradient-to-r from-[#6d59e8] via-[#8b5cf6] to-[#cd8cff] bg-clip-text text-transparent dark:from-[#8dd3f6] dark:via-[#8b5cf6] dark:to-[#d988e7]">
              {userName}
            </span>
            {t('premium.active.titleSuffix', ', bạn đang tận hưởng đặc quyền của CooKink Premium')}
          </h1>

          <p className="mt-5 max-w-[600px] text-[16px] leading-relaxed text-[#4c1d95]/80 dark:text-slate-300 sm:text-[18px]">
            {t(
              'premium.active.description',
              'Cảm ơn bạn đã đồng hành cùng CooKink. Hãy tiếp tục khám phá công thức không giới hạn, tận hưởng không gian không quảng cáo và bộ sưu tập độc quyền dành riêng cho bạn!',
            )}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#6d59e8]/10 to-[#cd8cff]/10 px-5 py-2 text-[14px] font-bold text-[#4338ca] dark:from-[#ffd97d]/10 dark:to-[#ffb347]/10 dark:text-[#cd8cff]">
              <Star size={16} className="text-[#cd8cff]" />
              {t('premium.active.status', 'Đang kích hoạt')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PremiumActiveIntro;
