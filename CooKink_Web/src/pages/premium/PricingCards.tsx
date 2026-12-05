import React from 'react';
import PricingCard from './PricingCard';
import { type PricingPlan, type PricingVariant } from './pricingPlans';

type PricingCardsProps = {
  plans: PricingPlan[];
  loadingPlan: PricingVariant | null;
  onSelect: (variant: PricingVariant) => void;
  isAuthenticated?: boolean;
  isPremium?: boolean;
  currentPlan?: 'monthly' | 'yearly' | null;
};

const PricingCards: React.FC<PricingCardsProps> = ({
  plans,
  loadingPlan,
  onSelect,
  isAuthenticated,
  isPremium,
  currentPlan,
}) => {
  return (
    <section className="mx-auto w-full max-w-[1140px]">
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {plans.map((plan) => (
          <PricingCard
            key={plan.variant}
            plan={plan}
            loading={loadingPlan === plan.variant}
            disabled={Boolean(loadingPlan) && loadingPlan !== plan.variant}
            onSelect={onSelect}
            isAuthenticated={isAuthenticated}
            isPremium={isPremium}
            currentPlan={currentPlan}
          />
        ))}
      </div>
    </section>
  );
};

export default PricingCards;
