import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Send } from 'lucide-react';

type ChatInputProps = {
  disabled?: boolean;
  onSend: (text: string) => void;
};

const ChatInput: React.FC<ChatInputProps> = ({ disabled = false, onSend }) => {
  const { t } = useTranslation();
  const [value, setValue] = useState('');

  const submit = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
  };

  return (
    <div className="min-h-16 shrink-0 border-t border-[#e7eaf3] bg-white px-4 py-2.5 dark:border-[#2f3b58] dark:bg-[#101827]">
      <div className="flex items-end gap-2 rounded-[8px] bg-[#f1f4f8] px-3 py-1.5 dark:bg-[#1b263b]">
        <textarea
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={t('messages.input.placeholder')}
          rows={1}
          className="max-h-28 min-h-9 min-w-0 flex-1 resize-none bg-transparent py-2 text-[15px] font-semibold leading-5 text-[#202a3d] outline-none placeholder:text-[#7f8aa1] disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#eef4ff] dark:placeholder:text-[#a4b1ce]"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#5146E8] text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:bg-[#c7cce0]"
          aria-label={t('messages.aria.sendMessage')}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
};

export default ChatInput;
