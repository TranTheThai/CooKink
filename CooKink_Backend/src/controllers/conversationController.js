const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { isMutualFollow } = require('../services/friendshipService');
const {
  USER_SELECT,
  findConversationForUser,
  findPopulatedConversationForUser,
  getParticipantKey,
  isValidObjectId,
  populateConversation,
  toConversationPayload,
  toIdString,
} = require('../services/conversationService');
const { toMessagePayload } = require('../services/messageService');

const toSafeLimit = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return 50;
  return Math.min(Math.max(parsed, 1), 100);
};

const getCurrentUserId = (req) => toIdString(req.user?.id || req.user?._id || req.user?.uid);

const listConversations = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);

    const conversations = await populateConversation(
      Conversation.find({ participants: currentUserId }).sort({
        lastMessageAt: -1,
        updatedAt: -1,
      }),
    );

    return res.status(200).json({
      success: true,
      conversations: conversations
        .map((conversation) => toConversationPayload(conversation, currentUserId))
        .filter(Boolean),
    });
  } catch (error) {
    console.error('listConversations failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách cuộc trò chuyện.',
    });
  }
};

const createOrGetDirectConversation = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const targetUserId = toIdString(req.params.userId);

    if (!isValidObjectId(targetUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Người dùng không hợp lệ.',
      });
    }

    if (currentUserId === targetUserId) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể nhắn tin với chính mình.',
      });
    }

    const targetUser = await User.findById(targetUserId).select('_id privacySettings').lean();
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const allowMessagesFrom = targetUser.privacySettings?.allowMessagesFrom || 'everyone';
    
    if (allowMessagesFrom === 'none') {
      return res.status(403).json({
        success: false,
        code: 'MESSAGE_PRIVACY_BLOCKED',
        message: 'Người dùng này hiện không nhận tin nhắn.',
      });
    }

    if (allowMessagesFrom === 'following') {
      const canMessage = await isMutualFollow(currentUserId, targetUserId);
      if (!canMessage) {
        return res.status(403).json({
          success: false,
          code: 'MESSAGE_PRIVACY_BLOCKED',
          message: 'Người dùng này hiện không nhận tin nhắn.',
        });
      }
    }

    const participantKey = getParticipantKey(currentUserId, targetUserId);
    let conversation = await Conversation.findOne({ participantKey });

    if (!conversation) {
      conversation = await Conversation.create({
        type: 'direct',
        participants: [currentUserId, targetUserId],
        participantKey,
        unreadCounts: {
          [currentUserId]: 0,
          [targetUserId]: 0,
        },
      });
    }

    await conversation.populate('participants', USER_SELECT);
    await conversation.populate('lastMessage');

    return res.status(200).json({
      success: true,
      conversation: toConversationPayload(conversation, currentUserId),
    });
  } catch (error) {
    if (error?.code === 11000) {
      try {
        const currentUserId = getCurrentUserId(req);
        const targetUserId = toIdString(req.params.userId);
        const conversation = await Conversation.findOne({
          participantKey: getParticipantKey(currentUserId, targetUserId),
        })
          .populate('participants', USER_SELECT)
          .populate('lastMessage');

        if (conversation) {
          return res.status(200).json({
            success: true,
            conversation: toConversationPayload(conversation, currentUserId),
          });
        }
      } catch (lookupError) {
        console.error('createOrGetDirectConversation duplicate lookup failed:', lookupError);
      }
    }

    console.error('createOrGetDirectConversation failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể tạo cuộc trò chuyện.',
    });
  }
};

const resolveBeforeDate = async (before) => {
  const beforeValue = String(before || '').trim();
  if (!beforeValue) return null;

  if (isValidObjectId(beforeValue)) {
    const message = await Message.findById(beforeValue).select('createdAt').lean();
    return message?.createdAt || null;
  }

  const parsedDate = new Date(beforeValue);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
};

const getConversationMessages = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const conversationId = toIdString(req.params.conversationId);

    if (!isValidObjectId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: 'Cuộc trò chuyện không hợp lệ.',
      });
    }

    const conversation = await findConversationForUser(conversationId, currentUserId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy cuộc trò chuyện.',
      });
    }

    const limit = toSafeLimit(req.query.limit);
    const beforeDate = await resolveBeforeDate(req.query.before);
    const filter = { conversationId };
    if (beforeDate) {
      filter.createdAt = { $lt: beforeDate };
    }

    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('senderId', USER_SELECT);

    return res.status(200).json({
      success: true,
      messages: messages
        .reverse()
        .map((message) => toMessagePayload(message))
        .filter(Boolean),
      pagination: {
        limit,
        before: beforeDate || null,
        hasMore: messages.length === limit,
      },
    });
  } catch (error) {
    console.error('getConversationMessages failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể lấy tin nhắn.',
    });
  }
};

const markConversationRead = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const conversationId = toIdString(req.params.conversationId);

    if (!isValidObjectId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: 'Cuộc trò chuyện không hợp lệ.',
      });
    }

    const conversation = await findConversationForUser(conversationId, currentUserId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy cuộc trò chuyện.',
      });
    }

    await Conversation.updateOne(
      { _id: conversationId, participants: currentUserId },
      { $set: { [`unreadCounts.${currentUserId}`]: 0 } },
    );

    const updatedConversation = await findPopulatedConversationForUser(conversationId, currentUserId);

    return res.status(200).json({
      success: true,
      conversation: toConversationPayload(updatedConversation, currentUserId),
    });
  } catch (error) {
    console.error('markConversationRead failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể cập nhật trạng thái đã đọc.',
    });
  }
};

module.exports = {
  listConversations,
  createOrGetDirectConversation,
  getConversationMessages,
  markConversationRead,
};
