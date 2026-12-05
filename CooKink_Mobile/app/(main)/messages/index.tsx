import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, Pressable, Image, ActivityIndicator, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, MessageCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/context/AuthContext';
import { listConversations, Conversation, UserPreview } from '../../../src/services/messages';
import { onConversationUpdated, offConversationUpdated } from '../../../src/services/socket';

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const { token, isAuthenticated, user, isLoading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    if (!token) return;
    try {
      const list = await listConversations(token);
      setConversations(list);
      setError(null);
    } catch (err) {
      setError('Không thể tải danh sách tin nhắn.');
    }
  }, [token]);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        setLoading(false);
      } else {
        fetchList().finally(() => setLoading(false));
      }
    }
  }, [authLoading, isAuthenticated, fetchList]);

  // Real-time conversation updates
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleConversationUpdated = (payload: any) => {
      if (payload?.conversation) {
        const updatedConv = payload.conversation as Conversation;
        setConversations(prev => {
          const index = prev.findIndex(c => c._id === updatedConv._id);
          let newList = [...prev];
          
          if (index >= 0) {
            newList[index] = { ...newList[index], ...updatedConv };
          } else {
            newList.push(updatedConv);
          }
          
          // Sort by latest message/updatedAt
          newList.sort((a, b) => {
            const timeA = new Date(a.lastMessage?.createdAt || a.updatedAt || 0).getTime();
            const timeB = new Date(b.lastMessage?.createdAt || b.updatedAt || 0).getTime();
            return timeB - timeA;
          });
          
          return newList;
        });
      }
    };

    onConversationUpdated(handleConversationUpdated);
    return () => offConversationUpdated(handleConversationUpdated);
  }, [isAuthenticated]);

  const onRefresh = useCallback(async () => {
    if (!token) return;
    setRefreshing(true);
    await fetchList();
    setRefreshing(false);
  }, [fetchList, token]);

  const currentUserId = (user as any)?._id || (user as any)?.id;

  const getOtherUser = (participants: UserPreview[]) => {
    if (!participants || participants.length === 0) return null;
    if (participants.length === 1) return participants[0]; // fallback
    return participants.find(p => p._id !== currentUserId) || participants[0];
  };

  const renderItem = ({ item }: { item: Conversation }) => {
    const otherUser = getOtherUser(item.participants);
    if (!otherUser) return null;

    const avatar = otherUser.avatarUrl || otherUser.avatar;
    const displayName = otherUser.displayName || otherUser.name || 'Người dùng';
    
    // Parse last message
    let lastMsgText = '';
    if (item.lastMessage) {
      lastMsgText = item.lastMessage.text;
      const senderId = typeof item.lastMessage.senderId === 'string' 
        ? item.lastMessage.senderId 
        : (item.lastMessage.senderId as UserPreview)?._id;
      
      if (senderId === currentUserId) {
        lastMsgText = `Bạn: ${lastMsgText}`;
      }
    } else {
      lastMsgText = 'Chưa có tin nhắn';
    }

    const unreadCount = item.unreadCount || 0;
    const timeString = item.lastMessage?.createdAt 
      ? new Date(item.lastMessage.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      : '';

    return (
      <Pressable 
        onPress={() => router.push(`/(main)/messages/${item._id}`)}
        className="flex-row items-center px-4 py-3 border-b border-slate-100 dark:border-slate-800 active:bg-slate-50 dark:active:bg-slate-800"
      >
        <View className="relative">
          {avatar ? (
            <Image source={{ uri: avatar }} className="w-12 h-12 rounded-full" />
          ) : (
            <View className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 items-center justify-center">
              <Text className="text-lg font-bold text-slate-500 dark:text-slate-300">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-1 ml-3">
          <View className="flex-row justify-between items-center mb-1">
            <Text className="text-[15px] font-bold text-slate-900 dark:text-white" numberOfLines={1}>
              {displayName}
            </Text>
            {timeString ? (
              <Text className={`text-xs ${unreadCount > 0 ? 'text-[#8670ff] font-bold' : 'text-slate-400 dark:text-slate-500'}`}>
                {timeString}
              </Text>
            ) : null}
          </View>
          <View className="flex-row justify-between items-center pr-2">
            <Text 
              className={`flex-1 text-[13px] ${unreadCount > 0 ? 'text-slate-900 dark:text-white font-semibold' : 'text-slate-500 dark:text-slate-400'}`} 
              numberOfLines={1}
            >
              {lastMsgText}
            </Text>
            {unreadCount > 0 && (
              <View className="bg-[#8670ff] rounded-full min-w-[20px] h-[20px] items-center justify-center px-1.5 ml-2">
                <Text className="text-white text-[10px] font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-slate-900" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center px-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <Pressable 
          onPress={() => router.back()} 
          className="p-2 mr-2 active:bg-slate-100 dark:active:bg-slate-800 rounded-full"
        >
          <ChevronLeft size={24} className="text-slate-900 dark:text-white" />
        </Pressable>
        <Text className="text-xl font-bold text-slate-900 dark:text-white">Tin nhắn</Text>
      </View>

      {/* Content */}
      {authLoading || loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#8670ff" />
        </View>
      ) : !isAuthenticated ? (
        <View className="flex-1 justify-center items-center px-6">
          <MessageCircle size={64} className="text-slate-300 dark:text-slate-700 mb-4" />
          <Text className="text-lg font-bold text-slate-900 dark:text-white mb-2 text-center">
            Đăng nhập để xem tin nhắn
          </Text>
          <Text className="text-slate-500 dark:text-slate-400 text-center mb-6">
            Bạn cần đăng nhập để xem và gửi tin nhắn cho những người dùng khác.
          </Text>
          <Pressable 
            className="bg-[#8670ff] px-8 py-3 rounded-full active:opacity-80"
            onPress={() => router.push('/(auth)/login')}
          >
            <Text className="text-white font-bold text-[15px]">Đăng nhập ngay</Text>
          </Pressable>
        </View>
      ) : error ? (
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-slate-500 dark:text-slate-400 text-center mb-4">{error}</Text>
          <Pressable 
            className="bg-slate-100 dark:bg-slate-800 px-6 py-2 rounded-full"
            onPress={fetchList}
          >
            <Text className="text-slate-900 dark:text-white font-medium">Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 80 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#8670ff']} tintColor="#8670ff" />
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center px-6 mt-20">
              <MessageCircle size={48} className="text-slate-300 dark:text-slate-700 mb-4" />
              <Text className="text-slate-500 dark:text-slate-400 text-center text-[15px]">
                Bạn chưa có cuộc trò chuyện nào.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
