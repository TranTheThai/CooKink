import api from '../api/client';
import i18n from '../i18n';

export type PremiumPlan = 'monthly' | 'yearly';
export type PaymentStatus = 'pending' | 'paid' | 'cancelled' | 'failed';
export type SubscriptionStatus = 'pending' | 'active' | 'expired' | 'cancelled' | 'failed' | null;

export type PremiumSnapshot = {
  isActive: boolean;
  plan: PremiumPlan | null;
  startDate: string | null;
  expireDate: string | null;
};

export type PremiumCheckoutData = {
  checkoutUrl: string | null;
  qrCode: string | null;
  orderCode: number;
  subscriptionId: string;
};

export type PremiumPaymentStatusData = {
  orderCode: number;
  paymentStatus: PaymentStatus;
  subscriptionStatus: SubscriptionStatus;
  premium: PremiumSnapshot;
};

type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

const toAuthHeader = (token?: string | null) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

const toErrorMessage = (error: unknown, fallback: string) => {
  const responseData = (error as { response?: { data?: { message?: string } } })?.response?.data;
  if (typeof responseData?.message === 'string' && responseData.message.trim().length > 0) {
    return responseData.message.trim();
  }
  return fallback;
};

const normalizePremiumSnapshot = (value: unknown): PremiumSnapshot => {
  if (!value || typeof value !== 'object') {
    return {
      isActive: false,
      plan: null,
      startDate: null,
      expireDate: null,
    };
  }

  const source = value as Record<string, unknown>;
  const rawPlan = typeof source.plan === 'string' ? source.plan.trim().toLowerCase() : '';
  const plan = rawPlan === 'monthly' || rawPlan === 'yearly' ? rawPlan : null;

  return {
    isActive: Boolean(source.isActive),
    plan,
    startDate: typeof source.startDate === 'string' ? source.startDate : null,
    expireDate: typeof source.expireDate === 'string' ? source.expireDate : null,
  };
};

const normalizeCheckoutData = (value: unknown): PremiumCheckoutData => {
  const source = (value || {}) as Record<string, unknown>;
  return {
    checkoutUrl: typeof source.checkoutUrl === 'string' ? source.checkoutUrl : null,
    qrCode: typeof source.qrCode === 'string' ? source.qrCode : null,
    orderCode: Number(source.orderCode),
    subscriptionId: String(source.subscriptionId || ''),
  };
};

const normalizePaymentStatusData = (value: unknown): PremiumPaymentStatusData => {
  const source = (value || {}) as Record<string, unknown>;
  const rawPaymentStatus = typeof source.paymentStatus === 'string' ? source.paymentStatus : 'pending';
  const paymentStatus: PaymentStatus =
    rawPaymentStatus === 'paid' ||
    rawPaymentStatus === 'cancelled' ||
    rawPaymentStatus === 'failed'
      ? rawPaymentStatus
      : 'pending';

  const rawSubscriptionStatus =
    typeof source.subscriptionStatus === 'string' ? source.subscriptionStatus : null;
  const subscriptionStatus: SubscriptionStatus =
    rawSubscriptionStatus === 'pending' ||
    rawSubscriptionStatus === 'active' ||
    rawSubscriptionStatus === 'expired' ||
    rawSubscriptionStatus === 'cancelled' ||
    rawSubscriptionStatus === 'failed'
      ? rawSubscriptionStatus
      : null;

  return {
    orderCode: Number(source.orderCode),
    paymentStatus,
    subscriptionStatus,
    premium: normalizePremiumSnapshot(source.premium),
  };
};

export const premiumApi = {
  async createCheckout(plan: PremiumPlan, token?: string | null): Promise<PremiumCheckoutData> {
    try {
      const response = await api.post<ApiEnvelope<unknown>>(
        '/premium/checkout',
        { plan },
        { headers: toAuthHeader(token) },
      );
      return normalizeCheckoutData(response.data?.data);
    } catch (error) {
      throw new Error(toErrorMessage(error, i18n.t('premium.checkout.failedMessage')));
    }
  },

  async getPaymentStatus(orderCode: string | number, token?: string | null): Promise<PremiumPaymentStatusData> {
    try {
      const response = await api.get<ApiEnvelope<unknown>>(`/payments/status/${orderCode}`, {
        headers: toAuthHeader(token),
      });
      return normalizePaymentStatusData(response.data?.data);
    } catch (error) {
      throw new Error(toErrorMessage(error, i18n.t('payment.success.errorCheckStatus')));
    }
  },
};
