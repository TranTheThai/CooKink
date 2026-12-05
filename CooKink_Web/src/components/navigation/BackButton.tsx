import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type BackButtonProps = {
  fallbackTo?: string;
  label?: string;
  showLabel?: boolean;
  className?: string;
  onBack?: () => void;
};

const iconOnlyClassName =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-slate-500 shadow-sm backdrop-blur transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-violet-400/40 dark:hover:bg-violet-500/10 dark:hover:text-violet-200';

const labeledClassName =
  'inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 text-[14px] font-semibold text-slate-600 shadow-sm backdrop-blur transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-violet-400/40 dark:hover:bg-violet-500/10 dark:hover:text-violet-200';

const BackButton: React.FC<BackButtonProps> = ({
  fallbackTo = '/',
  label = 'Quay lại',
  showLabel = false,
  className = '',
  onBack,
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (typeof window !== 'undefined' && window.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate(fallbackTo);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={[showLabel ? labeledClassName : iconOnlyClassName, className]
        .filter(Boolean)
        .join(' ')}
      aria-label={label}
    >
      <ArrowLeft size={18} aria-hidden="true" />
      {showLabel ? <span>{label}</span> : null}
    </button>
  );
};

export type { BackButtonProps };
export default BackButton;
