import React from 'react';
import { ImagePlus, Loader2, Send, Smile } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import UserAvatar from '../ui/UserAvatar';

type ReplyInputProps = {
  avatarUrl?: string;
  avatarName?: string;
  isPremium?: boolean;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  isSubmitting?: boolean;
  onValueChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
};

const ReplyInput: React.FC<ReplyInputProps> = ({
  avatarUrl,
  avatarName,
  isPremium,
  value,
  placeholder,
  disabled,
  isSubmitting,
  onValueChange,
  onCancel,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const trimmed = value.trim();

  return (
    <div className="flex items-center gap-2">
      <UserAvatar src={avatarUrl} name={avatarName} size="md" className="h-11 w-11 border border-white/70 text-[13px]" isPremium={isPremium} />
      <div className="post-detail-comment-input-shell flex min-w-0 flex-1 items-center rounded-full border border-slate-200 bg-slate-100 px-3.5 dark:border-[#33415f] dark:bg-[#172237]">
        <input
          value={value}
          disabled={disabled}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onSubmit();
            }
          }}
          placeholder={placeholder || t('post.comments.replyInput.placeholder')}
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-500 dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa]"
        />
        <button
          type="button"
          disabled={disabled}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9cadcf] dark:hover:bg-[#1d2b45] dark:hover:text-indigo-300"
          aria-label={t('post.comments.replyInput.addImageAria')}
        >
          <ImagePlus size={14} />
        </button>
        <button
          type="button"
          disabled={disabled}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9cadcf] dark:hover:bg-[#1d2b45] dark:hover:text-indigo-300"
          aria-label={t('post.comments.replyInput.addEmojiAria')}
        >
          <Smile size={14} />
        </button>
      </div>
      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled || isSubmitting || !trimmed}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-violet-600 text-white shadow-[0_8px_20px_rgba(99,102,241,0.3)] transition disabled:cursor-not-allowed disabled:opacity-60"
        aria-label={t('post.comments.replyInput.submitAria')}
      >
        {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="text-xs font-semibold text-slate-500 transition hover:text-slate-800 dark:text-[#9cadcf] dark:hover:text-[#eef4ff]"
      >
        {t('post.comments.replyInput.cancel')}
      </button>
    </div>
  );
};

export default ReplyInput;
