import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, MessageCircle, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CommentInput from './CommentInput';
import CommentItem from './CommentItem';
import ReplyInput from './ReplyInput';
import type { PostComment } from './types';
import CommentSkeleton from '../ui/skeletons/CommentSkeleton';

type ReplyTarget = {
  commentId: string;
  authorName: string;
} | null;

type CommentPanelProps = {
  comments: PostComment[];
  repliesByRoot: Record<string, PostComment[]>;
  totalCount: number;
  sortOrder: 'newest' | 'oldest' | 'mine';
  onSortChange: (order: 'newest' | 'oldest' | 'mine') => void;
  onToggleLikeComment?: (comment: PostComment) => void;
  likingCommentIds?: string[];
  onReplySelect: (comment: PostComment) => void;
  onEditComment?: (comment: PostComment, content: string) => Promise<void> | void;
  onDeleteComment?: (comment: PostComment) => void;
  deletingCommentId?: string;
  replyTarget: ReplyTarget;
  onCancelReply: () => void;
  onSubmitComment: (content: string, parentCommentId?: string | null) => Promise<void> | void;
  isSubmittingComment?: boolean;
  canLoadMore?: boolean;
  isLoadingComments?: boolean;
  onLoadMore?: () => void;
  currentUserAvatar?: string;
  currentUserName?: string;
  currentUserPremium?: boolean;
  className?: string;
  focusInputToken?: number;
};

