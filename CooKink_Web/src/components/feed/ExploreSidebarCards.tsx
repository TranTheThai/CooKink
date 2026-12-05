import React from 'react';
import { Check, ChefHat, Crown, Download, Star, TrendingUp, Sparkles, Smartphone, Hash, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function CooKinkPremiumCard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPremium = user?.premium?.isActive;
  const [includeIngredients, setIncludeIngredients] = React.useState('');
  const [excludeIngredients, setExcludeIngredients] = React.useState('');

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (includeIngredients.trim()) params.append('includeIngredients', includeIngredients.trim());
    if (excludeIngredients.trim()) params.append('excludeIngredients', excludeIngredients.trim());
    navigate(`/search?${params.toString()}`);
  };

  if (isPremium) {
    return (
      <section className="group relative overflow-hidden rounded-[24px] border border-[#d8b4fe] bg-gradient-to-b from-[#faf5ff] via-[#f3e8ff] to-[#eff6ff] p-[2px] shadow-[0_20px_50px_rgba(109,89,232,0.25)] transition-transform duration-300 dark:border-[#382b6b]/40 dark:from-[#2a1b4d] dark:via-[#1f1640] dark:to-[#161033] dark:shadow-[0_20px_40px_rgba(2,6,23,0.8)]">
        <div className="absolute inset-0 z-0 bg-[conic-gradient(from_0deg,transparent_0_340deg,#9333ea_360deg)] opacity-60 transition-transform duration-[3000ms] group-hover:rotate-180 dark:bg-[conic-gradient(from_0deg,transparent_0_340deg,white_360deg)] dark:opacity-20" />

        <div className="relative z-[2] flex h-full flex-col justify-between rounded-[22px] bg-gradient-to-br from-white/95 to-[#f5f3ff]/95 p-6 backdrop-blur-2xl dark:from-[#1e153b] dark:to-[#120b29]">
          <div className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full bg-[#9333ea] opacity-25 blur-[50px] dark:bg-[#7c3aed] dark:opacity-20" />
          <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-[#3b82f6] opacity-20 blur-[50px] dark:bg-[#3b82f6] dark:opacity-15" />

          <div className="relative z-10">
            <div className="mb-4 inline-flex items-center justify-center rounded-full border border-[#a855f7]/30 bg-gradient-to-r from-[#a855f7]/15 to-[#3b82f6]/10 px-3 py-1.5 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
              <Sparkles size={14} className="mr-1.5 text-[#9333ea] dark:text-[#f59e0b]" />
              <span className="bg-gradient-to-r from-[#6d59e8] to-[#cd8cff] bg-clip-text text-[12px] font-bold tracking-wider text-transparent uppercase dark:from-[#ffd97d] dark:to-[#ffb347]">
                CooKink Premium
              </span>
            </div>

            <h3 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#2e1065] dark:text-white flex items-center gap-2">
              Bộ lọc Premium nâng cao
            </h3>
            
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-[#4c1d95] dark:text-[#a5b4fc] mb-1.5">
                  Tìm kiếm công thức với những nguyên liệu
                </label>
                <input
                  type="text"
                  placeholder="ví dụ: thịt gà, nấm..."
                  value={includeIngredients}
                  onChange={(e) => setIncludeIngredients(e.target.value)}
                  className="w-full rounded-[12px] border border-[#d8b4fe]/50 bg-white/50 px-4 py-2.5 text-[14px] text-[#2e1065] placeholder-[#8b5cf6]/50 outline-none focus:border-[#8b5cf6] focus:ring-2 focus:ring-[#8b5cf6]/20 dark:border-[#382b6b] dark:bg-[#120b29]/50 dark:text-white dark:placeholder-[#6366f1]/50 dark:focus:border-[#6366f1] dark:focus:ring-[#6366f1]/20 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-[13px] font-semibold text-[#4c1d95] dark:text-[#a5b4fc] mb-1.5">
                  ngoại trừ nguyên liệu
                </label>
                <input
                  type="text"
                  placeholder="ví dụ: hành, tỏi..."
                  value={excludeIngredients}
                  onChange={(e) => setExcludeIngredients(e.target.value)}
                  className="w-full rounded-[12px] border border-[#d8b4fe]/50 bg-white/50 px-4 py-2.5 text-[14px] text-[#2e1065] placeholder-[#8b5cf6]/50 outline-none focus:border-[#8b5cf6] focus:ring-2 focus:ring-[#8b5cf6]/20 dark:border-[#382b6b] dark:bg-[#120b29]/50 dark:text-white dark:placeholder-[#6366f1]/50 dark:focus:border-[#6366f1] dark:focus:ring-[#6366f1]/20 transition-all"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSearch}
            className="relative z-10 mt-6 group/btn inline-flex h-12 w-full items-center justify-center overflow-hidden rounded-[14px] bg-gradient-to-r from-[#6d59e8] via-[#8b5cf6] to-[#cd8cff] font-bold text-white shadow-[0_10px_25px_rgba(109,89,232,0.4)] transition-all hover:-translate-y-0.5 hover:shadow-[0_15px_30px_rgba(109,89,232,0.5)] active:scale-[0.98] dark:from-[#7c3aed] dark:to-[#4f46e5] dark:shadow-[0_0_20px_rgba(124,58,237,0.3)] dark:hover:shadow-[0_0_25px_rgba(124,58,237,0.5)]"
          >
            <span className="relative z-20 flex items-center gap-2">
              <Search size={18} className="text-white transition-transform duration-300 group-hover/btn:scale-110 dark:text-[#ffd97d]" />
              Lọc công thức
            </span>
            <div className="absolute inset-0 z-0 bg-gradient-to-r from-[#5b46d6] via-[#7c3aed] to-[#b86df5] opacity-0 transition-opacity duration-300 group-hover/btn:opacity-100 dark:from-[#6d28d9] dark:to-[#4338ca]" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="group relative overflow-hidden rounded-[24px] border border-[#d8b4fe] bg-gradient-to-b from-[#faf5ff] via-[#f3e8ff] to-[#eff6ff] p-[2px] shadow-[0_20px_50px_rgba(109,89,232,0.25)] transition-transform duration-300 hover:-translate-y-1 dark:border-[#382b6b]/40 dark:from-[#2a1b4d] dark:via-[#1f1640] dark:to-[#161033] dark:shadow-[0_20px_40px_rgba(2,6,23,0.8)]">
      {/* Animated glowing border effect */}
      <div className="absolute inset-0 z-0 bg-[conic-gradient(from_0deg,transparent_0_340deg,#9333ea_360deg)] opacity-60 transition-transform duration-[3000ms] group-hover:rotate-180 dark:bg-[conic-gradient(from_0deg,transparent_0_340deg,white_360deg)] dark:opacity-20" />

      <div className="relative z-[2] flex h-full flex-col justify-between rounded-[22px] bg-gradient-to-br from-white/95 to-[#f5f3ff]/95 p-6 backdrop-blur-2xl dark:from-[#1e153b] dark:to-[#120b29]">
        {/* Background decorative elements */}
        <div className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full bg-[#9333ea] opacity-25 blur-[50px] dark:bg-[#7c3aed] dark:opacity-20" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-[#3b82f6] opacity-20 blur-[50px] dark:bg-[#3b82f6] dark:opacity-15" />

        <div className="relative">
          <div className="mb-4 inline-flex items-center justify-center rounded-full border border-[#a855f7]/30 bg-gradient-to-r from-[#a855f7]/15 to-[#3b82f6]/10 px-3 py-1.5 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
            <Sparkles size={14} className="mr-1.5 text-[#9333ea] dark:text-[#f59e0b]" />
            <span className="bg-gradient-to-r from-[#6d59e8] to-[#cd8cff] bg-clip-text text-[12px] font-bold tracking-wider text-transparent uppercase dark:from-[#ffd97d] dark:to-[#ffb347]">
              CooKink Premium
            </span>
          </div>

          <h3 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#2e1065] dark:text-white">
            {t('feed.sidebar.premiumTitle')}
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#4c1d95]/80 dark:text-slate-400">
            {t('feed.sidebar.premiumSubtitle')}
          </p>

          <ul className="mt-5 space-y-3 text-[14px] font-medium text-[#4338ca] dark:text-slate-300">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d59e8] to-[#cd8cff] shadow-sm dark:from-[#7c3aed] dark:to-[#4f46e5]">
                <Check size={12} className="text-white" strokeWidth={3} />
              </span>
              <span>{t('feed.sidebar.premiumFeatures.unlimitedSaves')}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d59e8] to-[#cd8cff] shadow-sm dark:from-[#7c3aed] dark:to-[#4f46e5]">
                <Check size={12} className="text-white" strokeWidth={3} />
              </span>
              <span>{t('feed.sidebar.premiumFeatures.smartSuggestions')}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d59e8] to-[#cd8cff] shadow-sm dark:from-[#7c3aed] dark:to-[#4f46e5]">
                <Check size={12} className="text-white" strokeWidth={3} />
              </span>
              <span>{t('feed.sidebar.premiumFeatures.noAds')}</span>
            </li>
          </ul>
        </div>

        <button
          type="button"
          onClick={() => navigate('/premium')}
          className="mt-6 group/btn relative inline-flex h-12 w-full items-center justify-center overflow-hidden rounded-[14px] bg-gradient-to-r from-[#6d59e8] via-[#8b5cf6] to-[#cd8cff] font-bold text-white shadow-[0_10px_25px_rgba(109,89,232,0.4)] transition-all hover:-translate-y-0.5 hover:shadow-[0_15px_30px_rgba(109,89,232,0.5)] active:scale-[0.98] dark:from-[#7c3aed] dark:to-[#4f46e5] dark:shadow-[0_0_20px_rgba(124,58,237,0.3)] dark:hover:shadow-[0_0_25px_rgba(124,58,237,0.5)]"
        >
          <span className="relative z-10 flex items-center gap-2">
            <Crown size={18} className="text-white transition-transform duration-300 group-hover/btn:scale-110 group-hover/btn:-rotate-12 dark:text-[#ffd97d]" />
            {t('feed.sidebar.upgradeNow')}
          </span>
          <div className="absolute inset-0 z-0 bg-gradient-to-r from-[#5b46d6] via-[#7c3aed] to-[#b86df5] opacity-0 transition-opacity duration-300 group-hover/btn:opacity-100 dark:from-[#6d28d9] dark:to-[#4338ca]" />
        </button>

        <ChefHat size={80} className="pointer-events-none absolute -bottom-4 -right-4 text-[#8b5cf6]/15 dark:text-white/5" />
      </div>
    </section>
  );
}

export function CookinkMobileCard() {
  const { t } = useTranslation();
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 border border-[#e2e8f0] shadow-[0_8px_20px_rgba(0,0,0,0.04)] dark:border-[#2b3859] dark:bg-gradient-to-br dark:from-[#1e293b] dark:to-[#0f172a] dark:shadow-[0_8px_20px_rgba(0,0,0,0.3)]">
      <div className="absolute right-0 top-0 h-32 w-32 -translate-y-8 translate-x-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 opacity-10 blur-2xl dark:opacity-20" />
      
      <div className="flex items-center gap-3 mb-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white shadow-sm border border-slate-100 dark:border-slate-700 dark:bg-slate-800 text-[#3b82f6]">
          <Smartphone size={20} />
        </div>
        <h3 className="text-[17px] font-bold tracking-tight text-slate-800 dark:text-slate-100">
          {t('feed.sidebar.mobileTitle')}
        </h3>
      </div>
      
      <p className="mb-5 text-[14px] leading-relaxed text-slate-500 dark:text-slate-400">
        {t('feed.sidebar.mobileDescription')}
      </p>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          className="group relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-slate-200 bg-white text-[14px] font-bold text-slate-700 shadow-sm transition-all hover:border-blue-400 hover:text-blue-600 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
        >
          <div className="absolute inset-0 bg-blue-50 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-blue-900/20" />
          <Download size={16} className="relative z-10 transition-transform group-hover:-translate-y-0.5" /> 
          <span className="relative z-10">{t('feed.sidebar.appStore')}</span>
        </button>
        <button
          type="button"
          className="group relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-slate-200 bg-white text-[14px] font-bold text-slate-700 shadow-sm transition-all hover:border-emerald-400 hover:text-emerald-600 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
        >
          <div className="absolute inset-0 bg-emerald-50 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-emerald-900/20" />
          <Download size={16} className="relative z-10 transition-transform group-hover:-translate-y-0.5" /> 
          <span className="relative z-10">{t('feed.sidebar.googlePlay')}</span>
        </button>
      </div>
    </section>
  );
}
