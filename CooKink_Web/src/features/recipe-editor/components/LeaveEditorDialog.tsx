import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, Save, Trash2, LogOut, AlertTriangle } from 'lucide-react';
import Button from '../../../components/ui/Button';

interface LeaveEditorDialogProps {
  open: boolean;
  hasPersistedDraft: boolean;
  hasUnsavedChanges: boolean;
  isWorking: boolean;
  showSaveAction?: boolean;
  title?: string;
  persistedDraftMessage?: string;
  localDraftMessage?: string;
  stayLabel?: string;
  deleteDraftAndLeaveLabel?: string;
  discardAndLeaveLabel?: string;
  saveDraftAndLeaveLabel?: string;
  leaveEditorLabel?: string;
  processingLabel?: string;
  onStay: () => void;
  onDiscardLocalAndLeave: () => void;
  onSaveDraftAndLeave: () => void;
  onDeleteDraftAndLeave: () => void;
}

const LeaveEditorDialog: React.FC<LeaveEditorDialogProps> = ({
  open,
  hasPersistedDraft,
  hasUnsavedChanges,
  isWorking,
  showSaveAction,
  title,
  persistedDraftMessage,
  localDraftMessage,
  stayLabel,
  deleteDraftAndLeaveLabel,
  discardAndLeaveLabel,
  saveDraftAndLeaveLabel,
  leaveEditorLabel,
  processingLabel,
  onStay,
  onDiscardLocalAndLeave,
  onSaveDraftAndLeave,
  onDeleteDraftAndLeave,
}) => {
  const { t } = useTranslation();

  if (!open) return null;

  const shouldShowSaveAction = showSaveAction ?? hasPersistedDraft;
  const resolvedTitle = title || t('recipe.editor.leave.title');
  const resolvedMessage = hasPersistedDraft
    ? persistedDraftMessage || t('recipe.editor.leave.persistedDraftMessage')
    : localDraftMessage || t('recipe.editor.leave.localDraftMessage');
  const resolvedStayLabel = stayLabel || t('common.cancel');
  const resolvedDeleteDraftLabel =
    deleteDraftAndLeaveLabel || t('recipe.editor.leave.deleteDraftAndLeave');
  const resolvedDiscardLabel = discardAndLeaveLabel || t('recipe.editor.leave.discardAndLeave');
  const resolvedSaveLabel = saveDraftAndLeaveLabel || t('recipe.editor.leave.saveDraftAndLeave');
  const resolvedLeaveLabel = leaveEditorLabel || t('recipe.editor.leave.leaveEditor');
  const resolvedProcessingLabel = processingLabel || t('recipe.editor.leave.processing');

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 px-4">
      <div className="w-full max-w-[500px] rounded-[20px] border border-line bg-surface p-5 shadow-app">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400">
            <AlertTriangle size={20} />
          </div>
          <h3 className="text-[18px] font-semibold text-ink">{resolvedTitle}</h3>
        </div>

        <p className="mt-2 text-[14px] text-muted">{resolvedMessage}</p>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            type="button"
            onClick={onStay}
            disabled={isWorking}
          >
            <X size={18} />
            {resolvedStayLabel}
          </Button>

          {hasPersistedDraft ? (
            <Button
              variant="danger"
              type="button"
              onClick={onDeleteDraftAndLeave}
              disabled={isWorking}
            >
              <LogOut size={18} />
              {resolvedDeleteDraftLabel}
            </Button>
          ) : (
            <Button
              variant="danger"
              type="button"
              onClick={onDiscardLocalAndLeave}
              disabled={isWorking}
            >
              <LogOut size={18} />
              {resolvedDiscardLabel}
            </Button>
          )}

          {shouldShowSaveAction ? (
            <Button
              variant="primary"
              type="button"
              onClick={onSaveDraftAndLeave}
              disabled={isWorking}
            >
              {hasUnsavedChanges ? <Save size={18} /> : <LogOut size={18} />}
              {isWorking
                ? resolvedProcessingLabel
                : hasUnsavedChanges
                  ? resolvedSaveLabel
                  : resolvedLeaveLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default LeaveEditorDialog;
