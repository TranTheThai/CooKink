import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MoreVertical, ThumbsUp, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { PostComment } from './types';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import UserAvatar from '../ui/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import ReportContentModal from '../report/ReportContentModal';
import { getProfilePath } from '../../utils/profilePath';

type CommentItemProps = {
  comment: PostComment;
  isReply?: boolean;
  onToggleLike?: (comment: PostComment) => void;
  isLiking?: boolean;
  onReply?: (comment: PostComment) => void;
  onEdit?: (comment: PostComment, content: string) => Promise<void> | void;
  onDelete?: (comment: PostComment) => void;
  isDeleting?: boolean;
};

const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  isReply = false,
  onToggleLike,
  isLiking,
  onReply,
  onEdit,
  onDelete,
  isDeleting,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(comment.content);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isDeleted = comment.status === 'deleted';
  const canManage = Boolean(comment.canDelete) && !isDeleted;
  const canReport = Boolean(user && comment.authorId && user.uid !== comment.authorId && !isDeleted);
  const hasMenu = canManage || canReport;
  const isLevel3Plus = !isDeleted && Boolean(comment.replyToUserName) && comment.parentCommentId !== comment.rootCommentId;
  const trimmedEditValue = editValue.trim();
  const likeCount = Number.isFinite(Number(comment.likeCount)) ? Number(comment.likeCount) : 0;
  const displayCreatedAt = comment.createdAt ? formatTimeAgo(comment.createdAt) : '';
  const normalizedAuthorId = comment.authorId?.trim() || '';
  const profileHref = getProfilePath({ _id: normalizedAuthorId });

  useEffect(() => {
    if (!isEditing) {
      setEditValue(comment.content);
    }
  }, [comment.content, isEditing]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocumentClick);
    return () => {
      document.removeEventListener('mousedown', onDocumentClick);
    };
  }, [isMenuOpen]);

  const handleStartEdit = () => {
    setIsMenuOpen(false);
    setIsEditing(true);
    setEditValue(comment.content);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditValue(comment.content);
  };

  const handleSaveEdit = async () => {
    if (!trimmedEditValue || trimmedEditValue === comment.content) {
      setIsEditing(false);
      return;
    }
    setIsSavingEdit(true);
    try {
      await onEdit?.(comment, trimmedEditValue);
      setIsEditing(false);
    } catch {
      // Toast is handled at parent level; keep edit mode open for retry.
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="flex items-start gap-2.5 border-b border-slate-200/70 py-2.5 dark:border-[#26344f]">
      {profileHref ? (
        <Link
          to={profileHref}
          className="shrink-0"
          aria-label={t('post.comments.commentItem.viewProfileAria', { name: comment.authorName })}
        >
          <UserAvatar
            src={comment.authorAvatar}
            name={comment.authorId ? `${comment.authorName}|${comment.authorId}` : comment.authorName}
            size="md"
            className={
              isReply
                ? 'h-11 w-11 border border-white/70 text-[12px]'
                : 'h-11 w-11 border border-white/70 text-[13px]'
            }
            isPremium={comment.premium?.isActive}
          />
        </Link>
      ) : (
        <UserAvatar
          src={comment.authorAvatar}
          name={comment.authorId ? `${comment.authorName}|${comment.authorId}` : comment.authorName}
          size="md"
          className={
            isReply
              ? 'h-11 w-11 border border-white/70 text-[12px]'
              : 'h-11 w-11 border border-white/70 text-[13px]'
          }
          isPremium={comment.premium?.isActive}
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          {isEditing ? (
            <div className="min-w-0 flex-1 rounded-[12px] border border-slate-200 bg-white px-3 py-2 dark:border-[#33415f] dark:bg-[#172237]">
              <input
                value={editValue}
                onChange={(event) => setEditValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    void handleSaveEdit();
                  }
                }}
                className="h-10 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa]"
                placeholder={t('post.comments.commentItem.editPlaceholder')}
              />
              <div className="mt-1.5 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-2 py-1 text-xs font-semibold text-slate-500 transition hover:text-slate-900 dark:text-[#9cadcf] dark:hover:text-[#eef4ff]"
                >
                  {t('post.comments.commentItem.cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleSaveEdit();
                  }}
                  disabled={!trimmedEditValue || isSavingEdit}
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-500 to-violet-600 px-2.5 py-1 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingEdit ? <Loader2 size={12} className="animate-spin" /> : null}
                  {t('post.comments.commentItem.save')}
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`min-w-[120px] max-w-full rounded-[12px] px-3.5 py-2 ${
                isDeleted
                  ? 'bg-slate-200/70 dark:bg-[#26344f]/70'
                  : 'bg-[#F1F3F8] dark:bg-[#172237]'
              }`}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {profileHref ? (
                  <Link
                    to={profileHref}
                    className="truncate text-[13px] font-bold text-slate-900 hover:underline decoration-1 underline-offset-2 dark:text-[#f4f7ff]"
                  >
                    {comment.authorName}
                  </Link>
                ) : (
                  <span className="truncate text-[13px] font-bold text-slate-900 dark:text-[#f4f7ff]">{comment.authorName}</span>
                )}
                {isLevel3Plus ? (
                  <>
                    <span className="inline-flex items-center text-slate-400 dark:text-[#7f8faa]">
                      <ChevronRight size={13} strokeWidth={2.5} />
                    </span>
                    <span className="truncate text-[13px] font-bold text-slate-700 dark:text-[#dce6ff]">
                      {comment.replyToUserName}
                    </span>
                  </>
                ) : null}
              </div>
              <p
                className={`mt-0.5 break-words text-[15px] ${
                  isDeleted
                    ? 'italic text-slate-500 dark:text-[#7f8faa]'
                    : 'text-slate-800 dark:text-[#dce6ff]'
                } leading-6`}
              >
                {comment.content}
              </p>
            </div>
          )}
          <div ref={menuRef} className="relative shrink-0">
            {hasMenu ? (
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-[#7f8faa] dark:hover:bg-[#172237] dark:hover:text-[#eef4ff]"
                aria-label={t('post.comments.commentItem.menuAria')}
              >
                <MoreVertical size={14} />
              </button>
            ) : null}
            {isMenuOpen && hasMenu ? (
              <div className="absolute right-0 top-full z-30 mt-1 w-[140px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_24px_rgba(15,23,42,0.1)] dark:border-[#33415f] dark:bg-[#121b2f] dark:shadow-[0_12px_24px_rgba(0,0,0,0.35)]">
                {canManage ? (
                  <>
                    <button
                      type="button"
                      onClick={handleStartEdit}
                      className="block w-full px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50 dark:text-[#dce6ff] dark:hover:bg-[#172237]"
                    >
                      {t('post.comments.commentItem.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onDelete?.(comment);
                      }}
                      className="block w-full px-3 py-2 text-left text-sm text-red-500 transition hover:bg-slate-50 dark:text-red-300 dark:hover:bg-red-500/10"
                    >
                      {t('post.comments.commentItem.delete')}
                    </button>
                  </>
                ) : null}
                {canReport ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      setReportModalOpen(true);
                    }}
                    className="block w-full px-3 py-2 text-left text-sm text-red-500 transition hover:bg-slate-50 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    {t('post.comments.commentItem.report')}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] font-medium text-slate-500 dark:text-[#9cadcf]">
          <div className="flex min-w-0 items-center gap-2">
            {!isDeleted ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isLiking}
                  onClick={() => onToggleLike?.(comment)}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    comment.liked
                      ? 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-[#9cadcf] dark:hover:bg-[#172237] dark:hover:text-indigo-300'
                  }`}
                  aria-label={
                    comment.liked
                      ? t('post.comments.commentItem.unlikeAria')
                      : t('post.comments.commentItem.likeAria')
                  }
                >
                  {isLiking ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <ThumbsUp size={14} fill={comment.liked ? 'currentColor' : 'none'} />
                  )}
                </button>
                <span className={comment.liked ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-[#9cadcf]'}>
                  {Math.max(likeCount, 0)}
                </span>
              </div>
            ) : (
              <span>{t('post.comments.commentItem.deleted')}</span>
            )}
            {!isDeleted ? (
              <button
                type="button"
                onClick={() => onReply?.(comment)}
                className="transition hover:text-slate-900 dark:hover:text-[#eef4ff]"
              >
                {t('post.comments.commentItem.reply')}
              </button>
            ) : null}
            {displayCreatedAt ? <span className="text-[13px] text-slate-500 dark:text-[#7f8faa]">{displayCreatedAt}</span> : null}
            {isDeleting ? <span className="text-muted">{t('post.comments.commentItem.deleting')}</span> : null}
          </div>
        </div>
      </div>

      <ReportContentModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        reportTargetType="comment"
        reportTargetId={comment.id}
      />
    </div>
  );
};

export default CommentItem;
