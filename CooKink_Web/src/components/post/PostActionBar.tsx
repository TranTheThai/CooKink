import React from 'react';
import { Bookmark, MessageCircle, Share, ThumbsUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatCompactNumber } from '../../utils/formatCompactNumber';

type PostActionBarProps = {
  likeCount?: number;
  commentCount?: number;
  liked?: boolean;
  saved?: boolean;
  commentHref?: string;
  variant?: 'default' | 'detail';
  onLike?: () => void;
  onComment?: () => void;
  onSave?: () => void;
  onShare?: () => void;
  shareHref?: string;
};

const toDisplayCount = (value: unknown) => formatCompactNumber(Math.max(Number(value) || 0, 0));

const PostActionBar: React.FC<PostActionBarProps> = ({
  likeCount,
  commentCount,
  liked,
  saved,
  commentHref,
  variant = 'default',
  onLike,
  onComment,
  onSave,
  onShare,
  shareHref,
}) => {
  const { t } = useTranslation();
  const isDetail = variant === 'detail';

  const getActionClass = (type: 'like' | 'comment' | 'share' | 'save', isActive: boolean = false) => {
    const base = 'group inline-flex h-10 w-full items-center justify-center gap-1.5 sm:gap-2 rounded-full px-2 sm:px-3 text-[13px] font-medium transition active:scale-95 md:text-[14px]';
    if (isActive) {
      if (type === 'like') return `${base} bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400`;
      return `${base} bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400`;
    }
    return `${base} text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200`;
  };

  const handleShare = async () => {
    if (onShare) {
      onShare();
      return;
    }

    if (!shareHref || typeof window === 'undefined') return;
    const url = shareHref.startsWith('http') ? shareHref : `${window.location.origin}${shareHref}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ url });
        return;
      } catch {
        return;
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Keep silent when clipboard is blocked by browser permissions.
      }
    }
  };

  return (
    <div className={isDetail ? 'mt-6' : 'mt-5 border-t border-slate-100 pt-4 dark:border-slate-700/70'}>
      <div className={`grid grid-cols-4 items-center ${isDetail ? 'gap-2 sm:gap-2.5' : 'gap-1 sm:gap-2'}`}>
        <button type="button" onClick={onLike} className={getActionClass('like', liked)}>
          <ThumbsUp
            size={18}
            className={`transition-transform duration-300 ${liked ? 'scale-110' : 'group-hover:scale-110 group-hover:-rotate-6'}`}
            fill={liked ? 'currentColor' : 'none'}
            strokeWidth={liked ? 2 : 1.75}
          />
          <span>{toDisplayCount(likeCount)}</span>
        </button>

        {commentHref ? (
          <Link to={commentHref} className={getActionClass('comment')}>
            <MessageCircle 
              size={18} 
              className="transition-transform duration-300 group-hover:scale-110" 
              strokeWidth={1.75}
            />
            <span>{toDisplayCount(commentCount)}</span>
          </Link>
        ) : (
          <button type="button" onClick={onComment} className={getActionClass('comment')}>
            <MessageCircle 
              size={18} 
              className="transition-transform duration-300 group-hover:scale-110"
              strokeWidth={1.75}
            />
            <span>{toDisplayCount(commentCount)}</span>
          </button>
        )}

        <button type="button" onClick={onSave} className={getActionClass('save', saved)}>
          <Bookmark
            size={18}
            className={`transition-transform duration-300 ${saved ? 'scale-110' : 'group-hover:scale-110'}`}
            fill={saved ? 'currentColor' : 'none'}
            strokeWidth={saved ? 2 : 1.75}
          />
          <span className="hidden sm:inline">{t('post.actions.save')}</span>
        </button>

        <button type="button" onClick={() => void handleShare()} className={getActionClass('share')}>
          <Share 
            size={18} 
            className="transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
            strokeWidth={1.75}
          />
          <span className="hidden sm:inline">{t('post.actions.share')}</span>
        </button>
      </div>
    </div>
  );
};

export default PostActionBar;

