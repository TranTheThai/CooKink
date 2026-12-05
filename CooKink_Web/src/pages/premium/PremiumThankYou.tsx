import React from 'react';
import { Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const PremiumThankYou: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section className="mx-auto w-full max-w-[800px] pb-12 pt-8">
      <div className="relative overflow-hidden rounded-[24px] border border-[#f3e8ff] bg-gradient-to-b from-[#faf5ff] to-white p-8 text-center shadow-sm dark:border-[#3b2c6e]/40 dark:from-[#1e153b]/40 dark:to-[#0f172a]/40">
        {/* Subtle background decoration */}
        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#e9d5ff] opacity-40 blur-2xl dark:bg-[#6d28d9] dark:opacity-20" />
        <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#bfdbfe] opacity-30 blur-2xl dark:bg-[#2563eb] dark:opacity-10" />

        <div className="relative z-10">
          <div className="mb-4 flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-500 shadow-inner dark:bg-rose-950/40 dark:text-rose-400">
              <Heart size={20} className="fill-current" />
            </div>
          </div>
          <p className="font-serif text-[18px] italic leading-relaxed text-[#4c1d95]/80 dark:text-slate-300 sm:text-[20px]">
            {t('premium.thankYou.message', '"Cảm ơn bạn đã đồng hành và ủng hộ CooKink. Sự ủng hộ của bạn giúp chúng tôi duy trì và phát triển cộng đồng nấu ăn tuyệt vời này."')}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <div className="h-px w-12 bg-slate-200 dark:bg-slate-700" />
            <p className="text-[13px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              {t('premium.thankYou.signature', 'Đội ngũ CooKink')}
            </p>
            <div className="h-px w-12 bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default PremiumThankYou;
