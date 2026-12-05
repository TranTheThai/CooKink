const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ['payos'],
      default: 'payos',
    },

    orderCode: {
      type: Number,
      required: true,
    },

    paymentLinkId: {
      type: String,
      default: null,
      index: true,
    },

    checkoutUrl: {
      type: String,
      default: null,
    },

    qrCode: {
      type: String,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },

    rawWebhook: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { _id: false },
);

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    plan: {
      type: String,
      enum: ['monthly', 'yearly'],
      required: true,
    },

    status: {
      type: String,
      enum: ['pending', 'active', 'expired', 'cancelled'],
      default: 'pending',
      index: true,
    },

    startDate: {
      type: Date,
      default: null,
    },

    expireDate: {
      type: Date,
      default: null,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    payment: paymentSchema,
  },
  {
    timestamps: true,
  },
);

subscriptionSchema.index({ userId: 1, status: 1 });
subscriptionSchema.index({ userId: 1, expireDate: -1 });
subscriptionSchema.index({ status: 1, 'payment.expiresAt': 1 });
subscriptionSchema.index({ 'payment.orderCode': 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
