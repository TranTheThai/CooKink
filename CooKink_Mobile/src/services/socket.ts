import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config/env';

// Base URL usually includes /api, so we remove it for socket connection
const SOCKET_URL = API_BASE_URL.replace(/\/api$/, '');

let socket: Socket | null = null;
const eventListeners: Record<string, Set<Function>> = {};

export const connectSocket = (token: string) => {
  if (socket) {
    if (socket.connected) return socket;
    socket.disconnect();
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
  });

  // Re-attach listeners
  Object.keys(eventListeners).forEach((event) => {
    eventListeners[event].forEach((callback) => {
      socket?.on(event, callback as any);
    });
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  // Clear listeners on manual disconnect (logout) to avoid leak for next user
  Object.keys(eventListeners).forEach(key => {
    eventListeners[key].clear();
  });
};

export const getSocket = () => socket;

export const onNotificationNew = (callback: (data: any) => void) => {
  if (!eventListeners['new_notification']) {
    eventListeners['new_notification'] = new Set();
  }
  eventListeners['new_notification'].add(callback);
  
  if (socket) {
    socket.on('new_notification', callback);
  }
};

export const offNotificationNew = (callback: (data: any) => void) => {
  if (eventListeners['new_notification']) {
    eventListeners['new_notification'].delete(callback);
  }
  if (socket) {
    socket.off('new_notification', callback);
  }
};

// --- CHAT SOCKET HELPERS ---

const addListener = (event: string, callback: Function) => {
  if (!eventListeners[event]) eventListeners[event] = new Set();
  eventListeners[event].add(callback);
  if (socket) socket.on(event, callback as any);
};

const removeListener = (event: string, callback: Function) => {
  if (eventListeners[event]) eventListeners[event].delete(callback);
  if (socket) socket.off(event, callback as any);
};

export const joinConversation = (conversationId: string): Promise<boolean> => {
  return new Promise((resolve) => {
    if (!socket?.connected) return resolve(false);
    socket.emit('conversation:join', { conversationId }, (res: any) => resolve(res?.success || false));
  });
};

export const leaveConversation = (conversationId: string): Promise<boolean> => {
  return new Promise((resolve) => {
    if (!socket?.connected) return resolve(false);
    socket.emit('conversation:leave', { conversationId }, (res: any) => resolve(res?.success || false));
  });
};

export const sendMessage = (conversationId: string, text: string, clientMessageId: string): Promise<{ success: boolean; message?: any | string }> => {
  return new Promise((resolve) => {
    if (!socket?.connected) return resolve({ success: false, message: 'Chưa kết nối được máy chủ tin nhắn.' });
    
    const timeout = setTimeout(() => resolve({ success: false, message: 'Gửi tin nhắn quá hạn.' }), 10000);

    socket.emit('message:send', { conversationId, text, clientMessageId }, (res: any) => {
      clearTimeout(timeout);
      resolve({ success: res?.success || false, message: res?.message });
    });
  });
};

export const onMessageNew = (callback: (payload: any) => void) => addListener('message:new', callback);
export const offMessageNew = (callback: (payload: any) => void) => removeListener('message:new', callback);

export const onConversationUpdated = (callback: (payload: any) => void) => addListener('conversation:updated', callback);
export const offConversationUpdated = (callback: (payload: any) => void) => removeListener('conversation:updated', callback);

export const emitTypingStart = (conversationId: string) => {
  if (socket?.connected) socket.emit('typing:start', { conversationId });
};

export const emitTypingStop = (conversationId: string) => {
  if (socket?.connected) socket.emit('typing:stop', { conversationId });
};

export const emitMessageRead = (conversationId: string) => {
  if (socket?.connected) socket.emit('message:read', { conversationId });
};

export const onTypingUpdate = (callback: (payload: any) => void) => addListener('typing:update', callback);
export const offTypingUpdate = (callback: (payload: any) => void) => removeListener('typing:update', callback);

export const onConversationRead = (callback: (payload: any) => void) => addListener('conversation:read', callback);
export const offConversationRead = (callback: (payload: any) => void) => removeListener('conversation:read', callback);
