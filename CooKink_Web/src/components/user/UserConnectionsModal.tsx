import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Plus, Search, UserPlus, Users, UsersRound, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import i18n from '../../i18n';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  EMPTY_RELATIONSHIP,
  followApi,
  type FollowListItem,
  type RelationshipStatus,
} from '../../services/follows';
import { formatCompactNumber } from '../../utils/formatCompactNumber';
import { getProfilePath } from '../../utils/profilePath';
import UserAvatar from '../ui/UserAvatar';
import UserSkeleton from '../ui/skeletons/UserSkeleton';

export type ConnectionTab = 'followers' | 'following' | 'friends';

export type UserConnectionsModalProps = {
  open: boolean;
  onClose: () => void;
  profileUserId: string;
  profileUsername: string;
  initialTab: ConnectionTab;
  followersCount: number;
  followingCount: number;
  friendsCount: number;
  currentUserId: string;
  onCountsChange?: (counts: {
    followersCount?: number;
    followingCount?: number;
    friendsCount?: number;
  }) => void;
};

type ConnectionUser = {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  relationship: RelationshipStatus;
  premium?: { isActive: boolean; plan?: string };
};

type ConnectionMap = Record<ConnectionTab, ConnectionUser[]>;
type BooleanMap = Record<ConnectionTab, boolean>;
type StringMap = Record<ConnectionTab, string>;
type CountMap = Record<ConnectionTab, number>;

const EMPTY_CONNECTIONS: ConnectionMap = {
  followers: [],
  following: [],
  friends: [],
};

const EMPTY_BOOLEAN_MAP: BooleanMap = {
  followers: false,
  following: false,
  friends: false,
};

const EMPTY_STRING_MAP: StringMap = {
  followers: '',
  following: '',
  friends: '',
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toSafeCount = (value: unknown) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
};

const normalizeRelationship = (
  value: RelationshipStatus | null | undefined,
): RelationshipStatus => {
  if (!value) return { ...EMPTY_RELATIONSHIP };
  return {
    ...EMPTY_RELATIONSHIP,
    ...value,
    isOwnProfile: Boolean(value.isOwnProfile),
    isFollowing: Boolean(value.isFollowing),
    isFollowedBy: Boolean(value.isFollowedBy),
    isFriend: Boolean(value.isFriend),
    canMessage: Boolean(value.canMessage),
  };
};

const isFriendRelationship = (relationship: RelationshipStatus) =>
  relationship.isFriend || (relationship.isFollowing && relationship.isFollowedBy);

const mapConnectionItem = (item: FollowListItem, currentUserId: string): ConnectionUser | null => {
  const user = item?.user;
  if (!user || typeof user !== 'object') return null;

  const id =
    toNonEmptyString((user as { _id?: unknown })._id) ||
    toNonEmptyString((user as { id?: unknown }).id) ||
    toNonEmptyString((user as { uid?: unknown }).uid);
  if (!id) return null;

  const displayName =
    toNonEmptyString((user as { displayName?: unknown }).displayName) ||
    toNonEmptyString((user as { name?: unknown }).name) ||
    i18n.t('profile.connections.defaultName');
  const username = toNonEmptyString((user as { username?: unknown }).username).replace(/^@+/, '');
  const avatarUrl =
    toNonEmptyString((user as { avatarUrl?: unknown }).avatarUrl) ||
    toNonEmptyString((user as { avatar?: unknown }).avatar);

  const relationship = normalizeRelationship(item?.relationship);

  return {
    id,
    displayName,
    username,
    avatarUrl,
    relationship: id === currentUserId ? { ...relationship, isOwnProfile: true } : relationship,
    premium: (user as { premium?: { isActive: boolean; plan?: string } }).premium,
  };
};

const mergeUniqueUsers = (users: ConnectionUser[]) => {
  const mapped = new Map<string, ConnectionUser>();
  users.forEach((user) => {
    if (!user.id) return;
    mapped.set(user.id, user);
  });
  return Array.from(mapped.values());
};

