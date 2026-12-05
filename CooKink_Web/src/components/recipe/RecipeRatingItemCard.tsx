import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Star,
  ThumbsUp,
  Flag,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RecipeRatingItem } from '../../services/recipes';
import type { AuthUser } from '../../context/AuthContext';
import UserAvatar from '../ui/UserAvatar';
import ReportContentModal from '../report/ReportContentModal';
import { getProfilePath } from '../../utils/profilePath';

const formatRatingDate = (value: string | undefined) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
};

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const getUserProfileHref = (
  userField:
    | {
        _id?: string;
        uid?: string;
        username?: string;
      }
    | null
    | undefined,
) => {
  return getProfilePath({
    username: userField?.username,
    _id: toNonEmptyString(userField?._id),
    uid: toNonEmptyString(userField?.uid),
  });
};

type RecipeRatingItemCardProps = {
  item: RecipeRatingItem;
  user: AuthUser | null;
  recipeAuthorId?: string;
  likingRatingIds: string[];
  replyingRatingIds: string[];
  openReplyBoxRatingId: string;
  replyDraft: string;
  onSetReplyDraft: (val: string) => void;
  onToggleLike: (ratingId: string) => void;
  onToggleReplyBox: (ratingId: string) => void;
  onReply: (rootRatingId: string, targetRatingId: string) => void;
  onRemoveRating: () => void;
  onRemoveReply: (ratingId: string, replyId: string) => void;
  onEditReply: (ratingId: string, replyId: string, content: string) => Promise<void>;
  onEditRatingRequest: () => void; // scrolls to top
};

