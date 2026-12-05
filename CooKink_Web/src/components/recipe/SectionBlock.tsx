import React from 'react';
import { Link } from 'react-router-dom';

type SectionBlockProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  actionLabel?: string;
  actionTo?: string;
  actionIcon?: React.ReactNode;
  onActionClick?: () => void;
};

const SectionBlock: React.FC<SectionBlockProps> = ({
  title,
  subtitle,
  children,
  className = '',
  actionLabel,
  actionTo,
  actionIcon,
  onActionClick,
}) => {
  const actionClass =
    'group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-bold text-slate-600 transition-all hover:border-[#8670ff]/30 hover:bg-[#8670ff]/5 hover:text-[#8670ff] shadow-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-[#8670ff]/30 dark:hover:bg-[#8670ff]/10 dark:hover:text-[#8670ff]';

  return (
    <section className={className}>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="ml-3 bg-gradient-to-r from-[#8670ff] to-[#3ba4ff] bg-clip-text text-[clamp(18px,2.5vw,24px)] font-bold leading-tight tracking-[-0.01em] text-transparent dark:from-[#a394ff] dark:to-[#60b9ff]">
            {title}
          </h2>
          {subtitle ? (
            <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
          ) : null}
        </div>
        {actionLabel && actionTo ? (
          <Link to={actionTo} className={actionClass}>
            {actionLabel}
            {actionIcon}
          </Link>
        ) : null}
        {actionLabel && !actionTo ? (
          <button type="button" onClick={onActionClick} className={actionClass}>
            {actionLabel}
            {actionIcon}
          </button>
        ) : null}
      </div>
      {children}
    </section>
  );
};

export default SectionBlock;
