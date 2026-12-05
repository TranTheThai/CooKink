const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const { sendToUser } = require('../sockets');
const {
  USER_SELECT,
  getParticipantIds,
  isParticipant,
  toConversationPayload,
  toIdString,
  toPublicConversationUser,
} = require('./conversationService');

class ChatValidationError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'ChatValidationError';
    this.statusCode = statusCode;
  }
}

const normalizeMessageText = (value) => String(value || '').trim();

const validateMessageText = (value) => {
  const text = normalizeMessageText(value);
  if (!text) throw new ChatValidationError('Message text is required');
  if (text.length > 2000) throw new ChatValidationError('Message text is too long');
  return text;
};

const toReadByPayload = (items) =>
  Array.isArray(items)
    ? items
        .map((item) => ({
          userId: toIdString(item?.userId),
          readAt: item?.readAt || null,
        }))
        .filter((item) => item.userId)
    : [];

const toMessagePayload = (messageLike) => {
  const message =
    messageLike && typeof messageLike.toObject === 'function' ? messageLike.toObject() : messageLike;
  if (!message) return null;

  const sender =
    message.senderId && typeof message.senderId === 'object'
      ? toPublicConversationUser(message.senderId)
      : null;

  return {
    _id: toIdString(message._id),
    id: toIdString(message._id),
    conversationId: toIdString(message.conversationId),
    senderId: sender?._id || toIdString(message.senderId),
    sender,
    text: String(message.text || ''),
    readBy: toReadByPayload(message.readBy),
    createdAt: message.createdAt || null,
    updatedAt: message.updatedAt || null,
  };
};

const sendMessageToConversation = async ({ conversation, senderId, text }) => {
  const normalizedSenderId = toIdString(senderId);
  const normalizedText = validateMessageText(text);

  if (!conversation || !isParticipant(conversation, normalizedSenderId)) {
    throw new ChatValidationError('You are not a participant in this conversation', 403);
  }

  const now = new Date();
  const message = await Message.create({
    conversationId: conversation._id,
    senderId: normalizedSenderId,
    text: normalizedText,
    readBy: [{ userId: normalizedSenderId, readAt: now }],
  });

  const participantIds = getParticipantIds(conversation);
  const unreadIncrements = participantIds.reduce((acc, participantId) => {
    if (participantId !== normalizedSenderId) {
      acc[`unreadCounts.${participantId}`] = 1;
    }
    return acc;
  }, {});

  const update = {
    $set: {
      lastMessage: message._id,
      lastMessageText: normalizedText,
      lastMessageAt: message.createdAt || now,
      [`unreadCounts.${normalizedSenderId}`]: 0,
    },
  };

  if (Object.keys(unreadIncrements).length > 0) {
    update.$inc = unreadIncrements;
  }

  // Create notifications for other participants
  for (const participantId of participantIds) {
    if (participantId !== normalizedSenderId) {
      const notif = await Notification.create({
        recipient: participantId,
        sender: normalizedSenderId,
        type: 'NEW_MESSAGE',
        targetType: 'message',
        targetId: message._id,
        entityType: 'message',
        entityId: message._id,
        metadata: {
          excerpt: normalizedText.substring(0, 50) + (normalizedText.length > 50 ? '...' : '')
        }
      });
      
      const populatedNotif = await Notification.findById(notif._id).populate('sender', 'name avatar avatarUrl username');
      sendToUser(participantId, "new_notification", populatedNotif);
    }
  }

  const updatedConversation = await Conversation.findByIdAndUpdate(conversation._id, update, {
    new: true,
  })
    .populate('participants', USER_SELECT)
    .populate('lastMessage');

  await message.populate('senderId', USER_SELECT);

  return {
    message: toMessagePayload(message),
    conversation: updatedConversation,
    conversationPayloadsByUserId: participantIds.reduce((acc, participantId) => {
      acc[participantId] = toConversationPayload(updatedConversation, participantId);
      return acc;
    }, {}),
  };
};

module.exports = {
  ChatValidationError,
  validateMessageText,
  toMessagePayload,
  sendMessageToConversation,
};
