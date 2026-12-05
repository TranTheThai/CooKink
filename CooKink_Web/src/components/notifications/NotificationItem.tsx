import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Heart, MessageCircle, Star, UserPlus } from 'lucide-react';
import type { NotificationItemData } from '../../services/notificationApi';
import { getProfilePath } from '../../utils/profilePath';
import { getRecipeDetailPath } from '../../utils/recipeIdentity';
import { cloudinaryPresets, cloudinaryUrl } from '../../utils/cloudinary';
import avatarPlaceholderImg from '../../assets/user/avatarPlaceholderImg.png';

interface Props {
  notification: NotificationItemData;
  onRead: (id: string) => void;
  onCloseDropdown?: () => void;
}

export const NotificationItem: React.FC<Props> = ({ notification, onRead, onCloseDropdown }) => {
  const { _id, isRead, type, sender, metadata, targetId, targetType, createdAt } = notification;
  const [avatarError, setAvatarError] = useState(false);
  const senderName = sender?.displayName || sender?.name || sender?.username || 'Ai đó';
  const senderAvatar = sender?.avatarUrl || sender?.avatar || '';
  const avatarSrc =
    senderAvatar && !avatarError
      ? cloudinaryUrl(senderAvatar, cloudinaryPresets.thumb)
      : avatarPlaceholderImg;

  useEffect(() => {
    setAvatarError(false);
  }, [senderAvatar]);

  const handleClick = () => {
    if (!isRead) {
      onRead(_id);
    }
    if (onCloseDropdown) onCloseDropdown();
  };

  const getTargetUrl = () => {
    if (!targetId) return '#';
    switch (targetType) {
      case 'post':
        return `/post/${targetId}`;
      case 'recipe':
        return getRecipeDetailPath({ _id: targetId }, '/recipe');
      case 'user':
        return getProfilePath({ _id: targetId }, '#');
      default:
        return '#';
    }
  };

  const timeString = new Date(createdAt).toLocaleString('vi-VN');

  if (!targetId && type !== 'SYSTEM') {
    return (
      <div
        className={`p-4 border-b border-gray-100 dark:border-[#2f3b58] flex items-start gap-3 ${isRead ? 'bg-white dark:bg-[#101827]' : 'bg-purple-50 dark:bg-[#1b2a46]/70'}`}
      >
        <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-[#172237] flex items-center justify-center text-gray-500 dark:text-[#aebbd6] flex-shrink-0">
          <Bell size={20} />
        </div>
        <div className="flex-1">
          <p className="text-sm text-gray-500 dark:text-[#aebbd6] italic">
            Nội dung này không còn tồn tại.
          </p>
          <span className="text-xs text-gray-400 dark:text-[#7f8faa] mt-1 block">{timeString}</span>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (type) {
      case 'LIKE_POST':
        return (
          <>
            <span className="font-semibold">{senderName}</span> đã thích bài viết của bạn.
          </>
        );
      case 'COMMENT_POST':
        return (
          <>
            <span className="font-semibold">{senderName}</span> đã bình luận về bài viết của bạn:
            {metadata?.excerpt && (
              <span className="italic text-gray-600 dark:text-[#aebbd6] block mt-1">
                "{metadata.excerpt}"
              </span>
            )}
          </>
        );
      case 'REPLY_COMMENT':
        return (
          <>
            <span className="font-semibold">{senderName}</span> đã trả lời bình luận của bạn:
            {metadata?.excerpt && (
              <span className="italic text-gray-600 dark:text-[#aebbd6] block mt-1">
                "{metadata.excerpt}"
              </span>
            )}
          </>
        );
      case 'RATING_RECIPE':
        return (
          <>
            <span className="font-semibold">{senderName}</span> đã đánh giá {metadata?.ratingValue}{' '}
            sao cho công thức <span className="font-medium">{metadata?.recipeTitle}</span>.
          </>
        );
      case 'REPLY_RATING':
        return (
          <>
            <span className="font-semibold">{senderName}</span> đã trả lời đánh giá của bạn trên
            công thức <span className="font-medium">{metadata?.recipeTitle}</span>:
            {metadata?.excerpt && (
              <span className="italic text-gray-600 dark:text-[#aebbd6] block mt-1">
                "{metadata.excerpt}"
              </span>
            )}
          </>
        );
      case 'FOLLOW_USER':
        return (
          <>
            <span className="font-semibold">{senderName}</span> đã bắt đầu theo dõi bạn.
          </>
        );
      case 'SYSTEM':
        return (
          <>
            <span className="font-semibold">{metadata?.systemTitle || 'Hệ thống'}:</span>{' '}
            {metadata?.systemMessage}
          </>
        );
      default:
        return <span>Bạn có một thông báo mới.</span>;
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'LIKE_POST':
        return <Heart className="text-red-500" size={16} fill="currentColor" />;
      case 'COMMENT_POST':
      case 'REPLY_COMMENT':
        return <MessageCircle className="text-blue-500" size={16} fill="currentColor" />;
      case 'RATING_RECIPE':
      case 'REPLY_RATING':
        return <Star className="text-[#8670ff]" size={16} fill="currentColor" />;
      case 'FOLLOW_USER':
        return <UserPlus className="text-green-500" size={16} />;
      default:
        return <Bell className="text-purple-500" size={16} />;
    }
  };

  return (
    <Link
      to={getTargetUrl()}
      onClick={handleClick}
      className={`p-4 border-b border-gray-100 dark:border-[#2f3b58] flex items-start gap-3 transition-colors hover:bg-gray-50 dark:hover:bg-[#172237] ${isRead ? 'bg-white dark:bg-[#101827]' : 'bg-purple-50/50 dark:bg-[#1b2a46]/70'}`}
    >
      <div className="relative flex-shrink-0">
        <img
          src={avatarSrc}
          alt={senderName}
          className="w-10 h-10 rounded-full object-cover border border-gray-200 bg-white dark:border-[#33415f] dark:bg-[#172237]"
          onError={() => {
            if (senderAvatar) setAvatarError(true);
          }}
        />
        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-[#101827] rounded-full p-0.5 shadow-sm dark:shadow-[0_4px_10px_rgba(0,0,0,0.35)]">
          {getIcon()}
        </div>
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-800 dark:text-[#eef4ff]">{renderContent()}</p>
        <span className="text-xs text-gray-400 dark:text-[#7f8faa] mt-1 block">{timeString}</span>
      </div>
      {!isRead && (
        <div className="w-2 h-2 rounded-full bg-purple-500 dark:bg-[#b8c9ff] mt-2 flex-shrink-0"></div>
      )}
    </Link>
  );
};
