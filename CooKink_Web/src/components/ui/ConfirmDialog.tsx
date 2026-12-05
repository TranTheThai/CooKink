import React from 'react';
import { Loader2, TriangleAlert, Info, CheckCircle2 } from 'lucide-react';
import i18n from '../../i18n';
import Button from './Button';

type ConfirmDialogVariant = 'danger' | 'primary' | 'success';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  variant?: ConfirmDialogVariant;
  confirmButtonVariant?: 'primary' | 'outline' | 'danger';
  icon?: React.ReactNode;
  hideCancel?: boolean;
  extraButtonLabel?: string;
  extraButtonVariant?: 'primary' | 'outline' | 'danger';
  onExtraAction?: () => void;
  maxWidth?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = i18n.t('common.confirm'),
  cancelLabel = i18n.t('common.cancel'),
  extraButtonLabel,
  extraButtonVariant = 'outline',
  onExtraAction,
  isLoading = false,
  variant = 'danger',
  confirmButtonVariant,
  icon,
  hideCancel = false,
  maxWidth = 'max-w-[430px]',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  const iconWrapperClassName =
    variant === 'danger'
      ? 'bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-300'
      : variant === 'success'
        ? 'bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-300'
        : 'bg-indigo-50 text-[#5146E8] dark:bg-[#5146E8]/10 dark:text-[#a19cff]';

  const defaultButtonVariant = variant === 'success' ? 'primary' : variant;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-900/45 px-4 backdrop-blur-[2px] dark:bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${maxWidth} rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_20px_48px_rgba(15,23,42,0.2)] dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)] sm:p-6`}
      >
        <div className="flex items-center gap-3">
          <div className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconWrapperClassName}`}>
            {icon || (variant === 'danger' ? <TriangleAlert size={20} /> : variant === 'success' ? <CheckCircle2 size={20} /> : <Info size={20} />)}
          </div>
          <h3 className="text-[18px] font-extrabold text-slate-900 dark:text-[#f4f7ff]">{title}</h3>
        </div>

        {description ? (
          <div className="mt-2 text-[14px] leading-relaxed text-slate-500 dark:text-[#aebbd6]">{description}</div>
        ) : null}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          {!hideCancel && (
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              onClick={onCancel}
              className="!h-11 !rounded-xl !px-4 !text-[14px]"
            >
              {cancelLabel}
            </Button>
          )}
          {extraButtonLabel && onExtraAction && (
            <Button
              type="button"
              variant={extraButtonVariant}
              disabled={isLoading}
              onClick={onExtraAction}
              className="!h-11 !rounded-xl !px-4 !text-[14px]"
            >
              {extraButtonLabel}
            </Button>
          )}
          <Button
            type="button"
            variant={confirmButtonVariant || defaultButtonVariant}
            disabled={isLoading}
            onClick={onConfirm}
            className="!h-11 min-w-[112px] !rounded-xl !px-4 !text-[14px]"
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
