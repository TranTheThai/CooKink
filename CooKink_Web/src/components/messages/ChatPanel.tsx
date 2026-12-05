import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Info } from 'lucide-react';
import type { Conversation } from '../../services/conversations';
import type { ChatMessage } from '../../services/messages';
import UserAvatar from '../ui/UserAvatar';
import ChatInfoPanel from './ChatInfoPanel';
import ChatInput from './ChatInput';
import EmptyChatState from './EmptyChatState';
import MessageBubble from './MessageBubble';

type ChatPanelProps = {
  conversation: Conversation | null;
  messages: ChatMessage[];
  currentUserId: string;
  loading?: boolean;
  className?: string;
  onBack: () => void;
  onSendMessage: (text: string) => void;
};

const getConversationName = (conversation: Conversation) =>
  conversation.otherParticipant?.displayName ||
  conversation.otherParticipant?.name ||
  conversation.otherParticipant?.username ||
  '';

const ChatPanel: React.FC<ChatPanelProps> = ({
  conversation,
  messages,
  currentUserId,
  loading = false,
  className = '',
  onBack,
  onSendMessage,
}) => {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [conversation?._id, messages.length]);

  useEffect(() => {
    setIsInfoOpen(false);
  }, [conversation?._id]);

  if (!conversation) {
    return (
      <section className={`${className} h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden`}>
        <EmptyChatState />
      </section>
    );
  }

  const name = getConversationName(conversation) || t('messages.userFallbackName');
  const avatarName = conversation.otherParticipant?._id
    ? `${name}|${conversation.otherParticipant._id}`
    : name;

  return (
    <section className={`${className} relative h-full min-h-0 min-w-0 flex-1 overflow-hidden bg-[#f8faff] dark:bg-[#0f1726]`}>
      <div className="flex h-full min-h-0 min-w-0 flex-1 overflow-hidden">
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#e7eaf3] bg-white px-3 dark:border-[#2f3b58] dark:bg-[#101827] sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#5f6d84] transition hover:bg-[#f0f3f8] dark:text-[#aebbd6] dark:hover:bg-[#1c273c] md:hidden"
                aria-label={t('messages.aria.backToChats')}
              >
                <ArrowLeft size={20} />
              </button>
              <UserAvatar
                src={conversation.otherParticipant?.avatarUrl || conversation.otherParticipant?.avatar || ''}
                name={avatarName}
                size="md"
                isPremium={conversation.otherParticipant?.premium?.isActive}
              />
              <div className="min-w-0">
                <h2 className="truncate text-[16px] font-extrabold leading-tight text-[#172033] dark:text-[#f4f7ff]">
                  {name}
                </h2>
                <p className="text-[12px] font-semibold text-[#7c879d] dark:text-[#a4b1ce]">
                  {t('messages.chatPanel.directMessage')}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 text-[#5146E8] dark:text-[#9db7ff]">
              <button
                type="button"
                onClick={() => setIsInfoOpen((prev) => !prev)}
                className={`grid h-9 w-9 place-items-center rounded-full transition ${
                  isInfoOpen
                    ? 'bg-[#eef3ff] text-[#5146E8] dark:bg-[#1b2a46] dark:text-[#b8c9ff]'
                    : 'hover:bg-[#eef3ff] dark:hover:bg-[#1b2a46]'
                }`}
                aria-label={t('messages.aria.conversationInfo')}
                aria-expanded={isInfoOpen}
              >
                <Info size={20} />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-8 sm:py-6">
            {loading ? (
              <div className="py-10 text-center text-[14px] font-semibold text-[#78839a] dark:text-[#aebbd6]">
                {t('messages.chatPanel.loadingMessages')}
              </div>
            ) : messages.length > 0 ? (
              <div className="flex flex-col gap-2">
                {messages.map((message, index) => {
                  const previous = messages[index - 1];
                  const isOwn = message.senderId === currentUserId;
                  const showAvatar = !isOwn && previous?.senderId !== message.senderId;
                  return (
                    <MessageBubble
                      key={message.clientMessageId || message._id}
                      message={message}
                      isOwn={isOwn}
                      showAvatar={showAvatar}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="flex h-full min-h-[280px] items-center justify-center text-center text-[15px] font-semibold text-[#78839a] dark:text-[#aebbd6]">
                {t('messages.chatPanel.noMessagesYet')}
              </div>
            )}
          </div>

          <ChatInput disabled={loading} onSend={onSendMessage} />
        </div>

        {isInfoOpen ? <ChatInfoPanel conversation={conversation} onClose={() => setIsInfoOpen(false)} /> : null}
      </div>
    </section>
  );
};

export default ChatPanel;
