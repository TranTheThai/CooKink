import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Loader2, Tag, Crown } from 'lucide-react';
import { type PricingPlan, type PricingVariant } from './pricingPlans';

type PricingCardProps = {
  plan: PricingPlan;
  loading: boolean;
  disabled: boolean;
  onSelect: (variant: PricingVariant) => void;
  isAuthenticated?: boolean;
  isPremium?: boolean;
  currentPlan?: 'monthly' | 'yearly' | null;
};

const variantTokens = {
  basic: {
    badgeClass:
      'border border-[#ddd6fe] bg-[#ede9fe] text-[#5b21b6] dark:border-[#5b21b6]/50 dark:bg-[#4c1d95]/30 dark:text-[#c4b5fd]',
    saleClass:
      'border border-[#ddd6fe] bg-[#f5f3ff] text-[#5b21b6] dark:border-[#5b21b6]/50 dark:bg-[#4c1d95]/30 dark:text-[#c4b5fd]',
    checkClass:
      'border border-[#ddd6fe] bg-[#f5f3ff] text-[#7c3aed] dark:border-[#5b21b6]/50 dark:bg-[#4c1d95]/30 dark:text-[#a855f7]',
    buttonClass:
      'border border-[#a78bfa] bg-white text-[#5b21b6] hover:bg-[#f5f3ff] hover:border-[#8b5cf6] dark:border-[#7c3aed]/50 dark:bg-[#2e1065]/40 dark:text-[#ddd6fe] dark:hover:bg-[#4c1d95]/60 dark:hover:border-[#8b5cf6]',
    cardBorder: 'border-[#ddd6fe] dark:border-[#4c1d95]/40',
    cardShadow:
      'shadow-[0_18px_40px_rgba(79,70,229,0.08)] dark:shadow-[0_18px_40px_rgba(0,0,0,0.4)]',
    featuredRing: '',
    titleClass: 'text-[#11103A] dark:text-white',
    subtitleClass: 'text-slate-500 dark:text-slate-400',
    priceGradient:
      'from-[#6d59e8] via-[#8b5cf6] to-[#cd8cff] dark:from-[#a855f7] dark:via-[#8b5cf6] dark:to-[#60a5fa]',
  },
  monthly: {
    badgeClass:
      'border border-transparent bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#2563eb] text-white shadow-[0_12px_24px_rgba(79,70,229,0.18)] dark:shadow-[0_12px_24px_rgba(79,70,229,0.4)]',
    saleClass:
      'border border-[#ddd6fe] bg-[#f5f3ff] text-[#5b21b6] dark:border-[#5b21b6]/50 dark:bg-[#4c1d95]/30 dark:text-[#c4b5fd]',
    checkClass: 'bg-gradient-to-br from-[#7c3aed] via-[#4f46e5] to-[#2563eb] text-white',
    buttonClass:
      'border border-transparent bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#2563eb] text-white shadow-[0_14px_30px_rgba(79,70,229,0.22)] hover:brightness-105 dark:shadow-[0_14px_30px_rgba(79,70,229,0.4)]',
    cardBorder: 'border-transparent',
    cardShadow:
      'shadow-[0_28px_70px_rgba(79,70,229,0.20)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.5)]',
    featuredRing: 'bg-gradient-to-br from-[#7c3aed] via-[#4f46e5] to-[#2563eb]',
    titleClass: 'text-[#11103A] dark:text-white',
    subtitleClass: 'text-slate-500 dark:text-slate-400',
    priceGradient:
      'from-[#6d59e8] via-[#8b5cf6] to-[#cd8cff] dark:from-[#a855f7] dark:via-[#8b5cf6] dark:to-[#60a5fa]',
  },
  yearly: {
    badgeClass:
      'border border-[#bbf7d0] bg-[#dcfce7] text-[#047857] dark:border-[#047857]/50 dark:bg-[#064e3b]/30 dark:text-[#6ee7b7]',
    saleClass:
      'border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] dark:border-[#1d4ed8]/50 dark:bg-[#1e3a8a]/30 dark:text-[#93c5fd]',
    checkClass:
      'border border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb] dark:border-[#1d4ed8]/50 dark:bg-[#1e3a8a]/30 dark:text-[#60a5fa]',
    buttonClass:
      'border border-[#93c5fd] bg-white text-[#1d4ed8] hover:bg-[#eff6ff] hover:border-[#60a5fa] dark:border-[#2563eb]/50 dark:bg-[#1e3a8a]/40 dark:text-[#bfdbfe] dark:hover:bg-[#1e40af]/60 dark:hover:border-[#3b82f6]',
    cardBorder: 'border-[#bfdbfe] dark:border-[#1e3a8a]/40',
    cardShadow:
      'shadow-[0_18px_40px_rgba(37,99,235,0.10)] dark:shadow-[0_18px_40px_rgba(0,0,0,0.4)]',
    featuredRing: '',
    titleClass: 'text-[#11103A] dark:text-white',
    subtitleClass: 'text-slate-500 dark:text-slate-400',
    priceGradient:
      'from-[#6d59e8] via-[#8b5cf6] to-[#cd8cff] dark:from-[#a855f7] dark:via-[#8b5cf6] dark:to-[#60a5fa]',
  },
} as const;

