const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  sendPasswordResetEmail,
  sendEmailVerificationOtp,
  sendPasswordResetOtpEmail,
} = require('../services/email.service');
const {
  createUserProfile,
  ensureUserHasUsername,
  isUsernameAvailable,
  isValidUsername,
  normalizeUsername,
  updateUserProfile,
  toPublicUser,
  UserNotFoundError,
} = require('../services/userService');

const PASSWORD_RULE_MESSAGE = 'Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ cái và số.';
const PASSWORD_RESET_RESPONSE_MESSAGE =
  'Nếu email tồn tại, hệ thống sẽ gửi hướng dẫn đặt lại mật khẩu.';
const RESET_PASSWORD_INVALID_MESSAGE = 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.';
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const EMAIL_VERIFICATION_OTP_TTL_MS = 10 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || 'secret';
  const userId = user?._id || user?.id;
  const role = user?.role === 'admin' ? 'admin' : 'user';
  return jwt.sign({ id: userId, role }, secret, { expiresIn: '7d' });
};

const isValidPassword = (password) =>
  typeof password === 'string' &&
  password.length >= 8 &&
  /[A-Za-z]/.test(password) &&
  /\d/.test(password);

const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const generateNumericOtp = () => crypto.randomInt(100000, 1000000).toString();
const generateEmailVerificationOtp = () => crypto.randomInt(100000, 1000000).toString();

const getClientUrl = () => {
  const firstCorsOrigin = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .find(Boolean);
  const clientUrl =
    process.env.CLIENT_URL ||
    process.env.FRONTEND_URL ||
    process.env.WEB_CLIENT_URL ||
    firstCorsOrigin ||
    'http://localhost:5173';

  return clientUrl.replace(/\/+$/, '');
};

