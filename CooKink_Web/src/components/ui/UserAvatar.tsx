import React, { useEffect, useState } from 'react';
import { cloudinaryUrl, cloudinaryPresets } from '../../utils/cloudinary';
import PremiumAvatarFrame from './PremiumAvatarFrame';
import avatarPlaceholderImg from '../../assets/user/avatarPlaceholderImg.png';

export type UserAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

type UserAvatarProps = {
  src?: string;
  name?: string;
  size?: UserAvatarSize;
  className?: string;
  isPremium?: boolean;
};

const SIZE_CLASS: Record<UserAvatarSize, string> = {
  sm: 'h-11 w-11 text-[12px]',
  md: 'h-11 w-11 text-[14px]',
  lg: 'h-11 w-11 text-[16px]',
  xl: 'h-52 w-52 text-[72px]',
};

const joinClassNames = (...classes: Array<string | undefined>) => classes.filter(Boolean).join(' ');

const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  size = 'md',
  className,
  isPremium,
}) => {
  const [imageError, setImageError] = useState(false);
  const normalizedSrcRaw = typeof src === 'string' ? src.trim() : '';
  const normalizedSrc = normalizedSrcRaw
    ? cloudinaryUrl(normalizedSrcRaw, cloudinaryPresets.thumb)
    : '';
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const displayName = normalizedName.split('|')[0]?.trim() || '';

  useEffect(() => {
    setImageError(false);
  }, [normalizedSrc]);

  const label = displayName || 'User avatar';
  const imageSrc = normalizedSrc && !imageError ? normalizedSrc : avatarPlaceholderImg;

  return (
    <PremiumAvatarFrame
      isPremium={isPremium}
      className={joinClassNames(
        'relative inline-flex shrink-0 rounded-full',
        SIZE_CLASS[size],
        className,
      )}
    >
      <span
        className={joinClassNames(
          'relative z-10 inline-flex h-full w-full overflow-hidden rounded-full bg-[#f4f6fb]',
          isPremium ? 'border-[1.5px] border-white dark:border-[#0f172a]' : 'shadow-sm',
        )}
        aria-label={label}
      >
        <img
          src={imageSrc}
          alt={label}
          className="h-full w-full object-cover"
          onError={() => {
            if (normalizedSrc) setImageError(true);
          }}
        />
      </span>
    </PremiumAvatarFrame>
  );
};

export default UserAvatar;
