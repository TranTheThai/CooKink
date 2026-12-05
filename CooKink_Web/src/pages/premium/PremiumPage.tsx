import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { premiumApi } from '../../services/premium';
import PremiumIntro from './PremiumIntro';
import PremiumActiveIntro from './PremiumActiveIntro';
import PricingCards from './PricingCards';
import PremiumStatusCard from './PremiumStatusCard';
import PremiumThankYou from './PremiumThankYou';
import { pricingPlans, type PricingVariant } from './pricingPlans';
import BackButton from '../../components/navigation/BackButton';

const PremiumPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token, isAuthenticated, user } = useAuth();
  const { error: toastError } = useToast();
  const [loadingPlan, setLoadingPlan] = useState<PricingVariant | null>(null);

  const isPremium = user?.premium?.isActive === true;
  const currentPlan = user?.premium?.plan || null;

  const handleSelectPlan = async (variant: PricingVariant) => {
    if (variant === 'basic') {
      navigate('/');
      return;
    }

    if (!token) {
      navigate('/auth');
      return;
    }

    setLoadingPlan(variant);
    try {
      const checkout = await premiumApi.createCheckout(variant, token);
      if (!checkout.checkoutUrl) {
        throw new Error(t('premium.checkout.missingLink'));
      }
      window.location.href = checkout.checkoutUrl;
    } catch (error) {
      toastError({
        title: t('premium.checkout.failedTitle'),
        message: error instanceof Error ? error.message : t('premium.checkout.failedMessage'),
        duration: 3500,
      });
      setLoadingPlan(null);
    }
  };

  return (
    <div className="flex w-full flex-col items-center py-0 sm:py-1">
      <div className="w-full">
        <BackButton fallbackTo="/" className="mb-6" />
        <div className="space-y-12 sm:space-y-14">
          {isPremium ? <PremiumActiveIntro /> : <PremiumIntro />}
          {isPremium && <PremiumStatusCard />}
          <PricingCards
            plans={pricingPlans}
            loadingPlan={loadingPlan}
            onSelect={handleSelectPlan}
            isAuthenticated={isAuthenticated}
            isPremium={isPremium}
            currentPlan={currentPlan}
          />
          {isPremium && <PremiumThankYou />}
        </div>
      </div>
    </div>
  );
};

export default PremiumPage;