const buildResetLink = (rawToken) =>
  `${getClientUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;

const getConfiguredAdminUsername = () => String(process.env.ADMIN_USERNAME || '').trim();
const getConfiguredAdminPassword = () => String(process.env.ADMIN_PASSWORD || '');

const isConfiguredAdminGate = (identifier, password) => {
  const adminUsername = getConfiguredAdminUsername();
  const adminPassword = getConfiguredAdminPassword();
  if (!adminUsername || !adminPassword) return false;

  return (
    String(identifier || '').trim().toLowerCase() === adminUsername.toLowerCase() &&
    String(password || '') === adminPassword
  );
};

const verifyAdminGate = async (req, res) => {
  const { username, password } = req.body || {};
  if (!String(username || '').trim() || !password) {
    return res.status(400).json({ message: 'Missing fields' });
  }

  if (!isConfiguredAdminGate(username, password)) {
    return res.status(401).json({ message: 'Invalid admin gate credentials' });
  }

  return res.status(200).json({ ok: true });
};

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const displayName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!displayName || !normalizedEmail || !password) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUserProfile({
      displayName,
      email: normalizedEmail,
      passwordHash,
    });
    const token = signToken(user);

    res.status(201).json({
      user: toPublicUser(user),
      token,
    });
  } catch (err) {
    if (err?.message === 'Email exists' || err?.code === 'EMAIL_EXISTS') {
      return res.status(409).json({ message: 'Email exists' });
    }
    res.status(500).json({ message: 'Register failed' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const identifier = String(email || '').trim();
    const normalizedIdentifier = identifier.toLowerCase();
    if (!normalizedIdentifier || !password) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const normalizedUsername = normalizeUsername(identifier);
    const userQuery = normalizedIdentifier.includes('@')
      ? { email: normalizedIdentifier }
      : {
          $or: [
            { email: normalizedIdentifier },
            ...(normalizedUsername ? [{ username: normalizedUsername }] : []),
          ],
        };

    const user = await User.findOne(userQuery);
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    if ((user.status || 'active') === 'blocked') {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    const ensuredUser = await ensureUserHasUsername(user._id);
    const token = signToken(user);
    res.status(200).json({
      user: toPublicUser(ensuredUser),
      token,
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed' });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({ message: 'Email là bắt buộc.' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.emailVerified !== true) {
      return res.status(200).json({ message: PASSWORD_RESET_RESPONSE_MESSAGE });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = hashResetToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save();

    try {
      await sendPasswordResetEmail({
        to: user.email,
        resetLink: buildResetLink(rawToken),
      });
    } catch {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }

    return res.status(200).json({ message: PASSWORD_RESET_RESPONSE_MESSAGE });
  } catch (err) {
    return res.status(500).json({ message: 'Forgot password failed' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body || {};
    const rawToken = String(token || '').trim();

    if (!rawToken) {
      return res.status(400).json({ message: RESET_PASSWORD_INVALID_MESSAGE });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ message: PASSWORD_RULE_MESSAGE });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Xác nhận mật khẩu không khớp.' });
    }

    const user = await User.findOne({
      passwordResetTokenHash: hashResetToken(rawToken),
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      return res.status(400).json({ message: RESET_PASSWORD_INVALID_MESSAGE });
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.passwordChangedAt = new Date();
    await user.save();

    return res.status(200).json({ message: 'Đặt lại mật khẩu thành công.' });
  } catch (err) {
    return res.status(500).json({ message: 'Reset password failed' });
  }
};

const forgotPasswordOtp = async (req, res) => {
  try {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({ success: false, message: 'Email là bắt buộc.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordResetOtpLastSentAt');
    if (!user || user.emailVerified !== true) {
      return res.status(200).json({ success: true, message: 'Nếu email tồn tại, mã xác nhận đã được gửi.' });
    }

    if (user.passwordResetOtpLastSentAt && Date.now() - user.passwordResetOtpLastSentAt.getTime() < OTP_COOLDOWN_MS) {
      return res.status(429).json({ success: false, message: 'Vui lòng đợi 60 giây trước khi yêu cầu gửi lại.' });
    }

    const otp = generateNumericOtp();
    user.passwordResetOtpHash = hashResetToken(otp);
    user.passwordResetOtpExpires = new Date(Date.now() + OTP_TTL_MS);
    user.passwordResetOtpLastSentAt = new Date();
    user.passwordResetOtpAttempts = 0;
    await user.save();

    try {
      await sendPasswordResetOtpEmail({ to: user.email, otp });
    } catch {
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }

    return res.status(200).json({ success: true, message: 'Nếu email tồn tại, mã xác nhận đã được gửi.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const verifyResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawOtp = String(otp || '').trim();

    if (!normalizedEmail || !rawOtp) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp email và mã OTP.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts');

    if (!user || !user.passwordResetOtpHash || !user.passwordResetOtpExpires) {
      return res.status(400).json({ success: false, message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' });
    }

    if (user.passwordResetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(403).json({ success: false, message: 'Đã vượt quá số lần thử OTP. Vui lòng yêu cầu mã mới.' });
    }

    if (user.passwordResetOtpExpires < new Date()) {
      return res.status(400).json({ success: false, message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' });
    }

    const isOtpValid = user.passwordResetOtpHash === hashResetToken(rawOtp);
    if (!isOtpValid) {
      user.passwordResetOtpAttempts += 1;
      await user.save();
      return res.status(400).json({ success: false, message: 'Mã xác nhận không chính xác.' });
    }

    return res.status(200).json({ success: true, message: 'Mã xác nhận hợp lệ.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const resetPasswordOtp = async (req, res) => {
  try {
    const { email, otp, password, confirmPassword } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawOtp = String(otp || '').trim();

    if (!normalizedEmail || !rawOtp) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin yêu cầu.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: PASSWORD_RULE_MESSAGE });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Xác nhận mật khẩu không khớp.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts');

    if (!user || !user.passwordResetOtpHash || !user.passwordResetOtpExpires || user.passwordResetOtpExpires < new Date()) {
      return res.status(400).json({ success: false, message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' });
    }

    if (user.passwordResetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(403).json({ success: false, message: 'Đã vượt quá số lần thử OTP. Vui lòng yêu cầu mã mới.' });
    }

    const isOtpValid = user.passwordResetOtpHash === hashResetToken(rawOtp);
    if (!isOtpValid) {
      user.passwordResetOtpAttempts += 1;
      await user.save();
      return res.status(400).json({ success: false, message: 'Mã xác nhận không chính xác.' });
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpires = undefined;
    user.passwordResetOtpLastSentAt = undefined;
    user.passwordResetOtpAttempts = undefined;
    user.passwordChangedAt = new Date();
    await user.save();

    return res.status(200).json({ success: true, message: 'Đặt lại mật khẩu thành công.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const changePassword = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Missing token' });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Missing fields' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Xác nhận mật khẩu không khớp.' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ message: PASSWORD_RULE_MESSAGE });
    }
    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({ message: 'Mật khẩu mới không được trùng mật khẩu hiện tại.' });
    }

    const user = await User.findById(userId).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.emailVerified !== true) {
      return res.status(403).json({ message: 'Vui lòng xác thực email trước khi đổi mật khẩu.' });
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordChangedAt = new Date();
    await user.save();

    return res.status(200).json({ message: 'Đổi mật khẩu thành công.' });
  } catch (err) {
    return res.status(500).json({ message: 'Change password failed' });
  }
};

const me = async (req, res) => {
  try {
    const user = await ensureUserHasUsername(req.user.id);
    res.status(200).json(toPublicUser(user));
  } catch (err) {
    if (err instanceof UserNotFoundError) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(500).json({ message: 'Failed to fetch user' });
  }
};

const updateMe = async (req, res) => {
  try {
    const { displayName, username, email, bio, avatarUrl } = req.body;
    const user = await updateUserProfile(req.user.id, {
      displayName,
      username,
      email,
      bio,
      avatarUrl,
    });
    res.status(200).json(toPublicUser(user));
  } catch (err) {
    if (err instanceof UserNotFoundError) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (err.name === 'UsernameAlreadyTakenError' || err.message === 'Username already taken') {
      return res.status(409).json({ message: 'Username already taken' });
    }
    if (err?.message === 'Email exists' || err?.code === 'EMAIL_EXISTS') {
      return res.status(409).json({ message: 'Email exists' });
    }
    if (err.message === 'Invalid email') {
      return res.status(400).json({ message: 'Invalid email' });
    }
    if (err.message === 'Invalid username') {
      return res.status(400).json({ message: 'Invalid username' });
    }
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

const sendEmailVerification = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Missing token' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.emailVerified === true) {
      return res.status(200).json({ message: 'Email đã được xác thực.' });
    }

    const otp = generateEmailVerificationOtp();
    user.emailVerificationOtpHash = hashResetToken(otp);
    user.emailVerificationOtpExpires = new Date(Date.now() + EMAIL_VERIFICATION_OTP_TTL_MS);
    await user.save();

    try {
      await sendEmailVerificationOtp({
        to: user.email,
        otp,
      });
    } catch {
      user.emailVerificationOtpHash = undefined;
      user.emailVerificationOtpExpires = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(500).json({ message: 'Không thể gửi mã xác thực email.' });
    }

    return res.status(200).json({ message: 'Mã xác thực đã được gửi đến email hiện tại.' });
  } catch (err) {
    return res.status(500).json({ message: 'Send email verification failed' });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Missing token' });
    }

    const otp = String(req.body?.otp || '').trim();
    if (!otp) {
      return res.status(400).json({ message: 'Vui lòng nhập mã xác thực.' });
    }

    const user = await User.findById(userId).select(
      '+emailVerificationOtpHash +emailVerificationOtpExpires',
    );
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.emailVerified === true) {
      return res.status(200).json({
        message: 'Email đã được xác thực.',
        user: toPublicUser(user),
      });
    }

    const isOtpValid =
      user.emailVerificationOtpHash &&
      user.emailVerificationOtpExpires &&
      user.emailVerificationOtpExpires > new Date() &&
      user.emailVerificationOtpHash === hashResetToken(otp);

    if (!isOtpValid) {
      return res.status(400).json({ message: 'Mã xác thực không hợp lệ hoặc đã hết hạn.' });
    }

    user.emailVerified = true;
    user.emailVerifiedAt = new Date();
    user.emailVerificationOtpHash = undefined;
    user.emailVerificationOtpExpires = undefined;
    await user.save();

    return res.status(200).json({
      message: 'Xác thực email thành công.',
      user: toPublicUser(user),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Verify email failed' });
  }
};

const checkUsernameAvailability = async (req, res) => {
  try {
    const normalizedUsername = normalizeUsername(req.query.username);

    if (!isValidUsername(normalizedUsername)) {
      return res.status(200).json({
        available: false,
        username: normalizedUsername,
        reason: 'invalid',
      });
    }

    if (req.user?.id) {
      const currentUser = await User.findById(req.user.id).select('username').lean();
      const currentUsername = normalizeUsername(currentUser?.username);
      if (currentUsername && currentUsername === normalizedUsername) {
        return res.status(200).json({
          available: true,
          username: normalizedUsername,
          reason: 'self',
        });
      }
    }

    const available = await isUsernameAvailable(normalizedUsername);
    return res.status(200).json({
      available,
      username: normalizedUsername,
      reason: available ? 'available' : 'taken',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to check username availability' });
  }
};

const registerPushToken = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'Token is required' });

    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!user.expoPushTokens) user.expoPushTokens = [];
    if (!user.expoPushTokens.includes(token)) {
      user.expoPushTokens.push(token);
      await user.save();
    }

    res.status(200).json({ message: 'Push token registered successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to register push token' });
  }
};

const unregisterPushToken = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'Token is required' });

    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.expoPushTokens && user.expoPushTokens.includes(token)) {
      user.expoPushTokens = user.expoPushTokens.filter(t => t !== token);
      await user.save();
    }

    res.status(200).json({ message: 'Push token unregistered successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to unregister push token' });
  }
};

const getSettings = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('notificationSettings privacySettings');
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.status(200).json({
      notificationSettings: user.notificationSettings,
      privacySettings: user.privacySettings,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch settings' });
  }
};

const updateSettings = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { notificationSettings, privacySettings } = req.body;

    if (notificationSettings) {
      if (typeof notificationSettings.pushEnabled === 'boolean') user.notificationSettings.pushEnabled = notificationSettings.pushEnabled;
      if (typeof notificationSettings.inAppEnabled === 'boolean') user.notificationSettings.inAppEnabled = notificationSettings.inAppEnabled;
      if (typeof notificationSettings.messageEnabled === 'boolean') user.notificationSettings.messageEnabled = notificationSettings.messageEnabled;
      if (typeof notificationSettings.socialEnabled === 'boolean') user.notificationSettings.socialEnabled = notificationSettings.socialEnabled;
    }

    if (privacySettings) {
      if (['public', 'private'].includes(privacySettings.profileVisibility)) {
        user.privacySettings.profileVisibility = privacySettings.profileVisibility;
      }
      if (['everyone', 'following', 'none'].includes(privacySettings.allowMessagesFrom)) {
        user.privacySettings.allowMessagesFrom = privacySettings.allowMessagesFrom;
      }
      if (typeof privacySettings.showActivityStatus === 'boolean') {
        user.privacySettings.showActivityStatus = privacySettings.showActivityStatus;
      }
    }

    await user.save();

    res.status(200).json({
      notificationSettings: user.notificationSettings,
      privacySettings: user.privacySettings,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update settings' });
  }
};

module.exports = {
  register,
  login,
  verifyAdminGate,
  forgotPassword,
  resetPassword,
  forgotPasswordOtp,
  verifyResetOtp,
  resetPasswordOtp,
  changePassword,
  sendEmailVerification,
  verifyEmail,
  me,
  updateMe,
  checkUsernameAvailability,
  registerPushToken,
  unregisterPushToken,
  getSettings,
  updateSettings,
};
