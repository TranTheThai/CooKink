const Subscription = require('../models/Subscription');
const User = require('../models/User');
const { getPayOSClient } = require('../config/payos');
const { calculateExpireDate } = require('../utils/premiumPlan');

const RESET_PREMIUM_PAYLOAD = {
  'premium.isActive': false,
  'premium.plan': null,
  'premium.startDate': null,
  'premium.expireDate': null,
  'premium.subscriptionId': null,
};

const toTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const parseOrderCode = (value) => {
  const text = toTrimmedString(String(value ?? ''));
  if (!/^\d+$/.test(text)) return null;
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
};

const isSuccessfulPayment = (webhookData) => toTrimmedString(webhookData?.code) === '00';

const syncUserPremiumFromSubscription = async (subscription) => {
  if (!subscription?.userId || !subscription?.startDate || !subscription?.expireDate) {
    return;
  }

  if (new Date(subscription.expireDate) <= new Date()) {
    await Promise.all([
      Subscription.updateOne(
        { _id: subscription._id, status: 'active' },
        { $set: { status: 'expired' } },
      ),
      User.updateOne(
        { _id: subscription.userId, 'premium.subscriptionId': subscription._id },
        { $set: RESET_PREMIUM_PAYLOAD },
      ),
    ]);
    return;
  }

  await User.findByIdAndUpdate(subscription.userId, {
    $set: {
      'premium.isActive': true,
      'premium.plan': subscription.plan,
      'premium.startDate': subscription.startDate,
      'premium.expireDate': subscription.expireDate,
      'premium.subscriptionId': subscription._id,
    },
  });
};

const activatePendingSubscription = async ({ subscription, webhookData, rawWebhook }) => {
  const paidAt = new Date();
  const startDate = paidAt;
  const expireDate = calculateExpireDate(subscription.plan, startDate);

  const activatedSubscription = await Subscription.findOneAndUpdate(
    {
      _id: subscription._id,
      status: 'pending',
    },
    {
      $set: {
        status: 'active',
        startDate,
        expireDate,
        'payment.paidAt': paidAt,
        'payment.paymentLinkId':
          webhookData.paymentLinkId || subscription.payment?.paymentLinkId || null,
        'payment.rawWebhook': rawWebhook,
      },
    },
    { new: true },
  );

  if (!activatedSubscription) {
    return Subscription.findById(subscription._id);
  }

  await syncUserPremiumFromSubscription(activatedSubscription);
  return activatedSubscription;
};

const handlePayosWebhook = async (req, res) => {
  try {
    let webhookData;
    try {
      const payOS = getPayOSClient();
      webhookData = await payOS.verifyPaymentWebhookData(req.body);
    } catch (error) {
      console.error('PayOS webhook verify failed:', error);
      return res.status(400).json({
        success: false,
        message: 'Webhook PayOS không hợp lệ.',
        data: null,
      });
    }

    const orderCode = parseOrderCode(webhookData?.orderCode);
    if (!orderCode) {
      return res.status(400).json({
        success: false,
        message: 'orderCode webhook không hợp lệ.',
        data: null,
      });
    }

    const subscription = await Subscription.findOne({ 'payment.orderCode': orderCode });
    if (!subscription) {
      return res.status(200).json({
        success: true,
        message: 'Không tìm thấy subscription, webhook được bỏ qua.',
        data: { orderCode },
      });
    }

    if (subscription.status === 'active') {
      await syncUserPremiumFromSubscription(subscription);

      return res.status(200).json({
        success: true,
        message: 'Webhook đã được xử lý trước đó.',
        data: {
          orderCode,
          subscriptionId: subscription._id,
        },
      });
    }

    if (!isSuccessfulPayment(webhookData)) {
      await Subscription.findOneAndUpdate(
        {
          _id: subscription._id,
          status: 'pending',
        },
        {
          $set: {
            status: 'cancelled',
            'payment.paymentLinkId':
              webhookData.paymentLinkId || subscription.payment?.paymentLinkId || null,
            'payment.rawWebhook': req.body,
          },
        },
      );

      return res.status(200).json({
        success: true,
        message: 'Webhook không thành công, không kích hoạt Premium.',
        data: {
          orderCode,
          subscriptionId: subscription._id,
          code: webhookData.code || null,
        },
      });
    }

    const activatedSubscription = await activatePendingSubscription({
      subscription,
      webhookData,
      rawWebhook: req.body,
    });

    if (!activatedSubscription || activatedSubscription.status !== 'active') {
      return res.status(200).json({
        success: true,
        message: 'Subscription không còn ở trạng thái pending, webhook được bỏ qua.',
        data: {
          orderCode,
          subscriptionId: subscription._id,
          status: activatedSubscription?.status || null,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Kích hoạt Premium thành công.',
      data: {
        orderCode,
        subscriptionId: activatedSubscription._id,
        startDate: activatedSubscription.startDate,
        expireDate: activatedSubscription.expireDate,
      },
    });
  } catch (error) {
    console.error('PayOS webhook error:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể xử lý webhook PayOS.',
      data: null,
    });
  }
};

module.exports = {
  handlePayosWebhook,
};