type VariantTokens = (typeof variantTokens)[keyof typeof variantTokens];

const PricingCard: React.FC<PricingCardProps> = ({
  plan,
  loading,
  disabled,
  onSelect,
  isAuthenticated,
  isPremium,
  currentPlan,
}) => {
  const { t } = useTranslation();
  const tokens = variantTokens[plan.variant];
  const isFeatured = plan.featured;
  const buttonDisabled = disabled || loading;

  return (
    <div
      className={`mt-6 relative h-full pt-5 ${isFeatured ? 'xl:-translate-y-6 xl:scale-[1.015] xl:z-10' : ''}`}
    >
      <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 translate-y-1">
        <span
          className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-bold ${tokens.badgeClass}`}
        >
          {plan.badge}
        </span>
      </div>

      {isFeatured ? (
        <div className={`rounded-[32px] p-[1.5px] ${tokens.featuredRing} ${tokens.cardShadow}`}>
          <article className="flex h-full flex-col rounded-[31px] border border-white/80 bg-[linear-gradient(180deg,#ffffff_0%,#faf9ff_100%)] p-6 dark:border-white/10 dark:bg-[linear-gradient(180deg,#1e153b_0%,#120b29_100%)] sm:p-7 md:min-h-[500px] xl:min-h-[520px]">
            <PricingCardBody
              plan={plan}
              tokens={tokens}
              loading={loading}
              disabled={buttonDisabled}
              onSelect={onSelect}
              processingLabel={t('premium.plans.processing')}
              ctaLoggedOutLabel={t('premium.plans.basic.ctaLoggedOut')}
              currentPremiumLabel={t('premium.plans.currentPremiumCta')}
              activeLabel={t('premium.plans.activeCta')}
              isAuthenticated={isAuthenticated}
              isPremium={isPremium}
              currentPlan={currentPlan}
            />
          </article>
        </div>
      ) : (
        <div
          className={`h-full rounded-[32px] border ${tokens.cardBorder} bg-white/95 dark:bg-[#1e153b]/95 ${tokens.cardShadow}`}
        >
          <article className="flex h-full flex-col rounded-[31px] bg-white/95 p-6 dark:bg-[#1e153b]/95 sm:p-7 md:min-h-[500px] xl:min-h-[520px]">
            <PricingCardBody
              plan={plan}
              tokens={tokens}
              loading={loading}
              disabled={buttonDisabled}
              onSelect={onSelect}
              processingLabel={t('premium.plans.processing')}
              ctaLoggedOutLabel={t('premium.plans.basic.ctaLoggedOut')}
              currentPremiumLabel={t('premium.plans.currentPremiumCta')}
              activeLabel={t('premium.plans.activeCta')}
              isAuthenticated={isAuthenticated}
              isPremium={isPremium}
              currentPlan={currentPlan}
            />
          </article>
        </div>
      )}
    </div>
  );
};

type PricingCardBodyProps = {
  plan: PricingPlan;
  tokens: VariantTokens;
  loading: boolean;
  disabled: boolean;
  onSelect: (variant: PricingVariant) => void;
  processingLabel: string;
  ctaLoggedOutLabel: string;
  currentPremiumLabel: string;
  activeLabel: string;
  isAuthenticated?: boolean;
  isPremium?: boolean;
  currentPlan?: 'monthly' | 'yearly' | null;
};

