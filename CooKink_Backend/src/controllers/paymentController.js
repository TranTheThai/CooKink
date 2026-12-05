const Subscription = require('../models/Subscription');
const User = require('../models/User');

const toTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const parseOrderCode = (value) => {
  const text = toTrimmedString(value);
  if (!/^\d+$/.test(text)) return null;
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
};

const toPaymentStatus = (subscriptionStatus) => {
  if (subscriptionStatus === 'active' || subscriptionStatus === 'expired') return 'paid';
  if (subscriptionStatus === 'cancelled') return 'cancelled';
  return 'pending';
};

const getPaymentStatus = async (req, res) => {
  try {
    const requesterId = req.user?.id || req.user?._id || null;
    if (!requesterId) {
      return res.status(401).json({
        success: false,
        message: 'Bạn chưa đăng nhập.',
        data: null,
      });
    }

    const orderCode = parseOrderCode(req.params.orderCode);
    if (!orderCode) {
      return res.status(400).json({
        success: false,
        message: 'orderCode không hợp lệ.',
        data: null,
      });
    }

    const subscription = await Subscription.findOne({ 'payment.orderCode': orderCode }).lean();
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy giao dịch thanh toán.',
        data: null,
      });
    }

    if (String(subscription.userId) !== String(requesterId)) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem giao dịch này.',
        data: null,
      });
    }

    const user = await User.findById(subscription.userId).select('premium').lean();
    const premium = user?.premium || {};

    return res.status(200).json({
      success: true,
      message: 'Lấy trạng thái thanh toán thành công.',
      data: {
        orderCode: subscription.payment?.orderCode || orderCode,
        paymentStatus: toPaymentStatus(subscription.status),
        subscriptionStatus: subscription.status,
        premium: {
          isActive: Boolean(premium.isActive),
          plan: premium.plan || null,
          startDate: premium.startDate || null,
          expireDate: premium.expireDate || null,
        },
      },
    });
  } catch (error) {
    console.error('Get payment status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Không thể lấy trạng thái thanh toán.',
      data: null,
    });
  }
};

module.exports = {
  getPaymentStatus,
};
