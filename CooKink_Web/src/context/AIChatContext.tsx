import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import type {
  AIChatHistoryItem,
  AIChatReplyPayload,
  AIChatScreenContext,
  AIUsage,
} from '../services/aiChat';
import { assistAI } from '../services/aiChat';
import { useAuth } from './AuthContext';

type AIChatRole = 'user' | 'assistant';

export interface AIChatMessage {
  id: string;
  role: AIChatRole;
  text: string;
  createdAt: string;
  payload?: AIChatReplyPayload | null;
  isError?: boolean;
}

interface SendMessageOptions {
  overrideScreenContext?: AIChatScreenContext | null;
}

interface AIChatContextValue {
  messages: AIChatMessage[];
  isSending: boolean;
  error: string | null;
  screenContext: AIChatScreenContext | null;
  isWidgetOpen: boolean;
  draftMessage: string;
  usage: AIUsage | null;
  setScreenContext: (context: AIChatScreenContext | null) => void;
  setWidgetOpen: (isOpen: boolean) => void;
  setDraftMessage: (text: string) => void;
  openWidget: () => void;
  closeWidget: () => void;
  toggleWidget: () => void;
  sendMessage: (text: string, options?: SendMessageOptions) => Promise<void>;
  clearConversation: () => void;
}

const AIChatContext = createContext<AIChatContextValue | undefined>(undefined);
const MAX_HISTORY_FOR_API = 8;

const makeMessageId = () => `ai-msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getCurrentTimeLabel = () =>
  new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

const buildInitialMessages = (welcomeText: string): AIChatMessage[] => [
  {
    id: makeMessageId(),
    role: 'assistant',
    createdAt: getCurrentTimeLabel(),
    text: welcomeText,
  },
];

const mapToHistoryPayload = (messages: AIChatMessage[]): AIChatHistoryItem[] =>
  messages.slice(-MAX_HISTORY_FOR_API).map((item) => ({
    role: item.role,
    content: item.text,
  }));

export const AIChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const getWelcomeText = useCallback(() => t('ai.chat.welcomeMessage'), [t]);
  const [messages, setMessages] = useState<AIChatMessage[]>(() =>
    buildInitialMessages(getWelcomeText()),
  );
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [screenContext, setScreenContextState] = useState<AIChatScreenContext | null>({
    screen: 'general',
    route: '/',
  });
  const [isWidgetOpen, setWidgetOpenState] = useState(false);
  const [draftMessage, setDraftMessageState] = useState('');
  const [usage, setUsage] = useState<AIUsage | null>(null);
  const messagesRef = useRef<AIChatMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const setScreenContext = useCallback((context: AIChatScreenContext | null) => {
    setScreenContextState(context);
  }, []);

  const setWidgetOpen = useCallback((isOpen: boolean) => {
    setWidgetOpenState(isOpen);
  }, []);

  const setDraftMessage = useCallback((text: string) => {
    setDraftMessageState(text);
  }, []);

  const openWidget = useCallback(() => {
    setWidgetOpenState(true);
  }, []);

  const closeWidget = useCallback(() => {
    setWidgetOpenState(false);
  }, []);

  const toggleWidget = useCallback(() => {
    setWidgetOpenState((prev) => !prev);
  }, []);

  const clearConversation = useCallback(() => {
    setMessages(buildInitialMessages(getWelcomeText()));
    setError(null);
  }, [getWelcomeText]);

  const sendMessage = useCallback(
    async (text: string, options?: SendMessageOptions) => {
      const prompt = text.trim();
      if (!prompt) return;

      const userMessage: AIChatMessage = {
        id: makeMessageId(),
        role: 'user',
        text: prompt,
        createdAt: getCurrentTimeLabel(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsSending(true);
      setError(null);

      try {
        const effectiveContext = options?.overrideScreenContext ?? screenContext;
        const historyPayload = mapToHistoryPayload([...messagesRef.current, userMessage]);
        const replyPayload = await assistAI({
          prompt,
          screenContext: effectiveContext,
          history: historyPayload,
          token,
        });

        const replyText = replyPayload?.reply || '';
        if (replyPayload?.usage) {
          setUsage(replyPayload.usage);
        }

        const aiMessage: AIChatMessage = {
          id: makeMessageId(),
          role: 'assistant',
          text: replyText,
          createdAt: getCurrentTimeLabel(),
          payload: replyPayload || null,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } catch (err: any) {
        const errorMessage = err?.response?.data?.message || err?.message || t('ai.chat.sendMessageFailed');
        const usageData = err?.response?.data?.usage;
        
        const errorMsg: AIChatMessage = {
          id: makeMessageId(),
          role: 'assistant',
          text: errorMessage,
          createdAt: getCurrentTimeLabel(),
          isError: true,
          payload: { reply: errorMessage, type: 'fallback', usage: usageData }
        };
        setMessages((prev) => [...prev, errorMsg]);
        if (usageData) {
          setUsage(usageData);
        }
      } finally {
        setIsSending(false);
      }
    },
    [screenContext, t, token],
  );

  const value = useMemo(
    () => ({
      messages,
      isSending,
      error,
      screenContext,
      isWidgetOpen,
      draftMessage,
      usage,
      setScreenContext,
      setWidgetOpen,
      setDraftMessage,
      openWidget,
      closeWidget,
      toggleWidget,
      sendMessage,
      clearConversation,
    }),
    [
      messages,
      isSending,
      error,
      screenContext,
      isWidgetOpen,
      draftMessage,
      usage,
      setScreenContext,
      setWidgetOpen,
      setDraftMessage,
      openWidget,
      closeWidget,
      toggleWidget,
      sendMessage,
      clearConversation,
    ],
  );

  return <AIChatContext.Provider value={value}>{children}</AIChatContext.Provider>;
};

export const useAIChat = () => {
  const context = useContext(AIChatContext);
  if (!context) {
    throw new Error('useAIChat must be used within AIChatProvider');
  }
  return context;
};