const PricingCardBody: React.FC<PricingCardBodyProps> = ({
  plan,
  tokens,
  loading,
  disabled,
  onSelect,
  processingLabel,
  ctaLoggedOutLabel,
  currentPremiumLabel,
  activeLabel,
  isAuthenticated,
  isPremium,
  currentPlan,
}) => {
  const { t } = useTranslation();
  const priceClass =
    plan.variant === 'basic' ? 'text-[28px] sm:text-[36px]' : 'text-[34px] sm:text-[40px]';

  return (
    <>
      <div>
        <h2 className={`text-[23px] font-black leading-tight ${tokens.titleClass}`}>{plan.name}</h2>
        <p className={`mt-1 text-[14px] font-medium ${tokens.subtitleClass}`}>{plan.subtitle}</p>
      </div>

      {plan.saleLabel ? (
        <div className="mt-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${tokens.saleClass}`}
          >
            <Tag size={12} />
            {plan.saleLabel}
          </span>
        </div>
      ) : (
        <div className="mt-4" />
      )}

      <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1.5">
        <span
          className={`bg-gradient-to-r ${tokens.priceGradient} bg-clip-text font-black leading-none text-transparent ${priceClass}`}
        >
          {plan.price}
        </span>
        {plan.sidePrice ? (
          <span className="pb-1.5 text-[15px] font-medium text-slate-500">{plan.sidePrice}</span>
        ) : null}
        {plan.oldPrice ? (
          <span className="pb-1.5 text-[15px] font-semibold text-slate-400 line-through">
            {plan.oldPrice}
          </span>
        ) : null}
      </div>

      <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-700/80">
        {isPremium && plan.variant !== 'basic' && (
          <p className="mb-4 text-[13px] font-bold uppercase tracking-wider text-[#9333ea] dark:text-[#c084fc]">
            {t('premium.plans.currentPrivilege')}
          </p>
        )}
        <ul className="space-y-3.5">
          {plan.features.map((feature) => {
            const isUnlocked = isPremium && plan.variant !== 'basic';
            return (
              <li
                key={feature}
                className="flex items-start gap-3 text-[14px] leading-relaxed text-slate-700 dark:text-slate-300"
              >
                <span
                  className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    isUnlocked
                      ? 'bg-gradient-to-br from-[#6d59e8] to-[#cd8cff] text-white shadow-sm shadow-[#6d59e8]/30 dark:from-[#7c3aed] dark:to-[#4f46e5]'
                      : tokens.checkClass
                  }`}
                >
                  <Check size={13} strokeWidth={isUnlocked ? 4 : 3} />
                </span>
                <span
                  className={
                    isUnlocked ? 'font-medium text-slate-900 dark:text-white flex-1' : 'flex-1'
                  }
                >
                  {feature}
                </span>
                {isUnlocked && (
                  <span className="shrink-0 inline-flex items-center rounded-full bg-gradient-to-r from-[#6d59e8]/10 to-[#cd8cff]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#6d59e8] dark:from-[#7c3aed]/20 dark:to-[#4f46e5]/20 dark:text-[#c7d2fe]">
                    {t('premium.plans.unlockedBadge')}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mb-5" />
      </div>

      {(() => {
        let finalCta = plan.cta;
        let showCrown = false;
        let finalDisabled = disabled;

        if (plan.variant === 'basic') {
          if (!isAuthenticated) {
            finalCta = ctaLoggedOutLabel;
          } else if (isPremium) {
            finalCta = currentPremiumLabel;
            showCrown = true;
            finalDisabled = true;
          } else {
            finalCta = activeLabel;
            finalDisabled = true;
          }
        } else {
          if (isAuthenticated && isPremium && currentPlan === plan.variant) {
            finalCta = activeLabel;
            finalDisabled = true;
          }
        }

        return (
          <button
            type="button"
            onClick={() => onSelect(plan.variant)}
            disabled={finalDisabled}
            className={`mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-[14px] font-bold transition ${tokens.buttonClass} ${
              finalDisabled ? 'cursor-not-allowed opacity-70' : ''
            }`}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 size={18} className="animate-spin" />
                {processingLabel}
              </span>
            ) : (
              <>
                {showCrown && <Crown size={18} className="text-[#cd8cff]" />}
                <span>{finalCta}</span>
              </>
            )}
          </button>
        );
      })()}
    </>
  );
};

export default PricingCard;
