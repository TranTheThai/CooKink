const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Username = require('../models/Username');
const Subscription = require('../models/Subscription');

const USERNAME_PREFIX = 'cook_';
const USERNAME_REGEX = /^[a-z0-9_.]{3,24}$/;
const MAX_USERNAME_GENERATION_ATTEMPTS = 50;
const RESET_PREMIUM_PAYLOAD = {
  'premium.isActive': false,
  'premium.plan': null,
  'premium.startDate': null,
  'premium.expireDate': null,
  'premium.subscriptionId': null,
};
const EMPTY_PREMIUM = {
  isActive: false,
  plan: null,
  startDate: null,
  expireDate: null,
  subscriptionId: null,
};

class UsernameAlreadyTakenError extends Error {
  constructor(message = 'Username already taken') {
    super(message);
    this.name = 'UsernameAlreadyTakenError';
  }
}

class UserNotFoundError extends Error {
  constructor(message = 'User not found') {
    super(message);
    this.name = 'UserNotFoundError';
  }
}

const toNonEmptyString = (value) => (typeof value === 'string' ? value.trim() : '');

const toUidString = (uid) => {
  if (uid === null || uid === undefined) return '';
  return String(uid).trim();
};

const toPlainObject = (value) =>
  value && typeof value.toObject === 'function' ? value.toObject() : value;

const normalizeUsername = (value) =>
  toNonEmptyString(value)
    .toLowerCase()
    .replace(/^@+/, '');

const isValidUsername = (value) => USERNAME_REGEX.test(normalizeUsername(value));

const getDisplayName = (userLike) =>
  toNonEmptyString(userLike?.displayName) || toNonEmptyString(userLike?.name);

const toSafeCount = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
};

const toStats = (statsLike) => {
  const source = statsLike && typeof statsLike === 'object' ? statsLike : {};
  return {
    postsCount: toSafeCount(source.postsCount),
    recipesCount: toSafeCount(source.recipesCount),
    followersCount: toSafeCount(source.followersCount),
    followingCount: toSafeCount(source.followingCount),
    friendsCount: toSafeCount(source.friendsCount),
  };
};

const toPremiumCache = (premiumLike) => {
  const source = premiumLike && typeof premiumLike === 'object' ? premiumLike : {};
  return {
    isActive: Boolean(source.isActive),
    plan: ['monthly', 'yearly'].includes(source.plan) ? source.plan : null,
    startDate: source.startDate || null,
    expireDate: source.expireDate || null,
    subscriptionId: source.subscriptionId || null,
  };
};

const hasExpiredPremium = (premiumLike) => {
  if (!premiumLike?.isActive || !premiumLike.expireDate) return false;
  const expireDate = new Date(premiumLike.expireDate);
  return Number.isFinite(expireDate.getTime()) && expireDate <= new Date();
};

const refreshUserPremiumStatus = async (userLikeOrId) => {
  const inputIsObject = userLikeOrId && typeof userLikeOrId === 'object';
  const userLike = inputIsObject ? userLikeOrId : await User.findById(userLikeOrId);
  if (!userLike) throw new UserNotFoundError();

  const user = toPlainObject(userLike);
  if (!hasExpiredPremium(user.premium)) return user;

  const userId = user._id || user.id;
  const subscriptionId = user.premium?.subscriptionId || null;

  await Promise.all([
    subscriptionId
      ? Subscription.updateOne(
          { _id: subscriptionId, status: 'active' },
          { $set: { status: 'expired' } },
        )
      : Promise.resolve(),
    User.updateOne({ _id: userId }, { $set: RESET_PREMIUM_PAYLOAD }),
  ]);

  return {
    ...user,
    premium: { ...EMPTY_PREMIUM },
  };
};

