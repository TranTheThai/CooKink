import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotificationStore } from '../../store/useNotificationStore';
import { connectSocket, disconnectSocket } from '../../services/socket';
import { NotificationDropdown } from './NotificationDropdown';

export const NotificationBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { token, isAuthenticated } = useAuth();
  const { unreadCount, fetchUnreadCount, addRealtimeNotification, reset } = useNotificationStore();

  useEffect(() => {
    if (isAuthenticated && token) {
      // 1. Fetch initial unread count
      fetchUnreadCount(token);

      // 2. Connect socket for real-time updates
      const socket = connectSocket(token);

      // 3. Listen for new notifications
      const handleNewNotification = (notification: any) => {
        addRealtimeNotification(notification);
      };

      socket.on('new_notification', handleNewNotification);

      return () => {
        socket.off('new_notification', handleNewNotification);
      };
    } else {
      // Clean up when user logs out
      reset();
      disconnectSocket();
    }
  }, [isAuthenticated, token, fetchUnreadCount, addRealtimeNotification, reset]);

  const toggleDropdown = () => setIsOpen((prev) => !prev);

  // Badge text: rule > 99 shows 99+
  const displayCount = unreadCount > 99 ? '99+' : unreadCount;

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        id="notification-bell-trigger"
        onClick={toggleDropdown}
        className={`relative p-2 rounded-full transition-all duration-200 focus:outline-none ${
          isOpen
            ? 'bg-purple-100 text-purple-600 dark:bg-[#1b2a46] dark:text-[#b8c9ff]'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-[#aebbd6] dark:hover:bg-[#172237] dark:hover:text-[#eef4ff]'
        }`}
        aria-label="Thông báo"
      >
        <Bell size={24} className={isOpen ? 'fill-purple-100' : ''} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[20px] h-[20px] px-1 text-[11px] font-bold text-white bg-red-500 rounded-full border-2 border-white dark:border-[#101827] transform translate-x-1/4 -translate-y-1/4 shadow-sm animate-in zoom-in duration-300">
            {displayCount}
          </span>
        )}
      </button>

      <NotificationDropdown isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </div>
  );
};