const toSearchText = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const updateUserRelationship = (
  users: ConnectionUser[],
  userId: string,
  relationship: RelationshipStatus,
) => users.map((item) => (item.id === userId ? { ...item, relationship } : item));

const filterFriends = (users: ConnectionUser[]) =>
  users.filter((item) => isFriendRelationship(item.relationship));

const TAB_ITEMS: Array<{ key: ConnectionTab; label: string }> = [
  { key: 'followers', label: i18n.t('profile.connections.tabs.followers') },
  { key: 'following', label: i18n.t('profile.connections.tabs.following') },
  { key: 'friends', label: i18n.t('profile.connections.tabs.friends') },
];

const getEmptyState = (tab: ConnectionTab) => {
  if (tab === 'followers') {
    return {
      title: i18n.t('profile.connections.empty.followersTitle'),
      description: i18n.t('profile.connections.empty.followersDescription'),
      icon: UsersRound,
    };
  }

  if (tab === 'following') {
    return {
      title: i18n.t('profile.connections.empty.followingTitle'),
      description: i18n.t('profile.connections.empty.followingDescription'),
      icon: UserPlus,
    };
  }

  return {
    title: i18n.t('profile.connections.empty.friendsTitle'),
    description: i18n.t('profile.connections.empty.friendsDescription'),
    icon: Users,
  };
};

