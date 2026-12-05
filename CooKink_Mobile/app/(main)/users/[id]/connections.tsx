import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Image, RefreshControl, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { ChevronLeft, MessageCircle } from 'lucide-react-native';
import { useAuth } from '../../../../src/context/AuthContext';
import { useTheme } from '../../../../src/context/ThemeContext';
import { getUserFollowers, getUserFollowing, ConnectionUser } from '../../../../src/services/users';
import { createOrGetDirectConversation } from '../../../../src/services/messages';

export default function ConnectionsScreen() {
  const { id, type } = useLocalSearchParams<{ id: string; type: 'followers' | 'following' }>();
  const router = useRouter();
  const { token, user } = useAuth();
  const { isDark } = useTheme();

  const [users, setUsers] = useState<ConnectionUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const isFollowers = type === 'followers';
  const title = isFollowers ? 'Người theo dõi' : 'Đang theo dõi';
  const emptyText = isFollowers ? 'Chưa có người theo dõi' : 'Chưa theo dõi ai';

  const fetchUsers = useCallback(async (pageNum: number, isRefresh = false) => {
    if (!id) return;
    
    try {
      const fetchFn = isFollowers ? getUserFollowers : getUserFollowing;
      const res = await fetchFn(id, token, pageNum, 20);
      
      const newUsers = res?.data || [];
      const totalPages = res?.pagination?.totalPages || 1;
      
      if (isRefresh) {
        setUsers(newUsers);
      } else {
        setUsers(prev => [...prev, ...newUsers]);
      }
      
      setHasMore(pageNum < totalPages && newUsers.length > 0);
    } catch (error) {
      console.error('Error fetching connections:', error);
    }
  }, [id, type, token, isFollowers]);

  useEffect(() => {
    let isMounted = true;
    
    const initialLoad = async () => {
      setLoading(true);
      await fetchUsers(1, true);
      if (isMounted) setLoading(false);
    };
    
    initialLoad();
    
    return () => {
      isMounted = false;
    };
  }, [fetchUsers]);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await fetchUsers(1, true);
    setRefreshing(false);
  };

  const onLoadMore = async () => {
    if (loadingMore || !hasMore || loading) return;
    
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchUsers(nextPage, false);
    setLoadingMore(false);
  };

  const handleMessage = async (targetUser: ConnectionUser) => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    
    const targetId = targetUser._id || (targetUser as any).id;
    const isSelf = user?.id === targetId || user?._id === targetId || (user as any)?.uid === targetId;
    if (isSelf) return;

    if (actionLoadingId) return;
    setActionLoadingId(targetId);

    try {
      const conv = await createOrGetDirectConversation(token, targetId);
      if (conv) {
        router.push({
          pathname: '/(main)/messages/[id]',
          params: { 
            id: conv._id, 
            name: targetUser.displayName || targetUser.name || targetUser.username || 'Người dùng', 
            avatarUrl: targetUser.avatarUrl || targetUser.avatar || '' 
          }
        });
      } else {
        Alert.alert("Lỗi", "Không thể mở cuộc trò chuyện. Vui lòng thử lại.");
      }
    } catch (e: any) {
      if (e.data?.code === 'MESSAGE_PRIVACY_BLOCKED' || e.status === 403) {
        Alert.alert("Không thể nhắn tin", "Người dùng này hiện không nhận tin nhắn.");
      } else {
        Alert.alert("Lỗi", "Không thể mở cuộc trò chuyện. Vui lòng thử lại.");
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderItem = ({ item }: { item: ConnectionUser }) => {
    const targetId = item._id || (item as any).id;
    const avatar = item.avatarUrl || item.avatar;
    const displayName = item.displayName || item.name || item.username || 'Người dùng';
    const isSelf = user?.id === targetId || user?._id === targetId || (user as any)?.uid === targetId;

    return (
      <TouchableOpacity 
        className="flex-row items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-950"
        onPress={() => router.push(`/(main)/users/${targetId}`)}
      >
        {avatar ? (
          <Image source={{ uri: avatar }} className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800" />
        ) : (
          <View className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center">
            <Text className="text-lg font-bold text-slate-500 dark:text-slate-300">
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        
        <View className="flex-1 ml-3 mr-2">
          <View className="flex-row items-center">
            <Text className="text-[15px] font-bold text-slate-900 dark:text-slate-100" numberOfLines={1}>
              {displayName}
            </Text>
            {item.premium?.isActive && (
              <View className="ml-1 bg-yellow-400 rounded-full w-4 h-4 items-center justify-center">
                <Text className="text-[7px]">👑</Text>
              </View>
            )}
          </View>
          {item.username && (
            <Text className="text-[13px] text-slate-500 dark:text-slate-400" numberOfLines={1}>
              @{item.username}
            </Text>
          )}
          {item.bio ? (
            <Text className="text-[13px] text-slate-600 dark:text-slate-300 mt-0.5" numberOfLines={1}>
              {item.bio}
            </Text>
          ) : null}
        </View>

        {!isSelf && (
          <TouchableOpacity 
            onPress={() => handleMessage(item)}
            disabled={actionLoadingId === targetId}
            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center ml-2"
          >
            {actionLoadingId === targetId ? (
              <ActivityIndicator size="small" color="#8670ff" />
            ) : (
              <MessageCircle size={18} color="#8670ff" />
            )}
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      <Stack.Screen 
        options={{
          title: title,
          headerShown: true,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: isDark ? '#020617' : '#ffffff' },
          headerTintColor: isDark ? '#ffffff' : '#0f172a',
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <ChevronLeft size={24} color={isDark ? '#ffffff' : '#0f172a'} />
            </TouchableOpacity>
          ),
        }} 
      />

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#8670ff" />
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item._id || (item as any).id}
          renderItem={renderItem}
          contentContainerStyle={users.length === 0 ? { flex: 1 } : { paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#8670ff"
              colors={['#8670ff']}
            />
          }
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <View className="py-4">
                <ActivityIndicator size="small" color="#8670ff" />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center px-6">
              <View className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mb-4">
                <Text className="text-2xl">👥</Text>
              </View>
              <Text className="text-slate-500 dark:text-slate-400 text-center">{emptyText}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}