const toPublicUser = (userLike) => {
  if (!userLike || typeof userLike !== 'object') return null;

  const userId = toUidString(userLike._id || userLike.id || userLike.uid);
  const uid = toUidString(userLike.uid || userId);
  const displayName = getDisplayName(userLike);
  const normalizedUsername = normalizeUsername(userLike.username);
  const username =
    normalizedUsername || (uid ? `user_${uid.slice(0, 6).toLowerCase()}` : '');
  const avatarUrl = toNonEmptyString(userLike.avatarUrl);

  return {
    _id: userId,
    id: userId,
    uid,
    role: toNonEmptyString(userLike.role).toLowerCase() === 'admin' ? 'admin' : 'user',
    displayName,
    name: displayName,
    username,
    avatarUrl,
    avatar: avatarUrl,
    email: toNonEmptyString(userLike.email).toLowerCase(),
    emailVerified: userLike.emailVerified === true,
    emailVerifiedAt: userLike.emailVerifiedAt || null,
    bio: toNonEmptyString(userLike.bio),
    stats: toStats(userLike.stats),
    premium: toPremiumCache(userLike.premium),
    createdAt: userLike.createdAt || null,
    updatedAt: userLike.updatedAt || null,
  };
};

const generateUsername = () => {
  const randomNumber = crypto.randomInt(100_000_000, 1_000_000_000);
  return `${USERNAME_PREFIX}${randomNumber}`;
};

const isUsernameAvailable = async (username) => {
  const normalized = normalizeUsername(username);
  if (!isValidUsername(normalized)) return false;

  const [reservation, existingUser] = await Promise.all([
    Username.findById(normalized).lean(),
    User.findOne({ username: normalized }).select('_id').lean(),
  ]);

  return !reservation && !existingUser;
};

const reserveUsername = async (uid, username) => {
  const normalizedUid = toUidString(uid);
  if (!normalizedUid) {
    throw new Error('Missing uid');
  }

  const normalized = normalizeUsername(username);
  if (!isValidUsername(normalized)) {
    throw new Error('Invalid username');
  }

  try {
    return await Username.create({
      _id: normalized,
      uid: normalizedUid,
      createdAt: new Date(),
    });
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await Username.findById(normalized).lean();
      if (existing && toUidString(existing.uid) === normalizedUid) {
        return existing;
      }
      throw new UsernameAlreadyTakenError();
    }
    throw error;
  }
};

const reserveGeneratedUsername = async (uid) => {
  for (let attempt = 0; attempt < MAX_USERNAME_GENERATION_ATTEMPTS; attempt += 1) {
    const candidate = generateUsername();
    try {
      await reserveUsername(uid, candidate);
      return candidate;
    } catch (error) {
      if (error instanceof UsernameAlreadyTakenError) {
        continue;
      }
      throw error;
    }
  }
  throw new Error('Unable to generate unique username');
};

const createUserProfile = async ({
  displayName,
  email,
  passwordHash,
  avatarUrl = '',
  bio = '',
}) => {
  const normalizedEmail = toNonEmptyString(email).toLowerCase();
  const normalizedDisplayName = toNonEmptyString(displayName);

  if (!normalizedDisplayName || !normalizedEmail || !passwordHash) {
    throw new Error('Missing fields');
  }

  const existingEmail = await User.findOne({ email: normalizedEmail }).select('_id').lean();
  if (existingEmail) {
    const duplicateError = new Error('Email exists');
    duplicateError.code = 'EMAIL_EXISTS';
    throw duplicateError;
  }

  const objectId = new mongoose.Types.ObjectId();
  const uid = objectId.toString();
  const username = await reserveGeneratedUsername(uid);

  try {
    return await User.create({
      _id: objectId,
      uid,
      displayName: normalizedDisplayName,
      name: normalizedDisplayName,
      username,
      avatarUrl: toNonEmptyString(avatarUrl),
      email: normalizedEmail,
      emailVerified: false,
      bio: toNonEmptyString(bio),
      passwordHash,
    });
  } catch (error) {
    await Username.deleteOne({ _id: username, uid }).catch(() => null);

    if (error?.code === 11000 && error?.keyPattern?.email) {
      const duplicateError = new Error('Email exists');
      duplicateError.code = 'EMAIL_EXISTS';
      throw duplicateError;
    }

    throw error;
  }
};

