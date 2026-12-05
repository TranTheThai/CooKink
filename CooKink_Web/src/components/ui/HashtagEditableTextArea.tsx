import React, { useState, useEffect, useRef } from 'react';

type HashtagEditableTextAreaProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: number;
  maxLength?: number;
  autoFocus?: boolean;
};

const renderPreviewText = (text: string) => {
  if (!text) return null;
  const parts = text.split(/(#[\p{L}\p{N}_]+)/gu);

  return parts.map((part, index) => {
    if (part.startsWith('#')) {
      return (
        <span key={index} className="inline-flex rounded-full bg-violet-50 px-2 py-0.5 font-semibold text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
          {part}
        </span>
      );
    }
    return (
      <span key={index} style={{ whiteSpace: 'pre-wrap' }}>
        {part}
      </span>
    );
  });
};

export default function HashtagEditableTextArea({
  value,
  onChange,
  placeholder,
  className = '',
  minHeight = 120,
  maxLength,
  autoFocus = false,
}: HashtagEditableTextAreaProps) {
  const [isEditing, setIsEditing] = useState(autoFocus);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus && !isEditing) {
      setIsEditing(true);
    }
  }, [autoFocus, isEditing]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.selectionStart = textareaRef.current.value.length;
      textareaRef.current.selectionEnd = textareaRef.current.value.length;
    }
  }, [isEditing]);

  const baseClassName = `w-full rounded-[14px] border border-line bg-white px-4 py-3 text-[15px] leading-[1.6] text-ink outline-none transition dark:bg-surface ${className}`;

  if (!isEditing) {
    return (
      <div
        className={`${baseClassName} cursor-text overflow-y-auto ${!value ? 'text-muted' : ''}`}
        style={{ minHeight, maxHeight: minHeight * 2 }}
        onClick={() => setIsEditing(true)}
      >
        {value ? renderPreviewText(value) : placeholder}
      </div>
    );
  }

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setIsEditing(false)}
      placeholder={placeholder}
      className={`${baseClassName} resize-y`}
      style={{ minHeight }}
      maxLength={maxLength}
    />
  );
}
