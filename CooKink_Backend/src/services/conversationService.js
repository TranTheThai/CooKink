const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');

const USER_SELECT = '_id uid displayName name username avatarUrl premium';

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return String(value._id);
  if (typeof value === 'object' && value.id) return String(value.id);
  return String(value);
};

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

const getParticipantKey = (userAId, userBId) =>
  [toIdString(userAId), toIdString(userBId)].sort().join(':');

const toPlainObject = (value) =>
  value && typeof value.toObject === 'function' ? value.toObject() : value;

const toPublicConversationUser = (userLike) => {
  const user = toPlainObject(userLike);
  if (!user) return null;

  const id = toIdString(user._id || user.id || user.uid);
  const displayName = String(user.displayName || user.name || '').trim();
  const username = String(user.username || '').trim().replace(/^@+/, '').toLowerCase();
  const avatarUrl = String(user.avatarUrl || user.avatar || '').trim();

  return {
    _id: id,
    id,
    uid: String(user.uid || id),
    displayName,
    name: displayName,
    username,
    avatarUrl,
    avatar: avatarUrl,
  };
};

const getParticipantIds = (conversationLike) => {
  const conversation = toPlainObject(conversationLike);
  return Array.isArray(conversation?.participants)
    ? conversation.participants.map((participant) => toIdString(participant)).filter(Boolean)
    : [];
};

const isParticipant = (conversationLike, userId) => {
  const normalizedUserId = toIdString(userId);
  return Boolean(normalizedUserId) && getParticipantIds(conversationLike).includes(normalizedUserId);
};

const getOtherParticipantId = (conversationLike, userId) => {
  const normalizedUserId = toIdString(userId);
  return getParticipantIds(conversationLike).find((participantId) => participantId !== normalizedUserId) || '';
};

const getMapValue = (mapLike, key) => {
  if (!mapLike || !key) return 0;
  if (typeof mapLike.get === 'function') return Number(mapLike.get(key) || 0);
  return Number(mapLike[key] || 0);
};

const normalizeUnreadCounts = (conversationLike) => {
  const conversation = toPlainObject(conversationLike);
  const source = conversation?.unreadCounts || {};

  if (source instanceof Map) {
    return Object.fromEntries(
      Array.from(source.entries()).map(([key, value]) => [String(key), Math.max(Number(value || 0), 0)]),
    );
  }

  if (typeof source === 'object') {
    return Object.entries(source).reduce((acc, [key, value]) => {
      acc[String(key)] = Math.max(Number(value || 0), 0);
      return acc;
    }, {});
  }

  return {};
};

const toConversationPayload = (conversationLike, currentUserId) => {
  const conversation = toPlainObject(conversationLike);
  if (!conversation) return null;

  const normalizedCurrentUserId = toIdString(currentUserId);
  const participants = Array.isArray(conversation.participants)
    ? conversation.participants.map((participant) => toPublicConversationUser(participant)).filter(Boolean)
    : [];
  const otherParticipant =
    participants.find((participant) => participant._id !== normalizedCurrentUserId) || null;
  const unreadCounts = normalizeUnreadCounts(conversation);

  return {
    _id: toIdString(conversation._id),
    id: toIdString(conversation._id),
    type: conversation.type || 'direct',
    participantKey: conversation.participantKey || '',
    participants,
    otherParticipant,
    lastMessage: conversation.lastMessage || null,
    lastMessageText: String(conversation.lastMessageText || ''),
    lastMessageAt: conversation.lastMessageAt || null,
    unreadCount: Math.max(getMapValue(conversation.unreadCounts, normalizedCurrentUserId), 0),
    unreadCounts,
    createdAt: conversation.createdAt || null,
    updatedAt: conversation.updatedAt || null,
  };
};

const populateConversation = (query) =>
  query.populate('participants', USER_SELECT).populate('lastMessage');

const findConversationForUser = async (conversationId, userId) => {
  if (!isValidObjectId(conversationId)) return null;
  return Conversation.findOne({
    _id: conversationId,
    participants: userId,
  });
};

const findPopulatedConversationForUser = async (conversationId, userId) => {
  const conversation = await findConversationForUser(conversationId, userId);
  if (!conversation) return null;
  await conversation.populate('participants', USER_SELECT);
  await conversation.populate('lastMessage');
  return conversation;
};

module.exports = {
  USER_SELECT,
  toIdString,
  isValidObjectId,
  getParticipantKey,
  getParticipantIds,
  isParticipant,
  getOtherParticipantId,
  toPublicConversationUser,
  toConversationPayload,
  populateConversation,
  findConversationForUser,
  findPopulatedConversationForUser,
};