export default function UserConnectionsModal({
  open,
  onClose,
  profileUserId,
  profileUsername,
  initialTab,
  followersCount,
  followingCount,
  friendsCount,
  currentUserId,
  onCountsChange,
}: UserConnectionsModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { info, error: showError } = useToast();

  const [activeTab, setActiveTab] = useState<ConnectionTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [connectionsByTab, setConnectionsByTab] = useState<ConnectionMap>(EMPTY_CONNECTIONS);
  const [loadingByTab, setLoadingByTab] = useState<BooleanMap>(EMPTY_BOOLEAN_MAP);
  const [loadedByTab, setLoadedByTab] = useState<BooleanMap>(EMPTY_BOOLEAN_MAP);
  const [errorByTab, setErrorByTab] = useState<StringMap>(EMPTY_STRING_MAP);
  const [countsByTab, setCountsByTab] = useState<CountMap>({
    followers: toSafeCount(followersCount),
    following: toSafeCount(followingCount),
    friends: toSafeCount(friendsCount),
  });
  const [actionUserId, setActionUserId] = useState('');
  const [dropdownUserId, setDropdownUserId] = useState<string | null>(null);

  const normalizedUsername = toNonEmptyString(profileUsername).replace(/^@+/, '') || 'cookink_user';

  useEffect(() => {
    const handleClickOutside = () => setDropdownUserId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, profileUserId]);

  useEffect(() => {
    setConnectionsByTab(EMPTY_CONNECTIONS);
    setLoadingByTab(EMPTY_BOOLEAN_MAP);
    setLoadedByTab(EMPTY_BOOLEAN_MAP);
    setErrorByTab(EMPTY_STRING_MAP);
    setSearchQuery('');
    setActionUserId('');
    setDropdownUserId(null);
  }, [profileUserId]);

  useEffect(() => {
    setCountsByTab({
      followers: toSafeCount(followersCount),
      following: toSafeCount(followingCount),
      friends: toSafeCount(friendsCount),
    });
  }, [followersCount, followingCount, friendsCount]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose, open]);

  const fetchConnectionTab = useCallback(
    async (tab: 'followers' | 'following') => {
      const pageLimit = 50;
      let page = 1;
      let totalPages = 1;
      const collected: ConnectionUser[] = [];
      let totalCount = 0;

      do {
        const response =
          tab === 'followers'
            ? await followApi.getFollowers(profileUserId, page, pageLimit, token || undefined)
            : await followApi.getFollowing(profileUserId, page, pageLimit, token || undefined);

        const mappedUsers = (Array.isArray(response.users) ? response.users : [])
          .map((item) => mapConnectionItem(item, currentUserId))
          .filter((item): item is ConnectionUser => Boolean(item));

        collected.push(...mappedUsers);
        totalCount = toSafeCount(response.pagination?.total);
        totalPages = Math.max(toSafeCount(response.pagination?.totalPages), 1);
        page += 1;
      } while (page <= totalPages);

      return {
        users: mergeUniqueUsers(collected),
        total: totalCount,
      };
    },
    [currentUserId, profileUserId, token],
  );

  const loadMainConnectionTab = useCallback(
    async (tab: 'followers' | 'following') => {
      setLoadingByTab((prev) => ({ ...prev, [tab]: true }));
      setErrorByTab((prev) => ({ ...prev, [tab]: '' }));

      try {
        const result = await fetchConnectionTab(tab);

        setConnectionsByTab((prev) => ({
          ...prev,
          [tab]: result.users,
          friends: loadedByTab.friends
            ? filterFriends(
                mergeUniqueUsers([
                  ...(tab === 'followers' ? result.users : prev.followers),
                  ...(tab === 'following' ? result.users : prev.following),
                ]),
              )
            : prev.friends,
        }));

        setCountsByTab((prev) => ({
          ...prev,
          [tab]: result.total,
        }));

        setLoadedByTab((prev) => ({ ...prev, [tab]: true }));
      } catch (error: any) {
        setErrorByTab((prev) => ({
          ...prev,
          [tab]:
            error?.response?.data?.message || error?.message || t('profile.connections.loadError'),
        }));
        setLoadedByTab((prev) => ({ ...prev, [tab]: true }));
      } finally {
        setLoadingByTab((prev) => ({ ...prev, [tab]: false }));
      }
    },
    [fetchConnectionTab, loadedByTab.friends],
  );

  const loadFriendsTab = useCallback(async () => {
    setLoadingByTab((prev) => ({ ...prev, friends: true }));
    setErrorByTab((prev) => ({ ...prev, friends: '' }));

    try {
      let followersUsers = connectionsByTab.followers;
      let followingUsers = connectionsByTab.following;
      let nextFollowersCount = countsByTab.followers;
      let nextFollowingCount = countsByTab.following;

      if (!loadedByTab.followers) {
        const followersResult = await fetchConnectionTab('followers');
        followersUsers = followersResult.users;
        nextFollowersCount = followersResult.total;
      }

      if (!loadedByTab.following) {
        const followingResult = await fetchConnectionTab('following');
        followingUsers = followingResult.users;
        nextFollowingCount = followingResult.total;
      }

      const friendsUsers = filterFriends(mergeUniqueUsers([...followersUsers, ...followingUsers]));
      const nextFriendsCount = friendsUsers.length;

      setConnectionsByTab((prev) => ({
        ...prev,
        followers: followersUsers,
        following: followingUsers,
        friends: friendsUsers,
      }));

      setCountsByTab((prev) => ({
        ...prev,
        followers: nextFollowersCount,
        following: nextFollowingCount,
        friends: nextFriendsCount,
      }));

      onCountsChange?.({
        followersCount: nextFollowersCount,
        followingCount: nextFollowingCount,
        friendsCount: nextFriendsCount,
      });

      setLoadedByTab((prev) => ({
        ...prev,
        followers: true,
        following: true,
        friends: true,
      }));
    } catch (error: any) {
      setErrorByTab((prev) => ({
        ...prev,
        friends:
          error?.response?.data?.message ||
          error?.message ||
          t('profile.connections.friendsLoadError'),
      }));
      setLoadedByTab((prev) => ({ ...prev, friends: true }));
    } finally {
      setLoadingByTab((prev) => ({ ...prev, friends: false }));
    }
  }, [
    connectionsByTab.followers,
    connectionsByTab.following,
    countsByTab.followers,
    countsByTab.following,
    fetchConnectionTab,
    loadedByTab.followers,
    loadedByTab.following,
    onCountsChange,
  ]);

  useEffect(() => {
    if (!open || !profileUserId) return;

    if (activeTab === 'friends') {
      if (loadedByTab.friends || loadingByTab.friends) return;
      void loadFriendsTab();
      return;
    }

    if (loadedByTab[activeTab] || loadingByTab[activeTab]) return;
    void loadMainConnectionTab(activeTab);
  }, [
    activeTab,
    loadFriendsTab,
    loadMainConnectionTab,
    loadedByTab,
    loadingByTab,
    open,
    profileUserId,
  ]);

  const filteredUsers = useMemo(() => {
    const users = connectionsByTab[activeTab];
    const normalizedQuery = toSearchText(searchQuery.trim());
    if (!normalizedQuery) return users;

    return users.filter((item) => {
      const displayName = toSearchText(item.displayName);
      const username = toSearchText(item.username);
      return displayName.includes(normalizedQuery) || username.includes(normalizedQuery);
    });
  }, [activeTab, connectionsByTab, searchQuery]);

  const handleFollowAction = useCallback(
    async (user: ConnectionUser) => {
      if (!user.id || actionUserId === user.id) return;
      if (user.id === currentUserId || user.relationship.isOwnProfile || user.relationship.isFriend)
        return;

      if (!token) {
        info({
          title: t('profile.connections.needLoginTitle'),
          message: t('profile.connections.needLoginMessage'),
        });
        navigate('/auth');
        return;
      }

      const wasFollowing = user.relationship.isFollowing;
      setActionUserId(user.id);

      try {
        const response = wasFollowing
          ? await followApi.unfollowUser(user.id, token)
          : await followApi.followUser(user.id, token);
        const nextRelationship = normalizeRelationship(response.relationship);

        let nextFollowers: ConnectionUser[] = [];
        let nextFollowing: ConnectionUser[] = [];
        let nextFriends: ConnectionUser[] = [];

        setConnectionsByTab((prev) => {
          nextFollowers = updateUserRelationship(prev.followers, user.id, nextRelationship);
          nextFollowing = updateUserRelationship(prev.following, user.id, nextRelationship);

          if (profileUserId === currentUserId && wasFollowing && !nextRelationship.isFollowing) {
            nextFollowing = nextFollowing.filter((item) => item.id !== user.id);
          } else if (
            profileUserId === currentUserId &&
            !wasFollowing &&
            nextRelationship.isFollowing &&
            loadedByTab.following &&
            !nextFollowing.some((item) => item.id === user.id)
          ) {
            nextFollowing = [{ ...user, relationship: nextRelationship }, ...nextFollowing];
          }

          const merged = mergeUniqueUsers([...nextFollowers, ...nextFollowing]);
          nextFriends = loadedByTab.friends ? filterFriends(merged) : prev.friends;

          return {
            followers: nextFollowers,
            following: nextFollowing,
            friends: nextFriends,
          };
        });

        if (profileUserId === currentUserId) {
          const followingDelta =
            wasFollowing === nextRelationship.isFollowing
              ? 0
              : nextRelationship.isFollowing
                ? 1
                : -1;

          setCountsByTab((prev) => {
            const nextFollowingCount = Math.max(0, prev.following + followingDelta);
            const nextFriendsCount = loadedByTab.friends ? nextFriends.length : prev.friends;

            onCountsChange?.({
              followingCount: nextFollowingCount,
              friendsCount: nextFriendsCount,
            });

            return {
              ...prev,
              following: nextFollowingCount,
              friends: nextFriendsCount,
            };
          });
        } else if (loadedByTab.friends) {
          setCountsByTab((prev) => ({ ...prev, friends: nextFriends.length }));
        }
      } catch (error: any) {
        showError({
          title: t('profile.connections.followErrorTitle'),
          message:
            error?.response?.data?.message ||
            error?.message ||
            t('profile.connections.tryAgainLater'),
        });
      } finally {
        setActionUserId('');
      }
    },
    [
      actionUserId,
      currentUserId,
      info,
      loadedByTab.following,
      loadedByTab.friends,
      navigate,
      onCountsChange,
      profileUserId,
      showError,
      token,
    ],
  );

  const handleNavigateToProfile = useCallback(
    (targetUser: Pick<ConnectionUser, 'id' | 'username'>) => {
      const profilePath = getProfilePath({
        username: targetUser.username,
        _id: targetUser.id,
      });
      if (!profilePath) return;
      navigate(profilePath);
      onClose();
    },
    [navigate, onClose],
  );

  if (!open) return null;

  const tabIsLoading = loadingByTab[activeTab];
  const tabIsLoaded = loadedByTab[activeTab];
  const tabError = errorByTab[activeTab];
  const hasSearchQuery = searchQuery.trim().length > 0;
  const emptyState = getEmptyState(activeTab);
  const EmptyIcon = emptyState.icon;

  return (
    <div
      className="fixed inset-0 z-[170] flex items-center justify-center bg-slate-950/40 px-3 py-4 backdrop-blur-[3px] sm:px-6 dark:bg-slate-950/60"
      onMouseDown={onClose}
      role="presentation"
    >
      <section
        className="flex mt-[80px] h-auto max-h-[80vh] w-full max-w-[560px] flex-col overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_22px_58px_rgba(15,23,42,0.18)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_22px_58px_rgba(0,0,0,0.5)]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-connections-modal-title"
      >
        <header className="relative px-4 pb-3.5 pt-5 sm:px-6 sm:pb-4 sm:pt-6">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3.5 top-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 sm:right-5 sm:top-5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label={t('profile.connections.closeAria')}
          >
            <X size={18} />
          </button>

          <h2
            id="user-connections-modal-title"
            className="text-center text-[24px] font-black leading-none tracking-tight text-slate-950 dark:text-white"
          >
            {normalizedUsername}
          </h2>
          <p className="mx-auto mt-2.5 max-w-[440px] text-center text-[14px] font-medium text-slate-500 dark:text-slate-400">
            {t('profile.connections.subtitle')}
          </p>
        </header>

        <div className="space-y-2.5 px-4 pb-3.5 sm:px-6 sm:pb-4">
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('profile.connections.searchPlaceholder')}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-[15px] font-semibold text-slate-700 outline-none transition focus:border-violet-300 focus:ring-4 focus:ring-violet-100 placeholder:text-[15px] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-violet-500 dark:focus:ring-violet-900/30 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex w-full items-center border-b border-line dark:border-slate-800">
            {TAB_ITEMS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                  }}
                  className={`relative flex h-10 min-w-0 flex-1 items-center justify-center px-1 text-center text-[15px] font-extrabold transition ${
                    isActive
                      ? 'text-ink after:absolute after:bottom-[-1px] after:left-0 after:h-[2px] after:w-full after:bg-ink dark:text-white dark:after:bg-white'
                      : 'text-muted hover:text-ink dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  <span className="ml-1 shrink-0">
                    {formatCompactNumber(Math.max(0, countsByTab[tab.key]))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-[550px] flex-1 border-t border-slate-200 px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800">
          <div className="connection-list-scroll h-full overflow-y-auto pr-1">
            {tabIsLoading ? (
              <div className="space-y-3.5 pb-1">
                {[...Array(5)].map((_, i) => (
                  <UserSkeleton key={i} />
                ))}
              </div>
            ) : tabError ? (
              <div className="flex min-h-[520px] flex-col items-center justify-center gap-2.5 text-center">
                <p className="max-w-sm text-[13px] font-semibold text-rose-600">{tabError}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'friends') {
                      void loadFriendsTab();
                    } else {
                      void loadMainConnectionTab(activeTab);
                    }
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t('profile.connections.retry')}
                </button>
              </div>
            ) : tabIsLoaded && filteredUsers.length === 0 ? (
              <div className="flex min-h-[520px] items-center justify-center py-2.5">
                <div className="max-w-sm text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400">
                    <EmptyIcon size={22} />
                  </div>
                  <h3 className="mt-3 text-[15px] font-bold text-slate-900 dark:text-white">
                    {hasSearchQuery ? t('profile.connections.searchEmptyTitle') : emptyState.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                    {hasSearchQuery
                      ? t('profile.connections.searchEmptyDescription')
                      : emptyState.description}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 pb-1">
                {filteredUsers.map((user) => {
                  const isOwnProfileRow =
                    user.id === currentUserId || user.relationship.isOwnProfile;
                  const isFriend = isFriendRelationship(user.relationship);
                  const isFollowing = user.relationship.isFollowing;
                  const isActionLoading = actionUserId === user.id;
                  const canToggleFollow = !isOwnProfileRow;

                  const buttonLabel = isOwnProfileRow
                    ? t('profile.connections.you')
                    : isFriend
                      ? t('profile.connections.friend')
                      : isFollowing
                        ? t('profile.connections.followingAction')
                        : t('profile.connections.followAction');

                  const buttonClass = isOwnProfileRow
                    ? 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400'
                    : isFriend
                      ? 'border-purple-200 bg-purple-100 text-purple-700 dark:border-purple-900/50 dark:bg-purple-900/30 dark:text-purple-400'
                      : isFollowing
                        ? 'border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900/50 dark:bg-violet-900/20 dark:text-violet-400'
                        : 'border-transparent bg-gradient-to-r from-violet-500 to-blue-500 text-white shadow-[0_10px_18px_rgba(99,102,241,0.24)] dark:shadow-none';

                  return (
                    <article
                      key={user.id}
                      className="flex min-h-[90px] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 transition hover:bg-slate-50 sm:px-4 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleNavigateToProfile(user)}
                          className="shrink-0 transition hover:opacity-80"
                        >
                          <UserAvatar
                            src={user.avatarUrl}
                            name={`${user.displayName}|${user.id}`}
                            size="md"
                            className="h-12 w-12 text-[14px] ring-1 ring-slate-200 dark:ring-slate-800"
                            isPremium={user.premium?.isActive as boolean | undefined}
                          />
                        </button>
                        <div className="flex min-w-0 flex-1 flex-col items-start">
                          <button
                            type="button"
                            onClick={() => handleNavigateToProfile(user)}
                            className="max-w-full truncate text-left text-[18px] font-bold leading-tight text-slate-950 hover:underline dark:text-white"
                          >
                            {user.displayName}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNavigateToProfile(user)}
                            className="mt-0.5 max-w-full truncate text-left text-[13px] font-semibold text-slate-500 hover:underline dark:text-slate-400"
                          >
                            {user.username || t('profile.connections.usernameFallback')}
                          </button>
                        </div>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isFriend) {
                              setDropdownUserId((prev) => (prev === user.id ? null : user.id));
                            } else if (canToggleFollow) {
                              void handleFollowAction(user);
                            }
                          }}
                          disabled={!canToggleFollow || isActionLoading}
                          className={`inline-flex h-9 min-w-[106px] items-center justify-center gap-1 rounded-lg border px-2.5 text-[13px] font-bold transition ${buttonClass} ${
                            !canToggleFollow || isActionLoading
                              ? 'cursor-not-allowed opacity-80'
                              : 'hover:brightness-105'
                          }`}
                        >
                          {isActionLoading ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : isFriend ? (
                            <Users size={16} />
                          ) : isFollowing ? (
                            <Check size={16} />
                          ) : (
                            <Plus size={16} />
                          )}
                          {isActionLoading ? t('profile.connections.processing') : buttonLabel}
                        </button>

                        {dropdownUserId === user.id && isFriend && (
                          <div className="absolute right-0 top-full z-10 mt-1.5 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_10px_22px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_10px_22px_rgba(0,0,0,0.4)]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDropdownUserId(null);
                                void handleFollowAction(user);
                              }}
                              className="w-full px-4 py-2.5 text-left text-[13px] font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                            >
                              Huỷ follow
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
