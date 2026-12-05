const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/authController');
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/admin-gate', verifyAdminGate);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/forgot-password-otp', forgotPasswordOtp);
router.post('/verify-reset-otp', verifyResetOtp);
router.post('/reset-password-otp', resetPasswordOtp);
router.patch('/change-password', requireAuth, changePassword);
router.post('/send-email-verification', requireAuth, sendEmailVerification);
router.post('/verify-email', requireAuth, verifyEmail);
router.get('/me', requireAuth, me);
router.get('/username-availability', optionalAuth, checkUsernameAvailability);
router.patch('/me', requireAuth, updateMe);
router.post('/push-token', requireAuth, registerPushToken);
router.delete('/push-token', requireAuth, unregisterPushToken);
router.get('/settings', requireAuth, getSettings);
router.patch('/settings', requireAuth, updateSettings);

module.exports = router;
