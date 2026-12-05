import { useState, useEffect } from 'react';
import { listConversations } from '../services/messages';
import { onConversationUpdated } from '../services/socket';

// Shared internal state (singleton pattern)
let conversationUnreadMap: Record<string, number> = {};
let listeners: Set<Function> = new Set();
let isHydrated = false;
let socketListenerAttached = false;

const notifyListeners = () => {
  const total = Object.values(conversationUnreadMap).reduce((acc, curr) => acc + (curr || 0), 0);
  listeners.forEach(listener => listener(total));
};

export const messageUnreadStore = {
  get count() {
    return Object.values(conversationUnreadMap).reduce((acc, curr) => acc + (curr || 0), 0);
  },
  hydrate: async (token: string) => {
    if (isHydrated) return;
    try {
      const conversations = await listConversations(token);
      conversationUnreadMap = {};
      conversations.forEach(c => {
        conversationUnreadMap[c._id] = c.unreadCount || 0;
      });
      isHydrated = true;
      notifyListeners();
    } catch (e) {
      console.error('Failed to hydrate message unread count:', e);
    }
  },
  setUnread: (conversationId: string, unreadCount: number) => {
    if (conversationUnreadMap[conversationId] !== unreadCount) {
      conversationUnreadMap[conversationId] = unreadCount || 0;
      notifyListeners();
    }
  },
  clearUnread: (conversationId: string) => {
    if (conversationUnreadMap[conversationId] !== 0) {
      conversationUnreadMap[conversationId] = 0;
      notifyListeners();
    }
  },
  reset: () => {
    conversationUnreadMap = {};
    isHydrated = false;
    notifyListeners();
  }
};

const attachSocketListener = () => {
  if (socketListenerAttached) return;
  const handler = (payload: any) => {
    if (payload?.conversation?._id && typeof payload.conversation.unreadCount === 'number') {
      messageUnreadStore.setUnread(payload.conversation._id, payload.conversation.unreadCount);
    }
  };
  onConversationUpdated(handler);
  socketListenerAttached = true;
};

export const useMessageUnreadCount = (token?: string | null) => {
  const [count, setCount] = useState(messageUnreadStore.count);

  useEffect(() => {
    if (token) {
      messageUnreadStore.hydrate(token);
      attachSocketListener();
    } else {
      messageUnreadStore.reset();
    }
  }, [token]);

  useEffect(() => {
    const listener = (newCount: number) => setCount(newCount);
    listeners.add(listener);
    
    // Make sure state is up-to-date initially
    setCount(messageUnreadStore.count);
    
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    count,
    refresh: () => token && messageUnreadStore.hydrate(token),
    clearConversationUnread: messageUnreadStore.clearUnread,
    setConversationUnread: messageUnreadStore.setUnread,
  };
};
