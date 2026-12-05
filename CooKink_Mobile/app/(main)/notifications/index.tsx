import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { usePaginatedResource } from '../../../src/hooks/usePaginatedResource';
import { useUnreadCount } from '../../../src/hooks/useUnreadCount';
import { onNotificationNew, offNotificationNew } from '../../../src/services/socket';
import { getNotifications, markAsRead, markAllAsRead, type NotificationItem } from '../../../src/services/notifications';
import { useTheme } from '../../../src/context/ThemeContext';
import UserAvatar from '../../../src/components/ui/UserAvatar';
import { BellRing, CheckCircle2, Heart, MessageCircle, UserPlus, Info, Star, ChevronLeft } from 'lucide-react-native';
import GradientHeader from '../../../src/components/layout/GradientHeader';


const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return `${diffInSeconds} giây trước`;
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} giờ trước`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays} ngày trước`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths} tháng trước`;
  return `${Math.floor(diffInMonths / 12)} năm trước`;
};


const formatNotificationText = (notification: NotificationItem) => {
  const senderName = notification.sender?.name || notification.sender?.username || 'Hệ thống';
  
  switch (notification.type) {
    case 'FOLLOW_USER':
    case 'FOLLOW':
      return `${senderName} đã theo dõi bạn`;
    case 'LIKE_POST':
      return `${senderName} đã thích bài viết của bạn`;
    case 'COMMENT_POST':
      return `${senderName} đã bình luận bài viết của bạn${notification.metadata?.excerpt ? `: "${notification.metadata.excerpt}"` : ''}`;
    case 'LIKE_RECIPE':
    case 'SAVE_RECIPE':
      return `${senderName} đã tương tác với công thức của bạn`;
    case 'RATING_RECIPE':
      return `${senderName} đã đánh giá công thức của bạn${notification.metadata?.excerpt ? `: "${notification.metadata.excerpt}"` : ''}`;
    case 'COMMENT_RECIPE':
      return `${senderName} đã bình luận công thức của bạn${notification.metadata?.excerpt ? `: "${notification.metadata.excerpt}"` : ''}`;
    case 'REPLY_COMMENT':
      return `${senderName} đã trả lời bình luận của bạn${notification.metadata?.excerpt ? `: "${notification.metadata.excerpt}"` : ''}`;
    case 'REPLY_RATING':
      return `${senderName} đã trả lời đánh giá của bạn${notification.metadata?.excerpt ? `: "${notification.metadata.excerpt}"` : ''}`;
    case 'SYSTEM':
      return notification.metadata?.systemMessage || notification.metadata?.systemTitle || 'Thông báo từ hệ thống';
    case 'NEW_MESSAGE':
      return `${senderName} đã nhắn tin cho bạn${notification.metadata?.excerpt ? `: "${notification.metadata.excerpt}"` : ''}`;
    default:
      return `${senderName} đã gửi cho bạn một thông báo`;
  }
};

const resolveNotificationRoute = (notification: NotificationItem) => {
  const { type, targetType, targetId } = notification;

  if (targetType === 'recipe' || targetType === 'RECIPE') {
    if (targetId) {
      if (type === 'RATING_RECIPE' || type === 'REPLY_RATING') {
        return `/recipe/${targetId}?scrollTo=reviews`;
      }
      if (type === 'COMMENT_RECIPE' || type === 'REPLY_COMMENT') {
        return `/recipe/${targetId}?scrollTo=comments`;
      }
      return `/recipe/${targetId}`;
    }
  }
  
  if (type === 'LIKE_RECIPE' && targetId) {
    return `/recipe/${targetId}`;
  }

  if (targetType === 'post' || targetType === 'POST' || type === 'LIKE_POST' || type === 'COMMENT_POST') {
    if (targetId) return `/(main)/posts/${targetId}`;
    return 'unsupported_post';
  }

  if (type === 'FOLLOW_USER' || type === 'FOLLOW') {
    if (notification.sender?._id || (notification.sender as any)?.id) {
      return `/(main)/users/${notification.sender?._id || (notification.sender as any)?.id}`;
    }
    return 'unsupported_user';
  }
  
  if (type === 'NEW_MESSAGE') {
    return 'unsupported_message';
  }

  return null;
};

export default function NotificationsScreen() {
  const { token, isAuthenticated } = useAuth();
  const router = useRouter();
  const { isDark } = useTheme();
  const { unreadCount, fetchCount } = useUnreadCount();

  const fetchNotifs = useCallback(async ({ page }: { page?: number }) => {
    if (!token) throw new Error('Not authenticated');
    return await getNotifications(page || 1, token);
  }, [token]);

  const {
    items: notifications,
    setItems: setNotifications,
    loading,
    refreshing,
    hasMore,
    error,
    loadMore,
    refresh
  } = usePaginatedResource<NotificationItem>({
    fetchPage: fetchNotifs as any, // Cast because the interface mismatches slightly
    limit: 20,
    enabled: !!token,
  });

  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!isAuthenticated && !loading) {
      router.replace('/(auth)/login');
    }
  }, [isAuthenticated, loading, router]);

  // Listen to new socket notifications to refresh list
  useEffect(() => {
    const handleNewNotif = () => {
      refresh();
    };
    onNotificationNew(handleNewNotif);
    return () => {
      offNotificationNew(handleNewNotif);
    };
  }, [refresh]);

  const handleMarkAllAsRead = async () => {
    if (!token) return;
    try {
      setMarkingAll(true);
      await markAllAsRead(token);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      fetchCount();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Không thể đánh dấu tất cả đã đọc.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handlePressNotification = async (notif: NotificationItem) => {
    if (!token) return;

    // Mark as read optimistically
    if (!notif.isRead) {
      setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
      markAsRead(notif._id, token).then(() => fetchCount()).catch(() => {
        // Silent fail or revert
        setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: false } : n));
      });
    }

    const route = resolveNotificationRoute(notif);
    
    if (!route) {
      Alert.alert('Thông báo', 'Chưa hỗ trợ mở nội dung này.');
      return;
    }
    
    if (route === 'unsupported_post') {
      Alert.alert('Thông báo', 'Tính năng bài viết đang được hoàn thiện.');
      return;
    }
    if (route === 'unsupported_user') {
      Alert.alert('Thông báo', 'Điều hướng tới trang cá nhân sẽ được cập nhật sau.');
      return;
    }
    if (route === 'unsupported_message') {
      Alert.alert('Thông báo', 'Tính năng tin nhắn đang được hoàn thiện. Trong tương lai, bạn sẽ được chuyển đến cuộc trò chuyện.');
      return;
    }
    
    router.push(route as any);
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'LIKE_RECIPE':
      case 'LIKE_POST':
        return <Heart size={16} color="#EF4444" fill="#EF4444" />;
      case 'COMMENT_RECIPE':
      case 'COMMENT_POST':
      case 'REPLY_COMMENT':
        return <MessageCircle size={16} color="#3B82F6" fill="#3B82F6" />;
      case 'RATING_RECIPE':
      case 'REPLY_RATING':
        return <Star size={16} color="#8670ff" fill="#8670ff" />;
      case 'NEW_MESSAGE':
        return <MessageCircle size={16} color="#10B981" fill="#10B981" />;
      case 'FOLLOW':
      case 'FOLLOW_USER':
        return <UserPlus size={16} color="#10B981" />;
      default:
        return <Info size={16} color="#8B5CF6" />;
    }
  };

  const renderItem = ({ item }: { item: NotificationItem }) => {
    const isUnread = !item.isRead;

    return (
      <TouchableOpacity 
        onPress={() => handlePressNotification(item)}
        className={`flex-row p-4 border-b border-gray-100 dark:border-slate-800 ${
          isUnread ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : 'bg-white dark:bg-slate-900'
        }`}
      >
        <View className="relative mr-4">
          <UserAvatar 
            src={item.sender?.avatarUrl || item.sender?.avatar} 
            name={item.sender?.name || 'Hệ thống'} 
            size={48} 
          />
          <View className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5">
            {getIconForType(item.type)}
          </View>
        </View>

        <View className="flex-1 justify-center">
          <Text className="text-sm text-gray-800 dark:text-slate-200 leading-5">
            {formatNotificationText(item)}
          </Text>
          <Text className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            {formatTimeAgo(item.createdAt)}
          </Text>
        </View>

        {isUnread && (
          <View className="w-2.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-500 mt-2 ml-2" />
        )}
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (loading && notifications.length === 0) return null;
    return (
      <View className="flex-1 justify-center items-center py-20 px-6">
        <View className="w-20 h-20 rounded-full bg-indigo-50 dark:bg-indigo-900/20 items-center justify-center mb-4">
          <BellRing size={32} color="#8B5CF6" />
        </View>
        <Text className="text-lg font-bold text-gray-800 dark:text-slate-200 text-center mb-2">
          Chưa có thông báo nào
        </Text>
        <Text className="text-gray-500 dark:text-slate-400 text-center text-sm">
          Bạn sẽ nhận được thông báo khi có người tương tác với công thức của bạn.
        </Text>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-slate-900">
      <Stack.Screen options={{ headerShown: false }} />
      
      <GradientHeader
        title="Thông báo"
        showBack={true}
        rightElement={
          <TouchableOpacity 
            onPress={handleMarkAllAsRead} 
            disabled={markingAll || notifications.length === 0}
            className="p-2 -mr-2"
          >
            {markingAll ? (
              <ActivityIndicator size="small" color="#8B5CF6" />
            ) : (
              <CheckCircle2 size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
            )}
          </TouchableOpacity>
        }
      />

      <FlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={refresh} 
            tintColor="#8B5CF6" 
            colors={['#8B5CF6']} 
          />
        }
        onEndReached={hasMore ? loadMore : undefined}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loading && notifications.length > 0 ? (
            <View className="py-4">
              <ActivityIndicator size="small" color="#8B5CF6" />
            </View>
          ) : null
        }
      />
    </View>
  );
}