const RecipeRatingItemCard: React.FC<RecipeRatingItemCardProps> = ({
  item,
  user,
  recipeAuthorId,
  likingRatingIds,
  replyingRatingIds,
  openReplyBoxRatingId,
  replyDraft,
  onSetReplyDraft,
  onToggleLike,
  onToggleReplyBox,
  onReply,
  onRemoveRating,
  onRemoveReply,
  onEditReply,
  onEditRatingRequest,
}) => {
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [editingReplyId, setEditingReplyId] = useState('');
  const [editReplyContent, setEditReplyContent] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [openReplyMenuId, setOpenReplyMenuId] = useState('');
  const [visibleRepliesCount, setVisibleRepliesCount] = useState(1);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string>('');
  const [fixedHeight, setFixedHeight] = useState<number | null>(null);
  const articleRef = useRef<HTMLElement>(null);

  const name = item.userId?.displayName || item.userId?.name || t('recipe.detail.userFallbackName');
  const avatar = item.userId?.avatarUrl || '';
  const isLiking = likingRatingIds.includes(item._id);
  const isReplying = replyingRatingIds.includes(item._id) || (replyTargetId ? replyingRatingIds.includes(replyTargetId) : false);
  const isReplyBoxOpen = openReplyBoxRatingId === item._id;
  const isAuthor = user && (item.userId?._id === user.id || item.userId?.uid === user.id);
  const canReply = user && (user.id === recipeAuthorId || item.userId?._id === user.id || item.userId?.uid === user.id);
  const userProfileHref = getUserProfileHref(item.userId);

  const handleReplyClick = (targetId: string) => {
    if (isReplyBoxOpen && replyTargetId === targetId) {
      onToggleReplyBox(item._id);
      return;
    }
    if (!isReplyBoxOpen) {
      onToggleReplyBox(item._id);
    }
    setReplyTargetId(targetId);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setIsMenuOpen(false);
        setOpenReplyMenuId('');
      }
    };
    if (isMenuOpen || openReplyMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen, openReplyMenuId]);

  const handleStartEditReply = (replyId: string, content: string) => {
    setOpenReplyMenuId('');
    setEditingReplyId(replyId);
    setEditReplyContent(content);
  };

  const handleSaveEditReply = async (replyId: string) => {
    const trimmed = editReplyContent.trim();
    if (!trimmed || isSavingEdit) return;
    setIsSavingEdit(true);
    try {
      await onEditReply(item._id, replyId, trimmed);
      setEditingReplyId('');
    } catch {
      // error toast handled in parent
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleSeeMore = () => {
    if (!fixedHeight && articleRef.current) {
      // Record the current height before adding more items
      setFixedHeight(articleRef.current.offsetHeight);
    }
    setVisibleRepliesCount((prev) => prev + 10);
  };

  const handleShowLess = () => {
    setVisibleRepliesCount(1);
    setFixedHeight(null);
  };

  return (
    <article 
      ref={articleRef}
      className="rounded-[12px] border border-line bg-surface px-3 py-3 overflow-y-auto"
      style={fixedHeight ? { height: fixedHeight } : { maxHeight: 500 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {userProfileHref ? (
            <Link
              to={userProfileHref}
              className="shrink-0"
              aria-label={t('recipe.detail.viewAuthorProfileAria', { name })}
            >
              <UserAvatar
                src={avatar}
                name={name || item.userId?.username || item.userId?._id}
                size="md"
                className="border border-line"
                isPremium={item.userId?.premium?.isActive}
              />
            </Link>
          ) : (
            <UserAvatar
              src={avatar}
              name={name || item.userId?.username || item.userId?._id}
              size="md"
              className="border border-line"
              isPremium={item.userId?.premium?.isActive}
            />
          )}
          <div>
            {userProfileHref ? (
              <Link
                to={userProfileHref}
                className="text-[15px] font-semibold text-ink hover:underline decoration-1 underline-offset-2"
              >
                {name}
              </Link>
            ) : (
              <div className="text-[15px] font-semibold text-ink">{name}</div>
            )}
            <div className="text-[12px] text-muted">{formatRatingDate(item.createdAt)}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-0.5 text-[#8670ff]">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={14}
                className={star <= item.rating ? 'fill-current' : 'text-[#e5e7eb]'}
              />
            ))}
          </div>
          {isAuthor && (
            <div className="relative shrink-0" ref={isMenuOpen ? menuRef : null}>
              <button
                type="button"
                onClick={() => {
                  if (isMenuOpen) setIsMenuOpen(false);
                  else {
                    setOpenReplyMenuId('');
                    setIsMenuOpen(true);
                  }
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
              >
                <MoreHorizontal size={15} />
              </button>
              {isMenuOpen && (
                <div className="absolute right-0 top-full z-30 mt-1 w-[140px] overflow-hidden rounded-xl border border-line bg-surface shadow-app">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onEditRatingRequest();
                    }}
                    className="block w-full px-3 py-2 text-left text-[14px] text-ink transition hover:bg-soft"
                  >
                    {t('recipe.detail.ratings.edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      if (window.confirm(t('recipe.detail.ratings.deleteRatingConfirm'))) {
                        onRemoveRating();
                      }
                    }}
                    className="block w-full px-3 py-2 text-left text-[14px] text-red-500 transition hover:bg-soft"
                  >
                    {t('recipe.detail.ratings.delete')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {item.content ? (
        <p className="mt-2 text-[14px] leading-[1.55] text-ink/90">{item.content}</p>
      ) : null}

      <div className="mt-3 flex items-center gap-4 border-t border-line pt-2.5">
        <button
          type="button"
          disabled={isLiking}
          onClick={() => onToggleLike(item._id)}
          className={`inline-flex items-center gap-1.5 text-[13px] font-semibold transition ${
            item.liked ? 'text-[#3b82f6] dark:text-[#60a5fa]' : 'text-muted hover:text-ink'
          } disabled:opacity-50`}
        >
          <ThumbsUp size={14} className={item.liked ? 'fill-current' : ''} />
          {item.likeCount && item.likeCount > 0 ? item.likeCount : t('recipe.detail.ratings.like')}
        </button>
        {canReply && (
          <button
            type="button"
            onClick={() => handleReplyClick(item._id)}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-ink"
          >
            <MessageCircle size={14} />
            {t('recipe.detail.ratings.reply')}
          </button>
        )}
        {user && item.userId && item.userId.uid !== user.id && item.userId._id !== user.id && (
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-red-500"
          >
            <Flag size={14} />
            {t('report.modal.action')}
          </button>
        )}
      </div>

      {isReplyBoxOpen && (
        <div className="mt-3 rounded-[10px] bg-soft p-2.5">
          {replyTargetId && replyTargetId !== item._id && (() => {
            const targetReply = item.replies?.find(r => r._id === replyTargetId);
            if (!targetReply) return null;
            const targetName = targetReply.userId?.displayName || targetReply.userId?.name || targetReply.userId?.username || t('recipe.detail.userFallbackName');
            return (
              <div className="mb-2 flex items-center justify-between text-[12px] text-muted px-1">
                <span>{t('recipe.detail.ratings.replyingTo')} <strong>@{targetName}</strong></span>
                <button type="button" onClick={() => setReplyTargetId(item._id)} className="hover:text-ink transition" aria-label="Cancel">
                  <X size={14} />
                </button>
              </div>
            );
          })()}
          <textarea
            value={replyDraft}
            onChange={(e) => onSetReplyDraft(e.target.value)}
            placeholder={t('recipe.detail.ratings.replyPlaceholder')}
            className="w-full resize-none rounded-[8px] border border-line bg-white dark:bg-surface px-3 py-2 text-[13px] text-ink outline-none transition focus:border-[#9aa8ff] dark:focus:border-[#8670ff] focus:ring-1 focus:ring-[#9aa8ff] dark:focus:ring-[#8670ff]"
            rows={2}
          />
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              disabled={isReplying || !replyDraft.trim()}
              onClick={() => onReply(item._id, replyTargetId || item._id)}
              className="inline-flex h-8 items-center justify-center rounded-[8px] bg-ink dark:bg-[#e4e6eb] px-4 text-[13px] font-semibold text-white dark:text-[#111111] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isReplying ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                t('recipe.detail.ratings.send')
              )}
            </button>
          </div>
        </div>
      )}

      {item.replies && item.replies.length > 0 && (() => {
        const remainingReplies = item.replies.length - visibleRepliesCount;
        const loadMoreCount = Math.min(10, remainingReplies);

        return (
          <div className="mt-3 flex flex-col space-y-2.5 border-l-[2px] border-line pl-4 pr-1">
            {item.replies.slice(0, visibleRepliesCount).map((reply) => {
              const replyName =
                reply.userId?.displayName ||
                reply.userId?.name ||
                t('recipe.detail.userFallbackName');
              const replyAvatar = reply.userId?.avatarUrl || '';
              const isReplyAuthor =
                user && (reply.userId?._id === user.id || reply.userId?.uid === user.id);
              const isEditingThis = editingReplyId === reply._id;
              const isThisReplyMenuOpen = openReplyMenuId === reply._id;
              const replyProfileHref = getUserProfileHref(reply.userId);

              return (
                <div key={reply._id} className="rounded-[10px] p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {replyProfileHref ? (
                        <Link
                          to={replyProfileHref}
                          className="shrink-0"
                          aria-label={t('recipe.detail.viewAuthorProfileAria', { name: replyName })}
                        >
                          <UserAvatar
                            src={replyAvatar}
                            name={replyName || reply.userId?.username || reply.userId?._id}
                            size="md"
                            className="border border-line bg-white dark:bg-transparent"
                            isPremium={reply.userId?.premium?.isActive}
                          />
                        </Link>
                      ) : (
                        <UserAvatar
                          src={replyAvatar}
                          name={replyName || reply.userId?.username || reply.userId?._id}
                          size="md"
                          className="border border-line bg-white dark:bg-transparent"
                          isPremium={reply.userId?.premium?.isActive}
                        />
                      )}
                      {replyProfileHref ? (
                        <Link
                          to={replyProfileHref}
                          className="text-[15px] font-semibold text-ink hover:underline decoration-1 underline-offset-2"
                        >
                          {replyName}
                        </Link>
                      ) : (
                        <div className="text-[15px] font-semibold text-ink">{replyName}</div>
                      )}
                      
                      {reply.replyToUserId && (
                        <div className="text-[14px] text-muted flex items-center gap-1 ml-0.5">
                          <span>↪</span>
                          <span className="font-medium text-ink/80">
                            @{reply.replyToUserId.displayName || reply.replyToUserId.name || reply.replyToUserId.username || t('recipe.detail.userFallbackName')}
                          </span>
                        </div>
                      )}

                      <div className="text-[12px] text-muted">
                        {formatRatingDate(reply.createdAt)}
                      </div>
                    </div>

                    {isReplyAuthor && !isEditingThis && (
                      <div className="relative shrink-0" ref={isThisReplyMenuOpen ? menuRef : null}>
                        <button
                          type="button"
                          onClick={() => {
                            if (isThisReplyMenuOpen) setOpenReplyMenuId('');
                            else {
                              setIsMenuOpen(false);
                              setOpenReplyMenuId(reply._id);
                            }
                          }}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
                        >
                          <MoreHorizontal size={14} />
                        </button>
                        {isThisReplyMenuOpen && (
                          <div className="absolute right-0 top-full z-30 mt-1 w-[120px] overflow-hidden rounded-xl border border-line bg-surface shadow-app">
                            <button
                              type="button"
                              onClick={() => handleStartEditReply(reply._id, reply.content)}
                              className="block w-full px-3 py-2 text-left text-[13px] text-ink transition hover:bg-soft"
                            >
                              {t('recipe.detail.ratings.edit')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenReplyMenuId('');
                                if (window.confirm(t('recipe.detail.ratings.deleteReplyConfirm'))) {
                                  onRemoveReply(item._id, reply._id);
                                }
                              }}
                              className="block w-full px-3 py-2 text-left text-[13px] text-red-500 transition hover:bg-soft"
                            >
                              {t('recipe.detail.ratings.delete')}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditingThis ? (
                    <div className="mt-2">
                      <textarea
                        value={editReplyContent}
                        onChange={(e) => setEditReplyContent(e.target.value)}
                        className="w-full resize-none rounded-[8px] border border-line bg-white dark:bg-surface px-3 py-2 text-[13px] text-ink outline-none transition focus:border-[#9aa8ff] dark:focus:border-[#8670ff] focus:ring-1 focus:ring-[#9aa8ff] dark:focus:ring-[#8670ff]"
                        rows={2}
                      />
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingReplyId('')}
                          className="px-2 py-1 text-[12px] font-semibold text-muted transition hover:text-ink"
                        >
                          {t('recipe.detail.ratings.cancel')}
                        </button>
                        <button
                          type="button"
                          disabled={!editReplyContent.trim() || isSavingEdit}
                          onClick={() => void handleSaveEditReply(reply._id)}
                          className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--primary-2)] px-3 py-1 text-[12px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isSavingEdit ? <Loader2 size={12} className="animate-spin" /> : null}
                          {t('recipe.detail.ratings.save')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1">
                      <p className="text-[13px] leading-[1.55] text-ink/90">{reply.content}</p>
                      <div className="mt-2 flex items-center gap-4 border-t border-line/50 pt-2">
                        <button
                          type="button"
                          disabled={likingRatingIds.includes(reply._id)}
                          onClick={() => onToggleLike(reply._id)}
                          className={`inline-flex items-center gap-1.5 text-[12px] font-semibold transition ${
                            reply.liked ? 'text-[#3b82f6] dark:text-[#60a5fa]' : 'text-muted hover:text-ink'
                          } disabled:opacity-50`}
                        >
                          <ThumbsUp size={13} className={reply.liked ? 'fill-current' : ''} />
                          {reply.likeCount && reply.likeCount > 0 ? reply.likeCount : t('recipe.detail.ratings.like')}
                        </button>
                        {canReply && (
                          <button
                            type="button"
                            onClick={() => handleReplyClick(reply._id)}
                            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-ink"
                          >
                            <MessageCircle size={13} />
                            {t('recipe.detail.ratings.reply')}
                          </button>
                        )}
                        {user && reply.userId && reply.userId.uid !== user.id && reply.userId._id !== user.id && (
                          <button
                            type="button"
                            onClick={() => setReportModalOpen(true)} // Note: You'd need a specific target ID for reply reporting if backend supports it. For now, it reports root or is not handled differently. Or we can just skip it or pass reply._id
                            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-red-500"
                          >
                            <Flag size={13} />
                            {t('report.modal.action')}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {(remainingReplies > 0 || visibleRepliesCount > 1) && (
              <div className="mt-2 flex items-center justify-between sticky bottom-0 bg-surface/90 backdrop-blur-sm py-1">
                {remainingReplies > 0 ? (
                  <button
                    type="button"
                    onClick={handleSeeMore}
                    className="flex items-center gap-1 text-[13px] font-semibold text-muted transition hover:text-ink dark:hover:text-[#cdd9f2]"
                  >
                    {t('recipe.detail.ratings.seeMoreReplies', { count: loadMoreCount })}
                    <ChevronDown size={14} />
                  </button>
                ) : <div />}
                
                {visibleRepliesCount > 1 && item.replies.length > 1 && (
                  <button
                    type="button"
                    onClick={handleShowLess}
                    className="text-[13px] font-semibold text-muted transition hover:text-ink dark:hover:text-[#cdd9f2]"
                  >
                    {t('recipe.detail.ratings.showLessReplies', 'Ẩn bớt')}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })()}

      <ReportContentModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        reportTargetType="rating"
        reportTargetId={item._id}
      />
    </article>
  );
};

export default RecipeRatingItemCard;