const ensureUserHasUsername = async (uid) => {
  const normalizedUid = toUidString(uid);
  if (!normalizedUid) throw new Error('Missing uid');

  const user = await User.findById(normalizedUid);
  if (!user) throw new UserNotFoundError();

  const canonicalUid = toUidString(user._id);
  const desiredDisplayName = getDisplayName(user) || `user_${canonicalUid.slice(0, 6)}`;
  const updates = {};

  if (toUidString(user.uid) !== canonicalUid) updates.uid = canonicalUid;
  if (toNonEmptyString(user.displayName) !== desiredDisplayName) updates.displayName = desiredDisplayName;
  if (toNonEmptyString(user.name) !== desiredDisplayName) updates.name = desiredDisplayName;

  let finalUsername = '';
  const currentUsername = normalizeUsername(user.username);
  const canUseCurrentUsername = isValidUsername(currentUsername);

  if (canUseCurrentUsername) {
    try {
      await reserveUsername(canonicalUid, currentUsername);
      finalUsername = currentUsername;
    } catch (error) {
      if (error instanceof UsernameAlreadyTakenError) {
        finalUsername = await reserveGeneratedUsername(canonicalUid);
      } else {
        throw error;
      }
    }
  } else {
    finalUsername = await reserveGeneratedUsername(canonicalUid);
  }

  if (toNonEmptyString(user.username) !== finalUsername) {
    updates.username = finalUsername;
  }

  if (Object.keys(updates).length > 0) {
    await User.updateOne({ _id: user._id }, { $set: updates });
    const updatedUser = await User.findById(user._id).lean();
    return refreshUserPremiumStatus(updatedUser);
  }

  return refreshUserPremiumStatus(user);
};

const updateUserProfile = async (uid, { displayName, username, email, bio, avatarUrl }) => {
  const normalizedUid = toUidString(uid);
  if (!normalizedUid) throw new Error('Missing uid');

  const user = await User.findById(normalizedUid);
  if (!user) throw new UserNotFoundError();

  const updates = {};
  const unsets = {};
  const normalizedDisplayName = toNonEmptyString(displayName);
  if (normalizedDisplayName) {
    updates.displayName = normalizedDisplayName;
    updates.name = normalizedDisplayName;
  }

  if (typeof bio === 'string') {
    updates.bio = bio.trim();
  }

  if (typeof avatarUrl === 'string') {
    updates.avatarUrl = avatarUrl.trim();
  }

  if (typeof email === 'string') {
    const normalizedEmail = toNonEmptyString(email).toLowerCase();
    if (!normalizedEmail) {
      throw new Error('Invalid email');
    }

    if (normalizedEmail !== toNonEmptyString(user.email).toLowerCase()) {
      const existingEmail = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      })
        .select('_id')
        .lean();
      if (existingEmail) {
        const duplicateError = new Error('Email exists');
        duplicateError.code = 'EMAIL_EXISTS';
        throw duplicateError;
      }

      updates.email = normalizedEmail;
      updates.emailVerified = false;
      unsets.emailVerifiedAt = '';
      unsets.emailVerificationOtpHash = '';
      unsets.emailVerificationOtpExpires = '';
    }
  }

  const requestedUsername = normalizeUsername(username);
  if (requestedUsername && requestedUsername !== normalizeUsername(user.username)) {
    if (!isValidUsername(requestedUsername)) {
      throw new Error('Invalid username');
    }
    await reserveUsername(normalizedUid, requestedUsername);
    updates.username = requestedUsername;
  }

  if (Object.keys(updates).length === 0 && Object.keys(unsets).length === 0) {
    return user.toObject();
  }

  updates.updatedAt = new Date();
  const updatePayload = { $set: updates };
  if (Object.keys(unsets).length > 0) {
    updatePayload.$unset = unsets;
  }
  await User.updateOne({ _id: user._id }, updatePayload);

  return User.findById(user._id).lean();
};

module.exports = {
  generateUsername,
  isUsernameAvailable,
  reserveUsername,
  createUserProfile,
  ensureUserHasUsername,
  updateUserProfile,
  refreshUserPremiumStatus,
  toPublicUser,
  normalizeUsername,
  isValidUsername,
  UsernameAlreadyTakenError,
  UserNotFoundError,
};
