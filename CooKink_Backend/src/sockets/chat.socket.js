const { findConversationForUser, isValidObjectId, toIdString } = require('../services/conversationService');
const { ChatValidationError, sendMessageToConversation } = require('../services/messageService');

const toAck = (callback) => (typeof callback === 'function' ? callback : () => {});

const registerChatHandlers = (io, socket) => {
  const currentUserId = toIdString(socket.userId);
  socket.join(`user:${currentUserId}`);

  socket.on('conversation:join', async (payload = {}, callback) => {
    const ack = toAck(callback);
    try {
      const conversationId = toIdString(payload.conversationId);
      if (!isValidObjectId(conversationId)) {
        return ack({ success: false, message: 'Invalid conversation' });
      }

      const conversation = await findConversationForUser(conversationId, currentUserId);
      if (!conversation) {
        return ack({ success: false, message: 'Conversation not found' });
      }

      socket.join(`conversation:${conversationId}`);
      return ack({ success: true });
    } catch (error) {
      console.error('conversation:join failed:', error);
      return ack({ success: false, message: 'Could not join conversation' });
    }
  });

  socket.on('conversation:leave', (payload = {}, callback) => {
    const ack = toAck(callback);
    const conversationId = toIdString(payload.conversationId);
    if (conversationId) {
      socket.leave(`conversation:${conversationId}`);
    }
    return ack({ success: true });
  });

  socket.on('typing:start', (payload = {}) => {
    const conversationId = toIdString(payload.conversationId);
    if (conversationId) {
      socket.to(`conversation:${conversationId}`).emit('typing:update', {
        conversationId,
        userId: currentUserId,
        isTyping: true,
      });
    }
  });

  socket.on('typing:stop', (payload = {}) => {
    const conversationId = toIdString(payload.conversationId);
    if (conversationId) {
      socket.to(`conversation:${conversationId}`).emit('typing:update', {
        conversationId,
        userId: currentUserId,
        isTyping: false,
      });
    }
  });

  socket.on('message:read', async (payload = {}) => {
    const conversationId = toIdString(payload.conversationId);
    if (conversationId) {
      // In a real app we'd update the DB. For now, broadcast the read receipt
      // so the other person knows it's read.
      io.to(`conversation:${conversationId}`).emit('conversation:read', {
        conversationId,
        userId: currentUserId,
        readAt: new Date().toISOString(),
      });
    }
  });

  socket.on('message:send', async (payload = {}, callback) => {
    const ack = toAck(callback);
    try {
      const conversationId = toIdString(payload.conversationId);
      const clientMessageId = toIdString(payload.clientMessageId);

      if (!isValidObjectId(conversationId)) {
        return ack({ success: false, message: 'Invalid conversation' });
      }

      const conversation = await findConversationForUser(conversationId, currentUserId);
      if (!conversation) {
        return ack({ success: false, message: 'Conversation not found' });
      }

      const result = await sendMessageToConversation({
        conversation,
        senderId: currentUserId,
        text: payload.text,
      });

      io.to(`conversation:${conversationId}`).emit('message:new', {
        message: result.message,
        clientMessageId,
      });

      Object.entries(result.conversationPayloadsByUserId).forEach(([participantId, conversationPayload]) => {
        if (!conversationPayload) return;
        io.to(`user:${participantId}`).emit('conversation:updated', {
          conversation: conversationPayload,
        });
      });

      return ack({ success: true, message: result.message });
    } catch (error) {
      if (error instanceof ChatValidationError) {
        return ack({ success: false, message: error.message });
      }

      console.error('message:send failed:', error);
      return ack({ success: false, message: 'Could not send message' });
    }
  });
};

module.exports = registerChatHandlers;
