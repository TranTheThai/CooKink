const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    uid: { type: String, unique: true, sparse: true, index: true },
    name: { type: String, trim: true },
    displayName: { type: String, trim: true },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false },
    emailVerifiedAt: { type: Date },
    emailVerificationOtpHash: { type: String, select: false },
    emailVerificationOtpExpires: { type: Date, select: false },
    passwordHash: { type: String, required: true },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    passwordResetOtpHash: { type: String, select: false },
    passwordResetOtpExpires: { type: Date, select: false },
    passwordResetOtpLastSentAt: { type: Date, select: false },
    passwordResetOtpAttempts: { type: Number, default: 0, select: false },
    passwordChangedAt: { type: Date },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    avatarUrl: { type: String },
    bio: { type: String, default: '' },
    expoPushTokens: [{ type: String }],
    notificationSettings: {
      pushEnabled: { type: Boolean, default: true },
      inAppEnabled: { type: Boolean, default: true },
      messageEnabled: { type: Boolean, default: true },
      socialEnabled: { type: Boolean, default: true },
    },
    privacySettings: {
      profileVisibility: { type: String, enum: ['public', 'private'], default: 'public' },
      allowMessagesFrom: { type: String, enum: ['everyone', 'following', 'none'], default: 'everyone' },
      showActivityStatus: { type: Boolean, default: true },
    },
    stats: {
      postsCount: { type: Number, default: 0, min: 0 },
      recipesCount: { type: Number, default: 0, min: 0 },
      followersCount: { type: Number, default: 0, min: 0 },
      followingCount: { type: Number, default: 0, min: 0 },
      friendsCount: { type: Number, default: 0, min: 0 },
    },
    premium: {
      isActive: {
        type: Boolean,
        default: false,
      },
      plan: {
        type: String,
        enum: ['monthly', 'yearly'],
        default: null,
      },
      startDate: {
        type: Date,
        default: null,
      },
      expireDate: {
        type: Date,
        default: null,
      },
      subscriptionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        default: null,
      },
    },
    warningCount: {
      type: Number,
      default: 0,
    },
    aiUsage: {
      dateKey: { type: String, default: null },
      count: { type: Number, default: 0 },
    },
    searchHistory: [
      {
        keyword: {
          type: String,
          trim: true,
          maxlength: 100,
        },
        searchedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

userSchema.index({ 'premium.isActive': 1 });
userSchema.index({ 'premium.expireDate': 1 });

module.exports = mongoose.model('User', userSchema);
