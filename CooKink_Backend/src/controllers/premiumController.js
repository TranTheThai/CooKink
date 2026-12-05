const Subscription = require('../models/Subscription');
const User = require('../models/User');
const { getPayOSClient } = require('../config/payos');
const { calculatePendingPaymentExpireDate, getPremiumPlan } = require('../utils/premiumPlan');

const MAX_ORDER_CODE_RETRIES = 10;
const ORDER_CODE_LENGTH = 12;

const toTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const normalizePlan = (plan) => toTrimmedString(plan).toLowerCase();

const generateOrderCode = () => {
  const randomSuffix = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, '0');
  const rawCode = `${Date.now()}${randomSuffix}`;
  return Number(rawCode.slice(-ORDER_CODE_LENGTH));
};

const appendOrderCode = (baseUrl, orderCode) => {
  const cleanBase = toTrimmedString(baseUrl);
  if (!cleanBase) {
    throw new Error('Missing PAYOS return/cancel URL');
  }

  const separator = cleanBase.includes('?') ? '&' : '?';
  return `${cleanBase}${separator}orderCode=${encodeURIComponent(String(orderCode))}`;
};

const toUnixSeconds = (date) => Math.floor(date.getTime() / 1000);

const createPendingSubscription = async ({ userId, plan, planConfig, paymentExpiresAt }) => {
  for (let attempt = 0; attempt < MAX_ORDER_CODE_RETRIES; attempt += 1) {
    const orderCode = generateOrderCode();

    try {
      return await Subscription.create({
        userId,
        plan,
        amount: planConfig.amount,
        status: 'pending',
        payment: {
          provider: 'payos',
          orderCode,
          expiresAt: paymentExpiresAt,
        },
      });
    } catch (error) {
      const duplicatedOrderCode = error?.code === 11000 && error?.keyPattern?.['payment.orderCode'];
      if (!duplicatedOrderCode) {
        throw error;
      }
    }
  }

  throw new Error('Could not generate unique PayOS order code');
};

const createPremiumCheckout = async (req, res) => {
  let subscription = null;

  try {
    const userId = req.user?.id || req.user?._id || null;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Bạn chưa đăng nhập.',
        data: null,
      });
    }

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
        data: null,
      });
    }

    const plan = normalizePlan(req.body?.plan);
    const planConfig = getPremiumPlan(plan);
    if (!planConfig) {
      return res.status(400).json({
        success: false,
        message: 'Gói Premium không hợp lệ.',
        data: null,
      });
    }

    const returnUrlBase = toTrimmedString(process.env.PAYOS_RETURN_URL);
    const cancelUrlBase = toTrimmedString(process.env.PAYOS_CANCEL_URL);
    if (!returnUrlBase || !cancelUrlBase) {
      throw new Error('Missing PAYOS_RETURN_URL or PAYOS_CANCEL_URL');
    }

    const payOS = getPayOSClient();
    const paymentExpiresAt = calculatePendingPaymentExpireDate();
    subscription = await createPendingSubscription({
      userId,
      plan,
      planConfig,
      paymentExpiresAt,
    });

    const orderCode = subscription.payment.orderCode;
    const paymentLink = await payOS.createPaymentLink({
      orderCode,
      amount: planConfig.amount,
      description: planConfig.label,
      returnUrl: appendOrderCode(returnUrlBase, orderCode),
      cancelUrl: appendOrderCode(cancelUrlBase, orderCode),
      expiredAt: toUnixSeconds(paymentExpiresAt),
    });

    const updatedSubscription = await Subscription.findByIdAndUpdate(
      subscription._id,
      {
        $set: {
          'payment.paymentLinkId': paymentLink.paymentLinkId || null,
          'payment.checkoutUrl': paymentLink.checkoutUrl || null,
          'payment.qrCode': paymentLink.qrCode || null,
        },
      },
      { new: true },
    ).lean();

    return res.status(201).json({
      success: true,
      message: 'Tạo link thanh toán Premium thành công.',
      data: {
        checkoutUrl: updatedSubscription?.payment?.checkoutUrl || null,
        qrCode: updatedSubscription?.payment?.qrCode || null,
        orderCode,
        subscriptionId: subscription._id,
        expiresAt: updatedSubscription?.payment?.expiresAt || paymentExpiresAt,
      },
    });
  } catch (error) {
    console.error('Create premium checkout error:', error);

    if (subscription?._id) {
      await Subscription.findByIdAndUpdate(subscription._id, {
        $set: {
          status: 'cancelled',
        },
      }).catch(() => null);
    }

    return res.status(500).json({
      success: false,
      message: 'Không thể tạo thanh toán Premium.',
      data: null,
    });
  }
};

module.exports = {
  createPremiumCheckout,
};
