import React from 'react';
import type { ChatMessage } from '../../services/messages';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import UserAvatar from '../ui/UserAvatar';

type MessageBubbleProps = {
  message: ChatMessage;
  isOwn: boolean;
  showAvatar: boolean;
};

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isOwn, showAvatar }) => {
  const senderName =
    message.sender?.displayName || message.sender?.name || message.sender?.username || 'CooKink user';
  const time = message.createdAt ? formatTimeAgo(message.createdAt) : '';

  return (
    <div
      className={`flex w-full items-end ${
        isOwn ? 'justify-end gap-2' : 'justify-start gap-3 sm:gap-4'
      }`}
    >
      {!isOwn ? (
        <div className="flex h-8 w-8 shrink-0 items-end justify-center">
          {showAvatar ? (
            <UserAvatar
              src={message.sender?.avatarUrl || message.sender?.avatar || ''}
              name={message.sender?._id ? `${senderName}|${message.sender._id}` : senderName}
              size="sm"
              isPremium={message.sender?.premium?.isActive}
            />
          ) : null}
        </div>
      ) : null}

      <div className={`max-w-[min(68%,560px)] ${isOwn ? 'items-end' : 'items-start'} flex flex-col max-[640px]:max-w-[78%]`}>
        <div
          className={`whitespace-pre-wrap break-words px-4 py-2.5 text-[15px] font-semibold leading-relaxed shadow-sm ${
            isOwn
              ? 'rounded-[18px] rounded-br-[6px] bg-gradient-to-r from-[#3ba4ff] to-[#6c63ff] text-white'
              : 'rounded-[18px] rounded-bl-[6px] bg-[#eef1f6] text-[#202a3d] dark:bg-[#26334a] dark:text-[#eef4ff]'
          } ${message.pending ? 'opacity-70' : ''} ${message.failed ? 'ring-2 ring-red-400' : ''}`}
        >
          {message.text}
        </div>
        <span className="mt-1 px-1 text-[11px] font-semibold text-[#9aa4b6] dark:text-[#8998b7]">
          {message.failed ? 'Not sent' : message.pending ? 'Sending...' : time}
        </span>
      </div>
    </div>
  );
};

export default MessageBubble;
