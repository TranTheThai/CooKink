import { type PremiumPlan } from '../../services/premium';
import i18n from '../../i18n';

export type PricingVariant = PremiumPlan | 'basic';

export type PricingPlan = {
  name: string;
  subtitle: string;
  badge: string;
  price: string;
  sidePrice: string | null;
  oldPrice: string | null;
  saleLabel: string | null;
  features: string[];
  cta: string;
  featured: boolean;
  variant: PricingVariant;
};

export const pricingPlans: PricingPlan[] = [
  {
    name: i18n.t('premium.plans.basic.name'),
    subtitle: i18n.t('premium.plans.basic.subtitle'),
    badge: i18n.t('premium.plans.basic.badge'),
    price: i18n.t('premium.plans.basic.price'),
    sidePrice: i18n.t('premium.plans.basic.sidePrice'),
    oldPrice: null,
    saleLabel: null,
    features: [
      i18n.t('premium.plans.basic.features.0'),
      i18n.t('premium.plans.basic.features.1'),
      i18n.t('premium.plans.basic.features.2'),
      i18n.t('premium.plans.basic.features.3'),
    ],
    cta: i18n.t('premium.plans.basic.cta'),
    featured: false,
    variant: 'basic',
  },
  {
    name: i18n.t('premium.plans.premium.name'),
    subtitle: i18n.t('premium.plans.monthly.subtitle'),
    badge: i18n.t('premium.plans.monthly.badge'),
    price: i18n.t('premium.plans.monthly.price'),
    sidePrice: null,
    oldPrice: i18n.t('premium.plans.monthly.oldPrice'),
    saleLabel: i18n.t('premium.plans.saleLabel'),
    features: [
      i18n.t('premium.plans.monthly.features.0'),
      i18n.t('premium.plans.monthly.features.1'),
      i18n.t('premium.plans.monthly.features.2'),
      i18n.t('premium.plans.monthly.features.3'),
      i18n.t('premium.plans.monthly.features.4'),
    ],
    cta: i18n.t('premium.plans.monthly.cta'),
    featured: true,
    variant: 'monthly',
  },
  {
    name: i18n.t('premium.plans.premium.name'),
    subtitle: i18n.t('premium.plans.yearly.subtitle'),
    badge: i18n.t('premium.plans.yearly.badge'),
    price: i18n.t('premium.plans.yearly.price'),
    sidePrice: null,
    oldPrice: i18n.t('premium.plans.yearly.oldPrice'),
    saleLabel: i18n.t('premium.plans.saleLabel'),
    features: [
      i18n.t('premium.plans.yearly.features.0'),
      i18n.t('premium.plans.yearly.features.1'),
      i18n.t('premium.plans.yearly.features.2'),
      i18n.t('premium.plans.yearly.features.3'),
      i18n.t('premium.plans.yearly.features.4'),
    ],
    cta: i18n.t('premium.plans.yearly.cta'),
    featured: false,
    variant: 'yearly',
  },
];
