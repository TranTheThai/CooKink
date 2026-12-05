import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { createReport, ReportTargetType } from '../../services/reports';
import { REPORT_REASON_OPTIONS } from '../../utils/reportUtils';

type ReportContentModalProps = {
  open: boolean;
  onClose: () => void;
  reportTargetType: ReportTargetType;
  reportTargetId: string;
  onSuccess?: () => void;
};

const ReportContentModal: React.FC<ReportContentModalProps> = ({
  open,
  onClose,
  reportTargetType,
  reportTargetId,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { showToast } = useToast();
  const titleMap = {
    post: t('report.modal.targets.post'),
    recipe: t('report.modal.targets.recipe'),
    comment: t('report.modal.targets.comment'),
    rating: t('report.modal.targets.rating'),
  };

  const [selectedReason, setSelectedReason] = useState<string>('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = useCallback(() => {
    setSelectedReason('');
    setNote('');
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };

    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('keydown', onEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [handleClose, open]);

  if (!open) return null;

  const handleSubmit = async () => {
    if (!selectedReason) return;
    if (selectedReason === 'other' && note.trim().length < 5) return;

    setIsSubmitting(true);
    try {
      await createReport(
        {
          reportTargetType,
          reportTargetId,
          reportReason: selectedReason,
          note: note.trim(),
        },
        token
      );
      showToast({
        title: t('report.modal.successTitle'),
        variant: 'success',
      });
      onSuccess?.();
      handleClose();
    } catch (error: any) {
      if (error?.response?.status === 409) {
        showToast({ title: t('report.modal.duplicateTitle'), variant: 'error' });
      } else {
        showToast({
          title: error?.response?.data?.message || t('report.modal.submitFailed'),
          variant: 'error',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOther = selectedReason === 'other';
  const isButtonDisabled = !selectedReason || (isOther && note.trim().length < 5) || isSubmitting;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-slate-900/40 p-4 backdrop-blur-sm transition-opacity dark:bg-slate-900/60"
      onMouseDown={handleClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-lg max-h-[calc(100vh-2rem)] overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-surface"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={titleMap[reportTargetType]}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-center gap-2 text-ink">
            <Flag size={20} className="text-red-500" />
            <h2 className="text-[18px] font-bold">{titleMap[reportTargetType]}</h2>
          </div>
          <button
            onClick={handleClose}
            className="rounded-full p-2 text-muted hover:bg-soft hover:text-ink transition-colors"
            aria-label={t('report.modal.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-5">
          <p className="mb-4 text-[14px] text-muted">
            {t('report.modal.description')}
          </p>

          <div className="space-y-2">
            {REPORT_REASON_OPTIONS.map((option) => {
              const isSelected = selectedReason === option.value;
              const isMandatoryNote = option.value === 'other';

              return (
                <div key={option.value} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReason(option.value);
                      if (option.value !== 'other') setNote('');
                    }}
                    className={`flex w-full items-start justify-between rounded-xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 dark:border-blue-500/50 dark:bg-blue-500/10'
                        : 'border-line hover:border-blue-300 hover:bg-soft'
                    }`}
                  >
                    <div>
                      <div className={`font-semibold text-[15px] ${isSelected ? 'text-blue-700 dark:text-blue-400' : 'text-ink'}`}>
                        {option.label}
                      </div>
                      <div className="mt-0.5 text-[13px] text-muted">{option.description}</div>
                    </div>
                    <div className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${isSelected ? 'border-blue-500 bg-blue-500' : 'border-slate-300 dark:border-slate-600'}`}>
                      {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                    </div>
                  </button>

                  {isSelected && (
                    <div className="ml-1 rounded-xl border border-line bg-soft/40 p-3">
                      <label className="mb-1.5 block text-[14px] font-semibold text-ink">
                        {isMandatoryNote ? t('report.modal.otherNoteLabel') : t('report.modal.optionalNoteLabel')}
                      </label>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={
                          isMandatoryNote
                            ? t('report.modal.otherPlaceholder')
                            : t('report.modal.optionalPlaceholder')
                        }
                        className="w-full resize-none rounded-xl border border-line bg-white p-3 text-[14px] text-ink placeholder-muted focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:bg-surface"
                        rows={3}
                      />
                      {isMandatoryNote && note.trim().length < 5 && note.trim().length > 0 && (
                        <p className="mt-1 text-[13px] text-red-500">{t('report.modal.minLengthError')}</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line bg-soft/50 px-6 py-4">
          <button
            onClick={handleClose}
            className="rounded-xl px-4 py-2 text-[14px] font-semibold text-muted hover:bg-soft hover:text-ink transition-colors"
          >
            {t('report.modal.cancel')}
          </button>
          <button
            disabled={isButtonDisabled}
            onClick={handleSubmit}
            className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-[14px] font-bold text-white transition-all hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300 dark:disabled:bg-red-900/50"
          >
            {isSubmitting && <Loader2 size={16} className="animate-spin" />}
            {t('report.modal.submit')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ReportContentModal;
