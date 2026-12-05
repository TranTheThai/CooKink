import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BellOff,
  ChevronDown,
  ChevronUp,
  CircleMinus,
  Flag,
  UserRound,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Conversation } from '../../services/conversations';
import UserAvatar from '../ui/UserAvatar';
import { getProfilePath } from '../../utils/profilePath';

type ChatInfoPanelProps = {
  conversation: Conversation;
  onClose: () => void;
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const getConversationName = (conversation: Conversation) =>
  conversation.otherParticipant?.displayName ||
  conversation.otherParticipant?.name ||
  conversation.otherParticipant?.username ||
  '';

const getUsernameLabel = (conversation: Conversation) => {
  const username = toNonEmptyString(conversation.otherParticipant?.username).replace(/^@+/, '');
  if (username) return username;
  const id = toNonEmptyString(conversation.otherParticipant?._id);
  return id ? `cook_${id.slice(-6).toLowerCase()}` : 'cook_user';
};

const ChatInfoPanel: React.FC<ChatInfoPanelProps> = ({ conversation, onClose }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const name = getConversationName(conversation) || t('messages.userFallbackName');
  const username = getUsernameLabel(conversation);
  const profileUserId =
    conversation.otherParticipant?._id || conversation.otherParticipant?.id || '';
  const profilePath = getProfilePath({
    username: conversation.otherParticipant?.username,
    _id: profileUserId,
  });
  const avatarName = profileUserId ? `${name}|${profileUserId}` : name;
  const avatarUrl =
    conversation.otherParticipant?.avatarUrl || conversation.otherParticipant?.avatar || '';

  const infoSections = [
    { id: 'chatInfo', label: t('messages.info.sections.chatInfo') },
    { id: 'mediaFiles', label: t('messages.info.sections.mediaFiles') },
    { id: 'privacySupport', label: t('messages.info.sections.privacySupport') },
  ];

  return (
    <aside className="absolute inset-0 z-30 h-full w-full shrink-0 overflow-y-auto overflow-x-hidden border-l border-[#e7eaf3] bg-white px-5 py-5 text-[#172033] shadow-[-18px_0_34px_rgba(80,92,140,0.08)] dark:border-[#2f3b58] dark:bg-[#101827] dark:text-[#f4f7ff] sm:static sm:inset-auto sm:z-auto sm:w-[320px] lg:w-[340px]">
      <div className="mb-2 flex justify-end lg:hidden">
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-full text-[#64718a] transition hover:bg-[#eef3ff] dark:text-[#aebbd6] dark:hover:bg-[#1b2a46]"
          aria-label={t('messages.aria.closeConversationInfo')}
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex flex-col items-center text-center">
        <UserAvatar
          src={avatarUrl}
          name={avatarName}
          size="xl"
          className="!h-28 !w-28 !text-[38px] !shadow-[0_14px_34px_rgba(81,70,232,0.20)]"
          isPremium={conversation.otherParticipant?.premium?.isActive}
        />
        <h2 className="mt-4 max-w-full truncate text-[24px] font-extrabold leading-tight text-[#172033] dark:text-[#f4f7ff]">
          {name}
        </h2>
        <p className="max-w-full truncate text-[15px] font-semibold text-[#75829a] dark:text-[#aab7d4]">
          {username}
        </p>

        <div className="mt-7 grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (profilePath) navigate(profilePath);
            }}
            className="group min-w-0 text-center"
          >
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#eef3ff] text-[#5146E8] transition group-hover:bg-[#dfe7ff] dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:group-hover:bg-[#24385c]">
              <UserRound size={20} />
            </span>
            <span className="mt-2 block truncate text-[14px] text-[#33415f] dark:text-[#dce6ff]">
              {t('messages.info.actions.profile')}
            </span>
          </button>

          <button type="button" className="group min-w-0 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#eef3ff] text-[#5146E8] transition group-hover:bg-[#dfe7ff] dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:group-hover:bg-[#24385c]">
              <BellOff size={20} />
            </span>
            <span className="mt-3 block text-[14px] leading-tight text-[#33415f] dark:text-[#dce6ff]">
              {t('messages.info.actions.mute')}
            </span>
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-1">
        {infoSections.map(({ id, label }) => {
          const isPrivacySection = id === 'privacySupport';
          const isOpen = isPrivacySection && privacyOpen;

          return (
            <div key={id}>
              <button
                type="button"
                onClick={() => {
                  if (isPrivacySection) setPrivacyOpen((prev) => !prev);
                }}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[8px] px-2 text-left text-[15px] font-extrabold text-[#25314c] transition hover:bg-[#f4f7ff] dark:text-[#eef4ff] dark:hover:bg-[#1b263b]"
                aria-expanded={isPrivacySection ? isOpen : undefined}
              >
                <span className="min-w-0">{label}</span>
                {isOpen ? (
                  <ChevronUp size={20} className="shrink-0 text-[#697792] dark:text-[#aebbd6]" />
                ) : (
                  <ChevronDown size={20} className="shrink-0 text-[#697792] dark:text-[#aebbd6]" />
                )}
              </button>

              {isOpen ? (
                <div className="mt-2 grid gap-2">
                  <button
                    type="button"
                    className="flex h-12 w-full items-center gap-4 rounded-[12px] px-5 text-left text-[15px] font-extrabold text-[#25314c] transition hover:bg-[#f4f7ff] dark:text-[#eef4ff] dark:hover:bg-[#1b263b]"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center text-[#5146E8] dark:text-[#b8c9ff]">
                      <Flag size={20} />
                    </span>
                    <span className="min-w-0 flex-1">{t('messages.info.actions.report')}</span>
                  </button>

                  <button
                    type="button"
                    className="flex h-12 w-full items-center gap-4 rounded-[12px] px-5 text-left text-[15px] font-extrabold text-[#25314c] transition hover:bg-[#f4f7ff] dark:text-[#eef4ff] dark:hover:bg-[#1b263b]"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center text-[#5146E8] dark:text-[#b8c9ff]">
                      <CircleMinus size={20} />
                    </span>
                    <span className="min-w-0 flex-1">{t('messages.info.actions.block')}</span>
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </aside>
  );
};

export default ChatInfoPanel;
