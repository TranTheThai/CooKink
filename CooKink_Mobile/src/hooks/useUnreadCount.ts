import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUnreadCount } from '../services/notifications';
import { AppState } from 'react-native';
import { connectSocket, disconnectSocket, onNotificationNew, offNotificationNew } from '../services/socket';

// Global state
let globalCount = 0;
let globalToken: string | null = null;
let pollInterval: NodeJS.Timeout | null = null;
const listeners = new Set<(count: number) => void>();

export const unreadCountEmitter = {
  subscribe(listener: (count: number) => void) {
    listeners.add(listener);
    listener(globalCount); // Send current immediately
    return () => { listeners.delete(listener); };
  },
  emit(count: number) {
    globalCount = count;
    listeners.forEach(listener => listener(count));
  },
  increment() {
    globalCount += 1;
    listeners.forEach(listener => listener(globalCount));
  },
  decrement() {
    if (globalCount > 0) {
      globalCount -= 1;
      listeners.forEach(listener => listener(globalCount));
    }
  }
};

const doFetch = async () => {
  if (!globalToken) return;
  try {
    const data = await getUnreadCount(globalToken);
    let count = 0;
    if (typeof data === 'number') count = data;
    else if (data && typeof data.count === 'number') count = data.count;
    else if (data && typeof (data as any).unreadCount === 'number') count = (data as any).unreadCount;
    else if (data && (data as any).data && typeof (data as any).data.count === 'number') count = (data as any).data.count;
    
    unreadCountEmitter.emit(count);
  } catch (e) {
    // ignore
  }
};

const handleNewNotification = (_data: any) => {
  unreadCountEmitter.increment();
};

const startPolling = (token: string) => {
  globalToken = token;
  if (pollInterval) clearInterval(pollInterval);
  
  connectSocket(token);
  onNotificationNew(handleNewNotification);

  // Initial fetch
  doFetch();
  
  // Fallback Polling every 60s
  pollInterval = setInterval(() => {
    doFetch();
  }, 60000);
};

const stopPolling = () => {
  if (pollInterval) clearInterval(pollInterval);
  pollInterval = null;
  globalToken = null;
  globalCount = 0;
  
  offNotificationNew(handleNewNotification);
  disconnectSocket();

  listeners.forEach(listener => listener(0));
};

// Listen to AppState globally
AppState.addEventListener('change', nextAppState => {
  if (nextAppState === 'active' && globalToken) {
    doFetch();
  }
});

export function useUnreadCount() {
  const { token, isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(globalCount);

  // Auth/Token dependency
  useEffect(() => {
    if (isAuthenticated && token) {
      if (globalToken !== token) {
        startPolling(token);
      }
    } else if (!token && globalToken) {
      // Only stop if we actually lost the token (logout)
      stopPolling();
    }
  }, [token, isAuthenticated]);

  // Sync state
  useEffect(() => {
    const unsubscribe = unreadCountEmitter.subscribe((newCount) => {
      setUnreadCount(newCount);
    });
    return unsubscribe;
  }, []);

  const fetchCount = useCallback(() => {
    if (token) doFetch();
  }, [token]);

  return { unreadCount, fetchCount };
}
