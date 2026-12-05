import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import type { Conversation } from '../../services/conversations';
import ConversationItem from './ConversationItem';

type ConversationSidebarProps = {
  conversations: Conversation[];
  selectedConversationId: string;
  searchValue: string;
  loading?: boolean;
  className?: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversationId: string) => void;
};

const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  conversations,
  selectedConversationId,
  searchValue,
  loading = false,
  className = '',
  onSearchChange,
  onSelectConversation,
}) => {
  const { t } = useTranslation();

  return (
    <aside
      className={`${className} h-full min-h-0 w-full min-w-0 shrink-0 flex-col overflow-hidden border-r border-[#e7eaf3] bg-white dark:border-[#2f3b58] dark:bg-[#101827] md:w-[360px]`}
    >
      <div className="shrink-0 px-4 pb-3 pt-4">
        <h1 className="mb-3 text-[26px] font-extrabold leading-none text-[#172033] dark:text-[#f4f7ff]">
          {t('messages.sidebar.title')}
        </h1>
        <label className="flex h-10 items-center gap-2 rounded-full bg-[#f0f3f8] px-4 text-[#667086] dark:bg-[#1c273c] dark:text-[#aebbd6]">
          <Search size={18} />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t('messages.sidebar.searchPlaceholder')}
            className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-[#243047] outline-none placeholder:text-[#7c879d] dark:text-[#eef4ff] dark:placeholder:text-[#a4b1ce]"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {loading ? (
          <div className="px-3 py-6 text-[14px] font-semibold text-[#78839a] dark:text-[#aebbd6]">
            {t('messages.sidebar.loadingChats')}
          </div>
        ) : conversations.length > 0 ? (
          <div className="grid gap-1">
            {conversations.map((conversation) => (
              <ConversationItem
                key={conversation._id}
                conversation={conversation}
                active={conversation._id === selectedConversationId}
                onSelect={onSelectConversation}
              />
            ))}
          </div>
        ) : (
          <div className="px-3 py-6 text-[14px] font-semibold text-[#78839a] dark:text-[#aebbd6]">
            {t('messages.sidebar.empty')}
          </div>
        )}
      </div>
    </aside>
  );
};

export default ConversationSidebar;
