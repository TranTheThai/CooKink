const { generateCookingHelp } = require('../services/aiClient');
const User = require('../models/User');

const assist = async (req, res) => {
  try {
    const { prompt, screenContext, history } = req.body;
    if (!prompt) return res.status(400).json({ message: 'Missing prompt' });

    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Vui lòng đăng nhập để sử dụng CooKink AI.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: 'Người dùng không tồn tại.' });
    }

    let plan = 'free';
    let dailyLimit = 5;

    if (user.role === 'admin') {
      plan = 'admin';
      dailyLimit = Infinity;
    } else if (user.premium?.isActive === true) {
      plan = 'premium';
      dailyLimit = 50;
    }

    const todayKey = new Date().toISOString().split('T')[0];

    if (!user.aiUsage || user.aiUsage.dateKey !== todayKey) {
      user.aiUsage = {
        dateKey: todayKey,
        count: 0
      };
    }

    if (plan !== 'admin' && user.aiUsage.count >= dailyLimit) {
      const usage = {
        plan,
        usedToday: user.aiUsage.count,
        dailyLimit,
        remainingToday: 0
      };

      if (plan === 'free') {
        return res.status(403).json({
          message: 'Bạn đã dùng hết 5 lượt AI hôm nay. Nâng cấp Premium để sử dụng nhiều hơn.',
          usage
        });
      } else {
        return res.status(403).json({
          message: 'Bạn đã đạt giới hạn sử dụng AI hôm nay. Vui lòng quay lại vào ngày mai.',
          usage
        });
      }
    }

    const response = await generateCookingHelp({
      prompt,
      screenContext,
      history,
      user: req.user,
      ip: req.ip
    });

    if (!response.error) {
      user.aiUsage.count += 1;
      await user.save();
    }

    const currentUsage = {
      plan,
      usedToday: user.aiUsage.count,
      dailyLimit,
      remainingToday: plan === 'admin' ? Infinity : Math.max(0, dailyLimit - user.aiUsage.count)
    };

    return res.status(200).json({
      ...response,
      usage: currentUsage
    });
  } catch (error) {
    console.error('AI Controller Error:', error);
    return res.status(500).json({ message: 'Lỗi server khi gọi AI' });
  }
};

module.exports = { assist };
