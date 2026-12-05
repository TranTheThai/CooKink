const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

export type UserRole = 'user' | 'admin';

const normalizeRole = (value: unknown): UserRole =>
  String(value || '')
    .trim()
    .toLowerCase() === 'admin'
    ? 'admin'
    : 'user';

const USERNAME_REGEX = /^[a-z0-9_.]{3,24}$/;

const toSafeCount = (value: unknown) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
};

export type UserStats = {
  postsCount: number;
  recipesCount: number;
  followersCount: number;
  followingCount: number;
  friendsCount: number;
};

export type PremiumInfo = {
  isActive: boolean;
  plan: 'monthly' | 'yearly' | null;
  startDate: string | null;
  expireDate: string | null;
  subscriptionId: string | null;
};

export const EMPTY_USER_STATS: UserStats = {
  postsCount: 0,
  recipesCount: 0,
  followersCount: 0,
  followingCount: 0,
  friendsCount: 0,
};

export const EMPTY_PREMIUM_INFO: PremiumInfo = {
  isActive: false,
  plan: null,
  startDate: null,
  expireDate: null,
  subscriptionId: null,
};

const normalizeStats = (value: unknown): UserStats => {
  if (!value || typeof value !== 'object') return { ...EMPTY_USER_STATS };
  const source = value as Record<string, unknown>;

  return {
    postsCount: toSafeCount(source.postsCount),
    recipesCount: toSafeCount(source.recipesCount),
    followersCount: toSafeCount(source.followersCount),
    followingCount: toSafeCount(source.followingCount),
    friendsCount: toSafeCount(source.friendsCount),
  };
};

const normalizePremium = (value: unknown): PremiumInfo => {
  if (!value || typeof value !== 'object') return { ...EMPTY_PREMIUM_INFO };
  const source = value as Record<string, unknown>;
  const rawPlan = toNonEmptyString(source.plan).toLowerCase();
  const plan = rawPlan === 'monthly' || rawPlan === 'yearly' ? rawPlan : null;

  return {
    isActive: Boolean(source.isActive),
    plan,
    startDate: toNonEmptyString(source.startDate) || null,
    expireDate: toNonEmptyString(source.expireDate) || null,
    subscriptionId: toNonEmptyString(source.subscriptionId) || null,
  };
};

export const normalizeUsername = (value: unknown) =>
  toNonEmptyString(value)
    .toLowerCase()
    .replace(/^@+/, '');

export const isValidUsername = (value: unknown) => USERNAME_REGEX.test(normalizeUsername(value));

export const getFallbackUsername = (uid: unknown) => {
  const safeUid = toNonEmptyString(uid);
  const suffix = safeUid ? safeUid.slice(0, 6).toLowerCase() : 'guest';
  return `user_${suffix}`;
};

export const getUsernameOrFallback = (username: unknown, uid: unknown) =>
  isValidUsername(username) ? normalizeUsername(username) : getFallbackUsername(uid);

export const toDisplayUsername = (username: unknown, uid: unknown) =>
  `@${getUsernameOrFallback(username, uid)}`;

export type UserProfile = {
  _id: string;
  id: string;
  uid: string;
  role: UserRole;
  displayName: string;
  name: string;
  username: string;
  email: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  avatarUrl: string;
  avatar: string;
  bio: string;
  stats: UserStats;
  premium: PremiumInfo;
  createdAt: string | null;
  updatedAt: string | null;
};

export const toUserProfile = (value: unknown): UserProfile | null => {
  if (!value || typeof value !== 'object') return null;
  const source = value as {
    id?: unknown;
    uid?: unknown;
    _id?: unknown;
    role?: unknown;
    roles?: unknown;
    displayName?: unknown;
    name?: unknown;
    username?: unknown;
    email?: unknown;
    emailVerified?: unknown;
    emailVerifiedAt?: unknown;
    avatarUrl?: unknown;
    avatar?: unknown;
    bio?: unknown;
    stats?: unknown;
    premium?: unknown;
    createdAt?: unknown;
    updatedAt?: unknown;
  };

  const uid =
    toNonEmptyString(source.uid) || toNonEmptyString(source.id) || toNonEmptyString(source._id);
  if (!uid) return null;

  const displayName = toNonEmptyString(source.displayName) || toNonEmptyString(source.name);
  const avatarUrl = toNonEmptyString(source.avatarUrl) || toNonEmptyString(source.avatar);
  const roleCandidate = Array.isArray(source.roles)
    ? source.roles.find((item) => normalizeRole(item) === 'admin') || source.roles[0]
    : source.role;
  const role = normalizeRole(roleCandidate);

  return {
    _id: uid,
    id: uid,
    uid,
    role,
    displayName,
    name: displayName,
    username: getUsernameOrFallback(source.username, uid),
    email: toNonEmptyString(source.email).toLowerCase(),
    emailVerified: source.emailVerified === true,
    emailVerifiedAt: toNonEmptyString(source.emailVerifiedAt) || null,
    avatarUrl,
    avatar: avatarUrl,
    bio: toNonEmptyString(source.bio),
    stats: normalizeStats(source.stats),
    premium: normalizePremium(source.premium),
    createdAt: toNonEmptyString(source.createdAt) || null,
    updatedAt: toNonEmptyString(source.updatedAt) || null,
  };
};
