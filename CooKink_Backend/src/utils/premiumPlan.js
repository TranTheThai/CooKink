const PREMIUM_PLANS = {
  monthly: {
    label: 'CooKink Premium Monthly',
    amount: 19000,
    durationDays: 30,
  },
  yearly: {
    label: 'CooKink Premium Yearly',
    amount: 190000,
    durationDays: 365,
  },
};

const DEFAULT_PENDING_PAYMENT_TTL_MINUTES = 30;

const getPremiumPlan = (plan) => PREMIUM_PLANS[plan] || null;

const getPendingPaymentTtlMinutes = () => {
  const rawValue =
    process.env.PREMIUM_PENDING_PAYMENT_TTL_MINUTES || process.env.PAYOS_PAYMENT_TTL_MINUTES;
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 24 * 60) {
    return DEFAULT_PENDING_PAYMENT_TTL_MINUTES;
  }
  return Math.floor(parsed);
};

const calculateExpireDate = (plan, fromDate = new Date()) => {
  const planConfig = getPremiumPlan(plan);
  if (!planConfig) {
    throw new Error('Invalid premium plan');
  }

  const expireDate = new Date(fromDate);
  expireDate.setDate(expireDate.getDate() + planConfig.durationDays);
  return expireDate;
};

const calculatePendingPaymentExpireDate = (fromDate = new Date()) => {
  const expireDate = new Date(fromDate);
  expireDate.setMinutes(expireDate.getMinutes() + getPendingPaymentTtlMinutes());
  return expireDate;
};

module.exports = {
  PREMIUM_PLANS,
  getPremiumPlan,
  getPendingPaymentTtlMinutes,
  calculateExpireDate,
  calculatePendingPaymentExpireDate,
};
