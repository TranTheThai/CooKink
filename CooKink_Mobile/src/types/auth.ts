export type AuthRole = 'admin' | 'user';

export type AuthUserStats = {
  postsCount: number;
  recipesCount: number;
  followersCount: number;
  followingCount: number;
  friendsCount: number;
};

export type AuthUserPremium = {
  isActive: boolean;
  plan: 'monthly' | 'yearly' | null;
  startDate: string | null;
  expireDate: string | null;
  subscriptionId: string | null;
};

export type AuthUser = {
  _id: string;
  id: string;
  uid: string;
  role: AuthRole;
  displayName: string;
  name: string;
  username: string;
  avatarUrl: string;
  avatar: string;
  email: string;
  bio: string;
  stats: AuthUserStats;
  premium: AuthUserPremium;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AuthResponse = {
  user: AuthUser | null;
  token: string;
};

const emptyStats: AuthUserStats = {
  postsCount: 0,
  recipesCount: 0,
  followersCount: 0,
  followingCount: 0,
  friendsCount: 0,
};

const emptyPremium: AuthUserPremium = {
  isActive: false,
  plan: null,
  startDate: null,
  expireDate: null,
  subscriptionId: null,
};

const toStringValue = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const toNumberValue = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
};

export const normalizeAuthUser = (value: unknown): AuthUser | null => {
  if (!value || typeof value !== 'object') return null;

  const source = value as Record<string, any>;
  const id = toStringValue(source.id || source._id || source.uid);
  if (!id) return null;

  const displayName = toStringValue(source.displayName || source.name);
  const username = toStringValue(source.username);
  const avatarUrl = toStringValue(source.avatarUrl || source.avatar);
  const statsSource = source.stats && typeof source.stats === 'object' ? source.stats : {};
  const premiumSource = source.premium && typeof source.premium === 'object' ? source.premium : {};
  const premiumPlan = premiumSource.plan === 'monthly' || premiumSource.plan === 'yearly'
    ? premiumSource.plan
    : null;

  return {
    _id: id,
    id,
    uid: toStringValue(source.uid) || id,
    role: source.role === 'admin' ? 'admin' : 'user',
    displayName,
    name: displayName,
    username,
    avatarUrl,
    avatar: avatarUrl,
    email: toStringValue(source.email).toLowerCase(),
    bio: toStringValue(source.bio),
    stats: {
      postsCount: toNumberValue(statsSource.postsCount),
      recipesCount: toNumberValue(statsSource.recipesCount),
      followersCount: toNumberValue(statsSource.followersCount),
      followingCount: toNumberValue(statsSource.followingCount),
      friendsCount: toNumberValue(statsSource.friendsCount),
    },
    premium: {
      ...emptyPremium,
      isActive: Boolean(premiumSource.isActive),
      plan: premiumPlan,
      startDate: toStringValue(premiumSource.startDate) || null,
      expireDate: toStringValue(premiumSource.expireDate) || null,
      subscriptionId: toStringValue(premiumSource.subscriptionId) || null,
    },
    createdAt: toStringValue(source.createdAt) || null,
    updatedAt: toStringValue(source.updatedAt) || null,
  };
};

export const normalizeAuthResponse = (value: unknown): AuthResponse => {
  if (!value || typeof value !== 'object') {
    throw new Error('Phản hồi đăng nhập không hợp lệ.');
  }

  const source = value as Record<string, unknown>;
  const token = toStringValue(source.token);
  if (!token) throw new Error('Không nhận được phiên đăng nhập hợp lệ.');

  return {
    token,
    user: normalizeAuthUser(source.user),
  };
};

export { emptyStats, emptyPremium };
