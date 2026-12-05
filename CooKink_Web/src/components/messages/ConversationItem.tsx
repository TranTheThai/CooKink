import React from 'react';
import type { Conversation } from '../../services/conversations';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import UserAvatar from '../ui/UserAvatar';

type ConversationItemProps = {
  conversation: Conversation;
  active: boolean;
  onSelect: (conversationId: string) => void;
};

const getConversationName = (conversation: Conversation) =>
  conversation.otherParticipant?.displayName ||
  conversation.otherParticipant?.name ||
  conversation.otherParticipant?.username ||
  'CooKink user';

const getConversationAvatarName = (conversation: Conversation) => {
  const other = conversation.otherParticipant;
  const name = getConversationName(conversation);
  return other?._id ? `${name}|${other._id}` : name;
};

const ConversationItem: React.FC<ConversationItemProps> = ({ conversation, active, onSelect }) => {
  const name = getConversationName(conversation);
  const lastMessage = conversation.lastMessageText || 'Start a conversation';
  const time = conversation.lastMessageAt
    ? formatTimeAgo(conversation.lastMessageAt)
    : conversation.updatedAt
      ? formatTimeAgo(conversation.updatedAt)
      : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(conversation._id)}
      className={`flex w-full min-w-0 items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition ${
        active
          ? 'bg-[#eef3ff] text-[#1f2a44] dark:bg-[#1a2a48] dark:text-[#e8f0ff]'
          : 'text-[#243047] hover:bg-[#f5f7fb] dark:text-[#e6edff] dark:hover:bg-[#172237]'
      }`}
    >
      <UserAvatar
        src={conversation.otherParticipant?.avatarUrl || conversation.otherParticipant?.avatar || ''}
        name={getConversationAvatarName(conversation)}
        size="lg"
        isPremium={conversation.otherParticipant?.premium?.isActive}
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="truncate text-[15px] font-extrabold">{name}</span>
          {time ? (
            <span className="shrink-0 text-[12px] font-semibold text-[#8b95aa] dark:text-[#aab7d4]">
              {time}
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-2">
          <span
            className={`truncate text-[13px] ${
              conversation.unreadCount > 0
                ? 'font-extrabold text-[#26345c] dark:text-white'
                : 'font-semibold text-[#7b879f] dark:text-[#aebbd6]'
            }`}
          >
            {lastMessage}
          </span>
          {conversation.unreadCount > 0 ? (
            <span className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#5146E8] px-1.5 text-[11px] font-extrabold text-white">
              {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
};

export default ConversationItem;
