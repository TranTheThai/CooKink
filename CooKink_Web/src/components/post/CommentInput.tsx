import React, { useState } from 'react';
import { ImagePlus, Loader2, Send, Smile } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import UserAvatar from '../ui/UserAvatar';

type CommentInputProps = {
  avatarUrl?: string;
  avatarName?: string;
  isPremium?: boolean;
  disabled?: boolean;
  isSubmitting?: boolean;
  replyToName?: string;
  onCancelReply?: () => void;
  value?: string;
  onValueChange?: (value: string) => void;
  onSubmit: (content: string) => Promise<void> | void;
  inputRef?: React.RefObject<HTMLInputElement>;
};

const CommentInput: React.FC<CommentInputProps> = ({
  avatarUrl,
  avatarName,
  isPremium,
  disabled,
  isSubmitting,
  replyToName,
  onCancelReply,
  value,
  onValueChange,
  onSubmit,
  inputRef,
}) => {
  const { t } = useTranslation();
  const [internalValue, setInternalValue] = useState('');
  const inputValue = value ?? internalValue;
  const setInputValue = onValueChange ?? setInternalValue;
  const trimmed = inputValue.trim();

  const handleSubmit = async () => {
    if (!trimmed || disabled || isSubmitting) return;
    await onSubmit(trimmed);
    setInputValue('');
  };

  return (
    <div>
      {replyToName ? (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-[12px] bg-indigo-100/80 px-3 py-2 text-[12px] text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
          <span>{t('post.comments.commentInput.replyingTo', { name: replyToName })}</span>
          <button
            type="button"
            onClick={onCancelReply}
            className="font-semibold text-indigo-600 transition hover:opacity-80"
          >
            {t('post.comments.commentInput.cancel')}
          </button>
        </div>
      ) : null}

      <div className="flex items-center gap-2.5">
        <UserAvatar src={avatarUrl} name={avatarName} size="md" className="h-11 w-11 border border-white/70 text-[14px]" isPremium={isPremium} />
        <div className="post-detail-comment-input-shell flex min-w-0 flex-1 items-center rounded-full border border-slate-200 bg-slate-100 px-4 dark:border-[#33415f] dark:bg-[#172237]">
          <input
            ref={inputRef}
            value={inputValue}
            disabled={disabled}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={t('post.comments.commentInput.placeholder')}
            className="h-11 min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-500 dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa]"
          />
          <button
            type="button"
            disabled={disabled}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9cadcf] dark:hover:bg-[#1d2b45] dark:hover:text-indigo-300"
            aria-label={t('post.comments.commentInput.addImageAria')}
          >
            <ImagePlus size={15} />
          </button>
          <button
            type="button"
            disabled={disabled}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9cadcf] dark:hover:bg-[#1d2b45] dark:hover:text-indigo-300"
            aria-label={t('post.comments.commentInput.addEmojiAria')}
          >
            <Smile size={15} />
          </button>
        </div>
        <button
          type="button"
          disabled={disabled || isSubmitting || !trimmed}
          onClick={() => {
            void handleSubmit();
          }}
          className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-[0_10px_24px_rgba(99,102,241,0.35)] transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-60"
          aria-label={t('post.comments.commentInput.submitAria')}
        >
          {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={16} />}
        </button>
      </div>
    </div>
  );
};

export default CommentInput;
