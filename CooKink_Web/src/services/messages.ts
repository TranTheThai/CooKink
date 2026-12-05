import api from '../api/client';
import type { ConversationUser } from './conversations';

export type ChatMessage = {
  _id: string;
  id: string;
  conversationId: string;
  senderId: string;
  sender: ConversationUser | null;
  text: string;
  readBy: Array<{ userId: string; readAt: string | null }>;
  createdAt: string | null;
  updatedAt: string | null;
  clientMessageId?: string;
  pending?: boolean;
  failed?: boolean;
};

export type MessageListResponse = {
  success: boolean;
  messages: ChatMessage[];
  pagination: {
    limit: number;
    before: string | null;
    hasMore: boolean;
  };
};

const toAuthHeader = (token: string) => ({ Authorization: `Bearer ${token}` });

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const normalizeSender = (value: unknown): ConversationUser | null => {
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
    premium: source.premium as any,
  };
};

export const normalizeMessage = (value: unknown): ChatMessage | null => {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const id = toNonEmptyString(source._id) || toNonEmptyString(source.id);
  const conversationId = toNonEmptyString(source.conversationId);
  const senderId = toNonEmptyString(source.senderId);
  if (!id || !conversationId || !senderId) return null;

  return {
    _id: id,
    id,
    conversationId,
    senderId,
    sender: normalizeSender(source.sender),
    text: toNonEmptyString(source.text),
    readBy: Array.isArray(source.readBy)
      ? source.readBy
          .map((item) => {
            const readItem = item as Record<string, unknown>;
            return {
              userId: toNonEmptyString(readItem.userId),
              readAt: toNonEmptyString(readItem.readAt) || null,
            };
          })
          .filter((item) => item.userId)
      : [],
    createdAt: toNonEmptyString(source.createdAt) || null,
    updatedAt: toNonEmptyString(source.updatedAt) || null,
  };
};

const normalizeMessageListResponse = (data: unknown): MessageListResponse => {
  const source = (data || {}) as Record<string, unknown>;
  const paginationSource = (source.pagination || {}) as Record<string, unknown>;

  return {
    success: Boolean(source.success),
    messages: Array.isArray(source.messages)
      ? source.messages
          .map((message) => normalizeMessage(message))
          .filter((message): message is ChatMessage => Boolean(message))
      : [],
    pagination: {
      limit: Number(paginationSource.limit || 50),
      before: toNonEmptyString(paginationSource.before) || null,
      hasMore: Boolean(paginationSource.hasMore),
    },
  };
};

export const messagesApi = {
  listMessages: async (
    conversationId: string,
    token: string,
    options: { before?: string; limit?: number } = {},
  ) => {
    const response = await api.get(`/conversations/${conversationId}/messages`, {
      params: options,
      headers: toAuthHeader(token),
    });
    return normalizeMessageListResponse(response.data);
  },
};
