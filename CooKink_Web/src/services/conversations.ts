import api from '../api/client';
import type { UserProfile, PremiumInfo } from './userService';

export type ConversationUser = Pick<
  UserProfile,
  '_id' | 'id' | 'uid' | 'displayName' | 'name' | 'username' | 'avatarUrl' | 'avatar'
> & {
  premium?: PremiumInfo;
};

export type Conversation = {
  _id: string;
  id: string;
  type: 'direct';
  participantKey: string;
  participants: ConversationUser[];
  otherParticipant: ConversationUser | null;
  lastMessage: unknown | null;
  lastMessageText: string;
  lastMessageAt: string | null;
  unreadCount: number;
  unreadCounts: Record<string, number>;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ConversationListResponse = {
  success: boolean;
  conversations: Conversation[];
};

export type ConversationResponse = {
  success: boolean;
  conversation: Conversation;
};

const toAuthHeader = (token: string) => ({ Authorization: `Bearer ${token}` });

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const toSafeNumber = (value: unknown) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
};

const normalizeConversationUser = (value: unknown): ConversationUser | null => {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const id = toNonEmptyString(source._id) || toNonEmptyString(source.id) || toNonEmptyString(source.uid);
  if (!id) return null;

  const displayName = toNonEmptyString(source.displayName) || toNonEmptyString(source.name);
  const avatarUrl = toNonEmptyString(source.avatarUrl) || toNonEmptyString(source.avatar);

  return {
    _id: id,
    id,
    uid: toNonEmptyString(source.uid) || id,
    displayName,
    name: displayName,
    username: toNonEmptyString(source.username).replace(/^@+/, '').toLowerCase(),
    avatarUrl,
    avatar: avatarUrl,
    premium: source.premium as PremiumInfo | undefined,
  };
};

export const normalizeConversation = (value: unknown): Conversation | null => {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const id = toNonEmptyString(source._id) || toNonEmptyString(source.id);
  if (!id) return null;

  const participants = Array.isArray(source.participants)
    ? source.participants
        .map((participant) => normalizeConversationUser(participant))
        .filter((participant): participant is ConversationUser => Boolean(participant))
    : [];
  const unreadCounts =
    source.unreadCounts && typeof source.unreadCounts === 'object'
      ? Object.entries(source.unreadCounts as Record<string, unknown>).reduce<Record<string, number>>(
          (acc, [key, item]) => {
            acc[key] = toSafeNumber(item);
            return acc;
          },
          {},
        )
      : {};

  return {
    _id: id,
    id,
    type: source.type === 'direct' ? 'direct' : 'direct',
    participantKey: toNonEmptyString(source.participantKey),
    participants,
    otherParticipant: normalizeConversationUser(source.otherParticipant),
    lastMessage: source.lastMessage ?? null,
    lastMessageText: toNonEmptyString(source.lastMessageText),
    lastMessageAt: toNonEmptyString(source.lastMessageAt) || null,
    unreadCount: toSafeNumber(source.unreadCount),
    unreadCounts,
    createdAt: toNonEmptyString(source.createdAt) || null,
    updatedAt: toNonEmptyString(source.updatedAt) || null,
  };
};

const normalizeConversationListResponse = (data: unknown): ConversationListResponse => {
  const source = (data || {}) as Record<string, unknown>;
  return {
    success: Boolean(source.success),
    conversations: Array.isArray(source.conversations)
      ? source.conversations
          .map((conversation) => normalizeConversation(conversation))
          .filter((conversation): conversation is Conversation => Boolean(conversation))
      : [],
  };
};

const normalizeConversationResponse = (data: unknown): ConversationResponse => {
  const source = (data || {}) as Record<string, unknown>;
  const conversation = normalizeConversation(source.conversation);
  if (!conversation) throw new Error('INVALID_CONVERSATION_PAYLOAD');

  return {
    success: Boolean(source.success),
    conversation,
  };
};

export const conversationsApi = {
  listConversations: async (token: string) => {
    const response = await api.get('/conversations', {
      headers: toAuthHeader(token),
    });
    return normalizeConversationListResponse(response.data);
  },

  createDirectConversation: async (userId: string, token: string) => {
    const response = await api.post(`/conversations/direct/${userId}`, null, {
      headers: toAuthHeader(token),
    });
    return normalizeConversationResponse(response.data);
  },

  markConversationRead: async (conversationId: string, token: string) => {
    const response = await api.patch(`/conversations/${conversationId}/read`, null, {
      headers: toAuthHeader(token),
    });
    return normalizeConversationResponse(response.data);
  },
};
