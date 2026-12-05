import React, { useState, useRef, useEffect } from 'react';
import { BadgeCheck, Edit2, Ellipsis, Flag, Globe2, Lock, Trash2, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import UserAvatar from '../ui/UserAvatar';
import ReportContentModal from '../report/ReportContentModal';
import { useAuth } from '../../context/AuthContext';
import type { PostVisibility } from '../../services/posts';
import { getProfilePath } from '../../utils/profilePath';

type PostHeaderProps = {
  postId?: string;
  authorName: string;
  authorId?: string;
  authorAvatar?: string;
  username?: string;
  createdAt?: string;
  visibility?: PostVisibility | string;
  isPublic?: boolean;
  isPremium?: boolean;
  postHref?: string;
  variant?: 'default' | 'detail';
  onMore?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

const PostHeader: React.FC<PostHeaderProps> = ({
  postId,
  authorName,
  authorId,
  authorAvatar,
  username,
  createdAt,
  visibility,
  isPublic,
  isPremium,
  postHref,
  variant = 'default',
  onMore,
  onEdit,
  onDelete,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const displayName = authorName?.trim() || t('post.header.fallbackUser');
  const isDetail = variant === 'detail';
  const handleText = username?.trim() || '';
  const timeText = createdAt?.trim() || '';
  const resolvedVisibility: PostVisibility =
    visibility === 'public' || visibility === 'friends' || visibility === 'private'
      ? visibility
      : isPublic === false
        ? 'private'
        : 'public';
  const visibilityMeta = {
    public: {
      icon: Globe2,
      label: t('post.header.visibilityPublic'),
    },
    friends: {
      icon: Users,
      label: t('post.header.visibilityFriends'),
    },
    private: {
      icon: Lock,
      label: t('post.header.visibilityPrivate'),
    },
  }[resolvedVisibility];
  const VisibilityIcon = visibilityMeta.icon;
  const normalizedPostId = postId?.trim() || '';
  const normalizedAuthorId = authorId?.trim() || '';
  const currentUserIds = [user?._id, user?.id, user?.uid]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  const profileHref = getProfilePath({ username: handleText, _id: normalizedAuthorId });
  const canReport = Boolean(
    user && normalizedPostId && normalizedAuthorId && !currentUserIds.includes(normalizedAuthorId),
  );
  const hasMenuItems = Boolean(onEdit || onDelete || onMore || canReport);

  const identityBlock = (
    <div className={`flex min-w-0 items-center gap-3 ${isDetail ? 'sm:gap-3.5' : ''}`}>
      {profileHref ? (
        <Link
          to={profileHref}
          className="shrink-0"
          aria-label={t('post.header.viewProfileAria', { name: displayName })}
        >
          <UserAvatar
            src={authorAvatar}
            name={displayName || username}
            size="lg"
            className={
              isDetail
                ? 'h-11 w-11 border border-white/70 text-[16px] shadow-[0_8px_20px_rgba(99,102,241,0.22)]'
                : 'border border-line'
            }
            isPremium={isPremium}
          />
        </Link>
      ) : (
        <UserAvatar
          src={authorAvatar}
          name={displayName || username}
          size="lg"
          className={
            isDetail
              ? 'h-11 w-11 border border-white/70 text-[16px] shadow-[0_8px_20px_rgba(99,102,241,0.22)]'
              : 'border border-line'
          }
          isPremium={isPremium}
        />
      )}
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          {profileHref ? (
            <Link
              to={profileHref}
              className={`truncate leading-[1.15] text-ink hover:underline decoration-1 underline-offset-2 ${isDetail ? 'text-[15px] font-extrabold' : 'text-[15px] font-extrabold'
                }`}
            >
              {displayName}
            </Link>
          ) : (
            <div
              className={`truncate leading-[1.15] text-ink ${isDetail ? 'text-[15px] font-extrabold' : 'text-[15px] font-extrabold'
                }`}
            >
              {displayName}
            </div>
          )}
        </div>
        <div
          className={`flex flex-wrap items-center gap-1.5 ${isDetail
              ? 'text-[12px] text-slate-500 dark:text-[#9cadcf] md:text-[13px]'
              : 'text-[12px] text-muted md:text-[13px]'
            }`}
        >
          {handleText ? (
            profileHref ? (
              <Link
                to={profileHref}
                className="truncate hover:underline decoration-1 underline-offset-2"
              >
                {handleText}
              </Link>
            ) : (
              <span className="truncate">{handleText}</span>
            )
          ) : null}
          {handleText && timeText ? (
            <span className="text-slate-300 dark:text-[#52617f]">·</span>
          ) : null}
          {timeText ? <span>{timeText}</span> : null}
          {(handleText || timeText) && visibilityMeta ? (
            <span className="text-slate-300 dark:text-[#52617f]">·</span>
          ) : null}
          {visibilityMeta ? (
            <span className="inline-flex items-center gap-1">
              <VisibilityIcon size={13} />
              {visibilityMeta.label}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex items-start justify-between gap-3">
      {postHref && !profileHref ? (
        <Link to={postHref} className="min-w-0 flex-1 text-left">
          {identityBlock}
        </Link>
      ) : (
        <div className="min-w-0 flex-1">{identityBlock}</div>
      )}

      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setShowDropdown(!showDropdown);
          }}
          className={`grid shrink-0 place-items-center rounded-full transition ${isDetail
              ? 'h-9 w-9 text-muted dark:hover:bg-soft hover:bg-slate-100 hover:text-ink'
              : 'h-9 w-9 text-muted dark:hover:bg-soft hover:bg-slate-100 hover:text-ink'
            }`}
          aria-label={t('post.header.menuAria')}
        >
          <Ellipsis size={18} />
        </button>

        {showDropdown && hasMenuItems && (
          <div className="absolute right-0 top-full z-10 mt-1 w-48 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg dark:border-[#33415f] dark:bg-[#121b2f]">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  onEdit();
                }}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] font-medium text-ink transition hover:bg-soft dark:text-[#dce6ff] dark:hover:bg-[#172237]"
              >
                <Edit2 size={16} />
                {t('post.header.editPost')}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  onDelete();
                }}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] font-medium text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/30"
              >
                <Trash2 size={16} />
                {t('post.header.deletePost')}
              </button>
            )}

            {canReport && (
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  setReportModalOpen(true);
                }}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] font-medium text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/30"
              >
                <Flag size={16} />
                {t('post.header.reportPost')}
              </button>
            )}

            {onMore && (
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  onMore();
                }}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] font-medium text-ink transition hover:bg-soft dark:text-[#dce6ff] dark:hover:bg-[#172237]"
              >
                <Ellipsis size={16} />
                {t('post.header.viewMore')}
              </button>
            )}
          </div>
        )}
      </div>

      {normalizedPostId && (
        <ReportContentModal
          open={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          reportTargetType="post"
          reportTargetId={normalizedPostId}
        />
      )}
    </div>
  );
};

export default PostHeader;
