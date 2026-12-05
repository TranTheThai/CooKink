import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export type ToastVariant = 'info' | 'success' | 'error';

interface ToastPayload {
  title: string;
  message?: string;
  duration?: number;
}

interface ToastRecord extends ToastPayload {
  id: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (variant: ToastVariant, payload: ToastPayload) => void;
  info: (payload: ToastPayload) => void;
  success: (payload: ToastPayload) => void;
  error: (payload: ToastPayload) => void;
}

const DEFAULT_DURATION = 2200;
const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const toneByVariant: Record<ToastVariant, { card: string; title: string; text: string }> = {
  info: {
    card: 'rgba(17,24,39,0.9)',
    title: '#FFFFFF',
    text: 'rgba(255,255,255,0.85)',
  },
  success: {
    card: 'rgba(16,185,129,0.94)',
    title: '#FFFFFF',
    text: 'rgba(255,255,255,0.9)',
  },
  error: {
    card: 'rgba(239,68,68,0.94)',
    title: '#FFFFFF',
    text: 'rgba(255,255,255,0.9)',
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastRecord | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (!timeoutRef.current) return;
    clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  };

  const hideToast = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [opacity]);

  const showToast = useCallback(
    (variant: ToastVariant, payload: ToastPayload) => {
      clearTimer();
      setToast({
        id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        variant,
        title: payload.title,
        message: payload.message,
        duration: payload.duration ?? DEFAULT_DURATION,
      });

      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();

      timeoutRef.current = setTimeout(() => {
        hideToast();
      }, payload.duration ?? DEFAULT_DURATION);
    },
    [hideToast, opacity],
  );

  const value = useMemo(
    () => ({
      showToast,
      info: (payload: ToastPayload) => showToast('info', payload),
      success: (payload: ToastPayload) => showToast('success', payload),
      error: (payload: ToastPayload) => showToast('error', payload),
    }),
    [showToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View style={[styles.container, { opacity }]} pointerEvents="none">
          <View style={[styles.card, { backgroundColor: toneByVariant[toast.variant].card }]}> 
            <Text style={[styles.title, { color: toneByVariant[toast.variant].title }]}>
              {toast.title}
            </Text>
            {toast.message ? (
              <Text style={[styles.message, { color: toneByVariant[toast.variant].text }]}> 
                {toast.message}
              </Text>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 62,
    left: 14,
    right: 14,
    zIndex: 120,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  message: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
});
