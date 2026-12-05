const cron = require('node-cron');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { getPendingPaymentTtlMinutes } = require('../utils/premiumPlan');

const resetPremiumPayload = {
  'premium.isActive': false,
  'premium.plan': null,
  'premium.startDate': null,
  'premium.expireDate': null,
  'premium.subscriptionId': null,
};

const expireActivePremium = async () => {
  const now = new Date();

  await Subscription.updateMany(
    {
      status: 'active',
      expireDate: { $lte: now },
    },
    {
      $set: {
        status: 'expired',
      },
    },
  );

  await User.updateMany(
    {
      'premium.isActive': true,
      'premium.expireDate': { $lte: now },
    },
    {
      $set: resetPremiumPayload,
    },
  );
};

const cancelExpiredPendingSubscriptions = async () => {
  const now = new Date();
  const fallbackCutoff = new Date(now.getTime() - getPendingPaymentTtlMinutes() * 60 * 1000);

  await Subscription.updateMany(
    {
      status: 'pending',
      $or: [
        { 'payment.expiresAt': { $lte: now } },
        {
          'payment.expiresAt': null,
          createdAt: { $lte: fallbackCutoff },
        },
      ],
    },
    {
      $set: {
        status: 'cancelled',
      },
    },
  );
};

const startExpirePremiumJob = () => {
  cron.schedule(
    '*/5 * * * *',
    async () => {
      try {
        await cancelExpiredPendingSubscriptions();
      } catch (error) {
        console.error('Cancel expired pending subscriptions job error:', error);
      }
    },
    {
      timezone: process.env.CRON_TIMEZONE || 'Asia/Ho_Chi_Minh',
    },
  );

  cron.schedule(
    '0 0 * * *',
    async () => {
      try {
        await expireActivePremium();
        await cancelExpiredPendingSubscriptions();
      } catch (error) {
        console.error('Expire premium job error:', error);
      }
    },
    {
      timezone: process.env.CRON_TIMEZONE || 'Asia/Ho_Chi_Minh',
    },
  );
};

module.exports = {
  cancelExpiredPendingSubscriptions,
  expireActivePremium,
  startExpirePremiumJob,
};