const CommentPanel: React.FC<CommentPanelProps> = ({
  comments,
  repliesByRoot,
  totalCount,
  sortOrder,
  onSortChange,
  onToggleLikeComment,
  likingCommentIds,
  onReplySelect,
  onEditComment,
  onDeleteComment,
  deletingCommentId,
  replyTarget,
  onCancelReply,
  onSubmitComment,
  isSubmittingComment,
  canLoadMore,
  isLoadingComments,
  onLoadMore,
  currentUserAvatar,
  currentUserName,
  currentUserPremium,
  className,
  focusInputToken,
}) => {
  const { t } = useTranslation();
  const [draftValue, setDraftValue] = useState('');
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [editedContentById, setEditedContentById] = useState<Record<string, string>>({});
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const showEmptyState = comments.length === 0 && !isLoadingComments;
  const showQuickSuggestions = !isLoadingComments && totalCount === 0;
  const quickCommentSuggestions = [
    t('post.comments.quickSuggestions.looksDelicious'),
    t('post.comments.quickSuggestions.tryThis'),
    t('post.comments.quickSuggestions.askMore'),
  ];

  useEffect(() => {
    if (typeof focusInputToken !== 'number') return;
    requestAnimationFrame(() => {
      commentInputRef.current?.focus();
    });
  }, [focusInputToken]);

  useEffect(() => {
    if (!isSortMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (sortMenuRef.current && !sortMenuRef.current.contains(target)) {
        setIsSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isSortMenuOpen]);

  const closeInlineReply = () => {
    setReplyingToCommentId(null);
    setReplyDraft('');
    onCancelReply();
  };

  const openInlineReply = (comment: PostComment) => {
    if (comment.status === 'deleted') return;
    setReplyingToCommentId(comment.id);
    setReplyDraft('');
    onCancelReply();
  };

  const submitInlineReply = async (comment: PostComment) => {
    const content = replyDraft.trim();
    if (!content) return;
    await onSubmitComment(content, comment.id);
    setReplyDraft('');
    setReplyingToCommentId(null);
    onCancelReply();
  };

  const withEditedContent = (comment: PostComment): PostComment => {
    const override = editedContentById[comment.id];
    if (typeof override !== 'string') return comment;
    return {
      ...comment,
      content: override,
    };
  };

  const handleSaveEdit = async (comment: PostComment, nextContent: string) => {
    const trimmed = nextContent.trim();
    if (!trimmed) return;
    if (onEditComment) {
      await onEditComment(comment, trimmed);
    }
    setEditedContentById((prev) => ({
      ...prev,
      [comment.id]: trimmed,
    }));
  };

  return (
    <section
      className={`post-detail-comments flex min-h-0 max-h-full flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white/90 shadow-[0_20px_64px_rgba(99,102,241,0.10)] backdrop-blur dark:border-[#33415f] dark:bg-[#101827]/94 dark:shadow-[0_24px_80px_rgba(0,0,0,0.46)] ${
        className || ''
      }`}
    >
      <div className="shrink-0 p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300">
              <MessageCircle size={17} />
            </span>
            <h2 className="inline-flex items-baseline gap-1 truncate text-[17px] font-extrabold leading-tight text-slate-900 dark:text-slate-100">
              <span>{t('post.comments.heading')}</span>
              <span className="text-[15px] leading-none text-slate-400 dark:text-slate-500">
                {totalCount}
              </span>
            </h2>
          </div>
          <div ref={sortMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsSortMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#aebbd6] dark:hover:bg-[#1d2b45] dark:hover:text-[#eef4ff]"
              aria-label={t('post.comments.filterAria')}
              aria-expanded={isSortMenuOpen}
            >
              <SlidersHorizontal size={16} />
            </button>

            {isSortMenuOpen ? (
              <div className="absolute right-0 top-full z-20 mt-2 w-[186px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.12)] dark:border-[#33415f] dark:bg-[#121b2f] dark:shadow-[0_14px_30px_rgba(0,0,0,0.4)]">
                <button
                  type="button"
                  onClick={() => {
                    onSortChange('newest');
                    setIsSortMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-[#dce6ff] dark:hover:bg-[#172237]"
                >
                  <span>{t('post.comments.sortNewest')}</span>
                  {sortOrder === 'newest' ? <Check size={14} className="text-indigo-600" /> : null}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSortChange('oldest');
                    setIsSortMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-[#dce6ff] dark:hover:bg-[#172237]"
                >
                  <span>{t('post.comments.sortOldest')}</span>
                  {sortOrder === 'oldest' ? <Check size={14} className="text-indigo-600" /> : null}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSortChange('mine');
                    setIsSortMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-[#dce6ff] dark:hover:bg-[#172237]"
                >
                  <span>{t('post.comments.sortMine')}</span>
                  {sortOrder === 'mine' ? <Check size={14} className="text-indigo-600" /> : null}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 pb-3">
        {showEmptyState ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300">
              <MessageCircle className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t('post.comments.emptyTitle')}
            </h3>
            <p className="mt-2 max-w-[300px] text-sm leading-6 text-slate-500 dark:text-[#9cadcf]">
              {t('post.comments.emptyDescription')}
            </p>
          </div>
        ) : (
          <div>
            {comments.map((comment) => {
              const commentView = withEditedContent(comment);
              const replies = (repliesByRoot[comment.id] || []).map(withEditedContent);
              return (
                <div key={comment.id}>
                  <CommentItem
                    comment={commentView}
                    onToggleLike={onToggleLikeComment}
                    isLiking={Boolean(likingCommentIds?.includes(comment.id))}
                    onReply={openInlineReply}
                    onEdit={handleSaveEdit}
                    onDelete={onDeleteComment}
                    isDeleting={deletingCommentId === comment.id}
                  />
                  {replies.length > 0 ? (
                    <div className="ml-9 sm:ml-10">
                      {replies.map((reply) => (
                        <CommentItem
                          key={reply.id}
                          comment={reply}
                          isReply
                          onToggleLike={onToggleLikeComment}
                          isLiking={Boolean(likingCommentIds?.includes(reply.id))}
                          onReply={onReplySelect}
                          onEdit={handleSaveEdit}
                          onDelete={onDeleteComment}
                          isDeleting={deletingCommentId === reply.id}
                        />
                      ))}
                    </div>
                  ) : null}
                  {replyingToCommentId === comment.id ? (
                    <div className="ml-9 mb-2 mt-1 sm:ml-10">
                      <ReplyInput
                        avatarUrl={currentUserAvatar}
                        avatarName={currentUserName}
                        isPremium={currentUserPremium}
                        value={replyDraft}
                        isSubmitting={isSubmittingComment}
                        placeholder={t('post.comments.replyPlaceholder', {
                          name: commentView.authorName,
                        })}
                        onValueChange={setReplyDraft}
                        onCancel={closeInlineReply}
                        onSubmit={() => {
                          void submitInlineReply(comment);
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {canLoadMore && !showEmptyState ? (
          <button
            type="button"
            onClick={onLoadMore}
            className="mt-3 inline-flex rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-600 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45] dark:hover:text-indigo-300"
          >
            {t('post.comments.loadMore')}
          </button>
        ) : null}

        {isLoadingComments ? (
          <div className="mt-2 space-y-1">
            {[...Array(3)].map((_, i) => (
              <CommentSkeleton key={i} />
            ))}
          </div>
        ) : null}
      </div>

      <div className="post-detail-comment-composer shrink-0 border-t border-slate-200/70 bg-white/90 px-4 py-3.5 backdrop-blur dark:border-[#33415f] dark:bg-[#101827]/94 sm:px-5">
        {showQuickSuggestions ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {quickCommentSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setDraftValue(suggestion)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 dark:border-[#33415f] dark:bg-[#172237] dark:text-indigo-300 dark:hover:bg-[#1d2b45]"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}
        <CommentInput
          inputRef={commentInputRef}
          avatarUrl={currentUserAvatar}
          avatarName={currentUserName}
          isPremium={currentUserPremium}
          isSubmitting={isSubmittingComment}
          replyToName={replyTarget?.authorName}
          onCancelReply={onCancelReply}
          value={draftValue}
          onValueChange={setDraftValue}
          onSubmit={(content) => onSubmitComment(content, replyTarget?.commentId || null)}
        />
      </div>
    </section>
  );
};

export default CommentPanel;
