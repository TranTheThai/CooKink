import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ChatPanel from '../../components/messages/ChatPanel';
import ConversationSidebar from '../../components/messages/ConversationSidebar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  conversationsApi,
  normalizeConversation,
  type Conversation,
  type ConversationUser,
} from '../../services/conversations';
import { messagesApi, normalizeMessage, type ChatMessage } from '../../services/messages';
import { connectSocket, disconnectSocket, getSocket } from '../../services/socket';

type MessageAck = {
  success: boolean;
  message?: unknown;
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const getConversationTimestamp = (conversation: Conversation) =>
  new Date(conversation.lastMessageAt || conversation.updatedAt || conversation.createdAt || 0).getTime();

const sortConversations = (items: Conversation[]) =>
  [...items].sort((a, b) => getConversationTimestamp(b) - getConversationTimestamp(a));

const upsertConversation = (
  conversations: Conversation[],
  nextConversation: Conversation,
  activeConversationId = '',
) => {
  const normalizedNext =
    activeConversationId && nextConversation._id === activeConversationId
      ? { ...nextConversation, unreadCount: 0 }
      : nextConversation;
  const existingIndex = conversations.findIndex((item) => item._id === normalizedNext._id);
  const next =
    existingIndex >= 0
      ? conversations.map((item) => (item._id === normalizedNext._id ? { ...item, ...normalizedNext } : item))
      : [normalizedNext, ...conversations];
  return sortConversations(next);
};

const upsertMessage = (
  messages: ChatMessage[],
  nextMessage: ChatMessage,
  clientMessageId?: string,
) => {
  const replacement: ChatMessage = {
    ...nextMessage,
    clientMessageId: clientMessageId || nextMessage.clientMessageId,
    pending: false,
    failed: false,
  };
  const clientIndex = clientMessageId
    ? messages.findIndex((message) => message.clientMessageId === clientMessageId)
    : -1;
  if (clientIndex >= 0) {
    return messages.map((message, index) => (index === clientIndex ? replacement : message));
  }

  const serverIndex = messages.findIndex((message) => message._id === nextMessage._id);
  if (serverIndex >= 0) {
    return messages.map((message, index) => (index === serverIndex ? replacement : message));
  }

  return [...messages, replacement];
};

const toConversationUser = (user: ReturnType<typeof useAuth>['user']): ConversationUser | null => {
  if (!user) return null;
  const id = user._id || user.id || user.uid;
  if (!id) return null;
  return {
    _id: id,
    id,
    uid: user.uid || id,
    displayName: user.displayName || user.name || '',
    name: user.name || user.displayName || '',
    username: user.username || '',
    avatarUrl: user.avatarUrl || user.avatar || '',
    avatar: user.avatar || user.avatarUrl || '',
  };
};

const makeClientMessageId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `client-${crypto.randomUUID()}`;
  }
  return `client-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const MessagesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, user } = useAuth();
  const { error: showError } = useToast();
  const selectedConversationId = toNonEmptyString(searchParams.get('conversationId'));
  const currentUserId = user?._id || user?.id || user?.uid || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchValue, setSearchValue] = useState('');
  const [isConversationsLoading, setIsConversationsLoading] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);

  const tokenRef = useRef(token);
  const selectedConversationIdRef = useRef(selectedConversationId);
  const currentUserIdRef = useRef(currentUserId);
  const currentUserRef = useRef(user);

  useEffect(() => {
    tokenRef.current = token;
    selectedConversationIdRef.current = selectedConversationId;
    currentUserIdRef.current = currentUserId;
    currentUserRef.current = user;
  }, [currentUserId, selectedConversationId, token, user]);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation._id === selectedConversationId) || null,
    [conversations, selectedConversationId],
  );

  const visibleConversations = useMemo(() => {
    const term = searchValue.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) => {
      const other = conversation.otherParticipant;
      const name = [other?.displayName, other?.name, other?.username, conversation.lastMessageText]
        .map((value) => String(value || '').toLowerCase())
        .join(' ');
      return name.includes(term);
    });
  }, [conversations, searchValue]);

  const updateConversationQuery = useCallback(
    (conversationId: string) => {
      const nextParams = new URLSearchParams(searchParams);
      if (conversationId) nextParams.set('conversationId', conversationId);
      else nextParams.delete('conversationId');
      setSearchParams(nextParams, { replace: false });
    },
    [searchParams, setSearchParams],
  );

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!tokenRef.current || !conversationId) return;

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation._id === conversationId ? { ...conversation, unreadCount: 0 } : conversation,
        ),
      );

      try {
        const response = await conversationsApi.markConversationRead(conversationId, tokenRef.current);
        setConversations((prev) => upsertConversation(prev, response.conversation, conversationId));
      } catch {
        // Local read state is still useful; the next server update will reconcile it.
      }
    },
    [],
  );

  useEffect(() => {
    if (!token) {
      navigate('/auth', { replace: true });
      return;
    }

    let cancelled = false;
    setIsConversationsLoading(true);

    const loadConversations = async () => {
      try {
        const response = await conversationsApi.listConversations(token);
        if (cancelled) return;
        setConversations(sortConversations(response.conversations));
      } catch (error: any) {
        if (cancelled) return;
        showError({
          title: t('messages.errors.loadChatsTitle'),
          message: error?.response?.data?.message || error?.message || t('messages.errors.tryAgainLater'),
        });
      } finally {
        if (!cancelled) setIsConversationsLoading(false);
      }
    };

    void loadConversations();

    return () => {
      cancelled = true;
    };
  }, [navigate, showError, t, token]);

  useEffect(() => {
    if (!token) return undefined;

    const socket = connectSocket(token);

    const handleNewMessage = (payload: { message?: unknown; clientMessageId?: string }) => {
      const nextMessage = normalizeMessage(payload?.message);
      if (!nextMessage) return;
      if (nextMessage.conversationId !== selectedConversationIdRef.current) return;

      setMessages((prev) => upsertMessage(prev, nextMessage, payload.clientMessageId));

      if (nextMessage.senderId !== currentUserIdRef.current) {
        void markConversationRead(nextMessage.conversationId);
      }
    };

    const handleConversationUpdated = (payload: { conversation?: unknown }) => {
      const nextConversation = normalizeConversation(payload?.conversation);
      if (!nextConversation) return;
      setConversations((prev) =>
        upsertConversation(prev, nextConversation, selectedConversationIdRef.current),
      );
    };

    socket.on('message:new', handleNewMessage);
    socket.on('conversation:updated', handleConversationUpdated);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('conversation:updated', handleConversationUpdated);
      disconnectSocket();
    };
  }, [markConversationRead, token]);

  useEffect(() => {
    if (!token || !selectedConversationId) {
      setMessages([]);
      return undefined;
    }

    let cancelled = false;
    const socket = getSocket();
    socket?.emit('conversation:join', { conversationId: selectedConversationId });
    setIsMessagesLoading(true);

    const loadMessages = async () => {
      try {
        const response = await messagesApi.listMessages(selectedConversationId, token, { limit: 50 });
        if (cancelled) return;
        setMessages(response.messages);
        void markConversationRead(selectedConversationId);
      } catch (error: any) {
        if (cancelled) return;
        setMessages([]);
        showError({
          title: t('messages.errors.loadMessagesTitle'),
          message: error?.response?.data?.message || error?.message || t('messages.errors.tryAgainLater'),
        });
      } finally {
        if (!cancelled) setIsMessagesLoading(false);
      }
    };

    void loadMessages();

    return () => {
      cancelled = true;
      getSocket()?.emit('conversation:leave', { conversationId: selectedConversationId });
    };
  }, [markConversationRead, selectedConversationId, showError, t, token]);

  const handleSendMessage = useCallback(
    (text: string) => {
      const socket = getSocket();
      const activeConversationId = selectedConversationIdRef.current;
      const senderId = currentUserIdRef.current;
      const sender = toConversationUser(currentUserRef.current);

      if (!socket || !activeConversationId || !senderId) {
        showError({
          title: t('messages.errors.sendMessageTitle'),
          message: t('messages.errors.reconnectAndTryAgain'),
        });
        return;
      }

      if (text.length > 2000) {
        showError({
          title: t('messages.errors.messageTooLongTitle'),
          message: t('messages.errors.messageTooLongMessage'),
        });
        return;
      }

      const clientMessageId = makeClientMessageId();
      const now = new Date().toISOString();
      const optimisticMessage: ChatMessage = {
        _id: clientMessageId,
        id: clientMessageId,
        conversationId: activeConversationId,
        senderId,
        sender,
        text,
        readBy: [{ userId: senderId, readAt: now }],
        createdAt: now,
        updatedAt: now,
        clientMessageId,
        pending: true,
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      socket.emit(
        'message:send',
        {
          conversationId: activeConversationId,
          text,
          clientMessageId,
        },
        (response: MessageAck) => {
          if (response?.success) {
            const serverMessage = normalizeMessage(response.message);
            if (serverMessage) {
              setMessages((prev) => upsertMessage(prev, serverMessage, clientMessageId));
            }
            return;
          }

          setMessages((prev) =>
            prev.map((message) =>
              message.clientMessageId === clientMessageId
                ? { ...message, pending: false, failed: true }
                : message,
            ),
          );
          showError({
            title: t('messages.errors.sendMessageTitle'),
            message: response?.message ? String(response.message) : t('messages.errors.tryAgainLater'),
          });
        },
      );
    },
    [showError, t],
  );

  return (
    <div
      className="messages-page flex w-full overflow-hidden bg-white dark:bg-[#101827]"
      style={{ height: 'calc(100dvh - var(--ck-header-h, 88px))' }}
    >
      <div className="messages-shell grid h-full min-h-0 w-full min-w-0 grid-cols-1 overflow-hidden border-y border-[#e7eaf3] dark:border-[#2f3b58] md:grid-cols-[360px_minmax(0,1fr)]">
        <ConversationSidebar
          conversations={visibleConversations}
          selectedConversationId={selectedConversationId}
          searchValue={searchValue}
          loading={isConversationsLoading}
          onSearchChange={setSearchValue}
          onSelectConversation={updateConversationQuery}
          className={`${selectedConversationId ? 'hidden md:flex' : 'flex'}`}
        />
        <ChatPanel
          conversation={selectedConversation}
          messages={messages}
          currentUserId={currentUserId}
          loading={isMessagesLoading}
          onBack={() => updateConversationQuery('')}
          onSendMessage={handleSendMessage}
          className={`${selectedConversationId ? 'flex' : 'hidden md:flex'}`}
        />
      </div>
    </div>
  );
};

export default MessagesPage;
