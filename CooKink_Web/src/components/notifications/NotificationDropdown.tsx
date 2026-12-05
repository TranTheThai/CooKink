import React, { useEffect, useRef } from 'react';
import { useNotificationStore } from '../../store/useNotificationStore';
import { NotificationItem } from './NotificationItem';
import { useAuth } from '../../context/AuthContext';
import { Check, Loader2, BellOff } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDropdown: React.FC<Props> = ({ isOpen, onClose }) => {
  const { token } = useAuth();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    isLoading,
    hasMore,
    page,
    fetchNotifications,
    markAllAsReadAction,
    markAsReadAction,
  } = useNotificationStore();

  useEffect(() => {
    if (isOpen && token && notifications.length === 0 && !isLoading) {
      fetchNotifications(token, 1);
    }
  }, [isOpen, token, notifications.length, isLoading, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Don't close if clicking inside the dropdown or on the bell trigger
      // (Assuming the trigger has a specific id or we just let the parent handle the trigger)
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        // Only close if the click is outside the bell button too
        // We rely on the bell button to stop propagation or we check if it's the trigger
        const isTrigger = (event.target as Element).closest('#notification-bell-trigger');
        if (!isTrigger) {
          onClose();
        }
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleMarkAllAsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (token) {
      await markAllAsReadAction(token);
    }
  };

  const handleLoadMore = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (token && !isLoading && hasMore) {
      fetchNotifications(token, page + 1);
    }
  };

  const handleRead = (id: string) => {
    if (token) {
      markAsReadAction(id, token);
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#101827] rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)] border border-gray-100 dark:border-[#2f3b58] overflow-hidden z-50 flex flex-col max-h-[85vh] animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="p-4 border-b border-gray-100 dark:border-[#2f3b58] flex items-center justify-between bg-white dark:bg-[#101827] sticky top-0 z-10 shadow-sm dark:shadow-[0_8px_18px_rgba(0,0,0,0.25)]">
        <h3 className="font-bold text-lg text-gray-800 dark:text-[#f4f7ff] tracking-tight">Thông báo</h3>
        <button
          onClick={handleMarkAllAsRead}
          className="text-sm text-purple-500 hover:text-purple-600 dark:text-[#b8c9ff] dark:hover:text-[#d8e4ff] font-medium flex items-center gap-1 transition-colors bg-purple-50 hover:bg-purple-100 dark:bg-[#1b2a46] dark:hover:bg-[#24385c] px-2 py-1 rounded-md"
          title="Đánh dấu tất cả đã đọc"
        >
          <Check size={14} strokeWidth={2.5} />
          <span>Đã đọc tất cả</span>
        </button>
      </div>

      <div className="overflow-y-auto flex-1 overscroll-contain custom-scrollbar">
        {notifications.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 bg-purple-50 dark:bg-[#1b2a46] rounded-full flex items-center justify-center mb-3">
              <BellOff className="text-purple-300 dark:text-[#b8c9ff]" size={32} />
            </div>
            <p className="text-gray-500 dark:text-[#dce6ff] font-medium">Bạn chưa có thông báo nào</p>
            <p className="text-gray-400 dark:text-[#aebbd6] text-sm mt-1">
              Khi có người tương tác với bạn, thông báo sẽ xuất hiện ở đây.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-gray-50 dark:divide-[#2f3b58]">
            {notifications.map((notif) => (
              <NotificationItem
                key={notif._id}
                notification={notif}
                onRead={handleRead}
                onCloseDropdown={onClose}
              />
            ))}

            {isLoading && notifications.length === 0 && (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin text-purple-500 dark:text-[#b8c9ff]" size={24} />
              </div>
            )}

            {hasMore && notifications.length > 0 && (
              <button
                onClick={handleLoadMore}
                disabled={isLoading}
                className="py-3 text-sm text-purple-500 dark:text-[#b8c9ff] font-medium hover:bg-purple-50 dark:hover:bg-[#172237] transition-colors flex justify-center items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Đang tải...
                  </>
                ) : (
                  'Xem thêm'
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 
      <div className="p-3 border-t border-gray-100 bg-gray-50 text-center">
        <Link 
          to="/notifications" 
          onClick={onClose}
          className="text-sm text-gray-600 hover:text-purple-600 font-medium transition-colors"
        >
          Xem tất cả thông báo
        </Link>
      </div> 
      */}
    </div>
  );
};
