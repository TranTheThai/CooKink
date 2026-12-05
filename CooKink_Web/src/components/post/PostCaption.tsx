import React from 'react';
import { Link } from 'react-router-dom';

type PostCaptionProps = {
  content?: string;
  hashtags?: string[];
  postHref?: string;
  clampLines?: 1 | 2 | 3 | false;
  showHashtags?: boolean;
  variant?: 'default' | 'detail';
};

const normalizeHashtag = (value: string) => {
  const tag = value.trim();
  if (!tag) return '';
  return tag.startsWith('#') ? tag : `#${tag}`;
};

const PostCaption: React.FC<PostCaptionProps> = ({
  content,
  hashtags,
  postHref,
  clampLines = 3,
  showHashtags = true,
  variant = 'default',
}) => {
  const trimmedContent = content?.trim() || '';
  const normalizedHashtags = (hashtags || []).map(normalizeHashtag).filter(Boolean);
  const isDetail = variant === 'detail';

  if (!trimmedContent && (!showHashtags || normalizedHashtags.length === 0)) return null;

  const detailBaseClass = 'text-[18px] font-semibold leading-[1.35] text-slate-900 dark:text-[#f4f7ff] md:text-[18px]';
  const feedBaseClass = 'text-[14px] leading-[1.5] text-ink md:text-[15px]';
  const baseClass = isDetail ? detailBaseClass : feedBaseClass;
  const captionClass =
    clampLines === false
      ? baseClass
      : clampLines === 1
        ? `line-clamp-1 ${baseClass}`
        : clampLines === 2
          ? `line-clamp-2 ${baseClass}`
          : `line-clamp-3 ${baseClass}`;

  const captionBody = (
    <>
      {trimmedContent ? <p className={captionClass}>{trimmedContent}</p> : null}
      {showHashtags && normalizedHashtags.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {normalizedHashtags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${isDetail
                  ? 'bg-indigo-100/80 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'bg-[rgba(112,89,255,0.12)] text-[#6d59e8]'
                }`}
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <div className={isDetail ? 'mt-4' : 'mt-3'}>
      {postHref ? (
        <Link to={postHref} className="block text-left">
          {captionBody}
        </Link>
      ) : (
        captionBody
      )}
    </div>
  );
};

export default PostCaption;
