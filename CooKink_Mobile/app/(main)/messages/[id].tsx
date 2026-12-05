import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, Pressable, Image, ActivityIndicator, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Info, Send } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/context/AuthContext';
import { getConversationMessages, markConversationRead, Message } from '../../../src/services/messages';
import { joinConversation, leaveConversation, sendMessage, onMessageNew, offMessageNew, emitTypingStart, emitTypingStop, onTypingUpdate, offTypingUpdate, onConversationRead, offConversationRead, emitMessageRead } from '../../../src/services/socket';
import { useMessageUnreadCount } from '../../../src/hooks/useMessageUnreadCount';

const generateTempId = () => `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export default function ChatDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const { clearConversationUnread } = useMessageUnreadCount();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [beforeCursor, setBeforeCursor] = useState<string | null>(null);
  
  // Composer state
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  
  // Realtime features
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const otherReadAtRef = useRef<string | null>(null);

  const currentUserId = (user as any)?._id || (user as any)?.id;
  const flatListRef = useRef<FlatList>(null);

  // Derive other user info from the first message if possible
  const otherUserMessage = messages.find(m => m.senderId !== currentUserId);
  const otherUser = otherUserMessage?.sender;
  const avatar = otherUser?.avatarUrl || otherUser?.avatar;
  const displayName = otherUser?.displayName || otherUser?.name || 'Tin nhắn';

  const fetchMessages = useCallback(async (isLoadMore = false) => {
    if (!token || !id) return;
    
    try {
      if (isLoadMore) setLoadingOlder(true);
      else setLoading(true);

      const res = await getConversationMessages(token, id, 30, isLoadMore ? beforeCursor : undefined);
      
      if (res) {
        const newMessages = res.messages || [];
        
        if (isLoadMore) {
          setMessages(prev => {
            const existingIds = new Set(prev.map(m => m._id));
            const uniqueNew = newMessages.filter(m => !existingIds.has(m._id));
            return [...prev, ...uniqueNew]; // Appended to the end for older messages (inverted list)
          });
        } else {
          setMessages(newMessages);
        }

        setHasMore(res.pagination?.hasMore || false);
        setBeforeCursor(res.pagination?.before || null);
      } else if (!isLoadMore) {
        setError('Không thể tải tin nhắn.');
      }
    } catch (err) {
      if (!isLoadMore) setError('Lỗi kết nối khi tải tin nhắn.');
    } finally {
      setLoading(false);
      setLoadingOlder(false);
    }
  }, [token, id, beforeCursor]);

  // Initial Fetch & Room Join
  useEffect(() => {
    fetchMessages();
    if (id) joinConversation(id);

    return () => {
      if (id) leaveConversation(id);
    };
  }, [id, fetchMessages]);

  // Mark Read
  useEffect(() => {
    if (token && id) {
      markConversationRead(token, id).then(() => {
        clearConversationUnread(id);
        emitMessageRead(id);
      }).catch(() => {});
    }
  }, [token, id, messages.length, clearConversationUnread]); // Re-mark when new messages arrive

  // Listen for incoming messages
  useEffect(() => {
    const handleNewMessage = (payload: any) => {
      if (payload?.message && payload.message.conversationId === id) {
        const newMsg = payload.message as Message;
        const clientMsgId = payload.clientMessageId;

        setMessages(prev => {
          // Check if it's our own optimistic message coming back
          if (clientMsgId) {
            const tempIndex = prev.findIndex(m => (m as any).clientMessageId === clientMsgId || m._id === clientMsgId);
            if (tempIndex >= 0) {
              const updated = [...prev];
              updated[tempIndex] = { ...newMsg };
              return updated;
            }
          }
          // Prevent duplicates by server _id
          if (prev.some(m => m._id === newMsg._id)) return prev;
          
          return [newMsg, ...prev]; // Insert at top (which is visual bottom)
        });
      }
    };

    const handleTyping = (payload: any) => {
      if (payload.conversationId === id && payload.userId !== currentUserId) {
        setIsOtherTyping(payload.isTyping);
        if (payload.isTyping) {
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => setIsOtherTyping(false), 5000);
        }
      }
    };

    const handleRead = (payload: any) => {
      if (payload.conversationId === id && payload.userId !== currentUserId) {
        otherReadAtRef.current = payload.readAt;
        // Trigger re-render to update UI
        setMessages(prev => [...prev]);
      }
    };

    onMessageNew(handleNewMessage);
    onTypingUpdate(handleTyping);
    onConversationRead(handleRead);
    
    return () => {
      offMessageNew(handleNewMessage);
      offTypingUpdate(handleTyping);
      offConversationRead(handleRead);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
    };
  }, [id, currentUserId]);

  const loadMore = () => {
    if (hasMore && !loadingOlder && !loading) {
      fetchMessages(true);
    }
  };

  const handleSend = async () => {
    const trimmedText = text.trim();
    if (!trimmedText || !id) return;

    const clientMsgId = generateTempId();
    
    // Create optimistic message
    const optimisticMessage: Message & { pending?: boolean; failed?: boolean; clientMessageId?: string } = {
      _id: clientMsgId,
      clientMessageId: clientMsgId,
      conversationId: id,
      senderId: currentUserId,
      text: trimmedText,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      pending: true,
    };

    // Optimistic insert
    setMessages(prev => [optimisticMessage, ...prev]);
    setText('');
    setSending(true);
    
    if (id) emitTypingStop(id);

    // Send via socket
    const response = await sendMessage(id, trimmedText, clientMsgId);
    setSending(false);

    if (response.success && response.message) {
      // It might have already been handled by `message:new` listener, but let's ensure it's updated
      setMessages(prev => {
        const idx = prev.findIndex(m => m._id === clientMsgId || (m as any).clientMessageId === clientMsgId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = response.message;
          return updated;
        }
        // Dedupe
        if (!prev.some(m => m._id === response.message._id)) {
           return [response.message, ...prev];
        }
        return prev;
      });
    } else {
      // Mark as failed
      setMessages(prev => {
        const idx = prev.findIndex(m => m._id === clientMsgId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], failed: true, pending: false } as any;
          return updated;
        }
        return prev;
      });
      // Optionally restore text if user wants to retry?
      // For now, keep it in the list as failed
    }
  };

  const renderMessage = ({ item, index }: { item: Message & { pending?: boolean; failed?: boolean }, index: number }) => {
    const isOwn = item.senderId === currentUserId;
    const timeString = new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    // Show read receipt for the latest message of the current user
    const isLatestOwn = isOwn && messages.findIndex(m => m.senderId === currentUserId) === index;
    const isRead = isLatestOwn && otherReadAtRef.current && item.createdAt <= otherReadAtRef.current;
    
    return (
      <>
        <View className={`flex-row mb-4 ${isOwn ? 'justify-end' : 'justify-start'} ${item.pending ? 'opacity-60' : ''}`}>
          {!isOwn && (
          <View className="mr-2 justify-end pb-1">
            {avatar ? (
              <Image source={{ uri: avatar }} className="w-6 h-6 rounded-full" />
            ) : (
              <View className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 items-center justify-center">
                <Text className="text-[10px] font-bold text-slate-500 dark:text-slate-300">
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        )}
        
        <View className={`max-w-[75%] rounded-2xl px-4 py-2 ${isOwn ? 'bg-[#8670ff] rounded-tr-sm' : 'bg-slate-100 dark:bg-slate-800 rounded-tl-sm'}`}>
          <Text className={`text-[15px] ${isOwn ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            {item.text}
          </Text>
          <View className="flex-row justify-end items-center mt-1">
            <Text className={`text-[10px] ${isOwn ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500'}`}>
              {timeString}
            </Text>
            {item.failed && <Text className="text-red-300 text-[10px] ml-1 font-bold">Lỗi gửi</Text>}
          </View>
        </View>
      </View>
      {isRead && (
        <View className="flex-row justify-end mr-4 mb-2 -mt-3">
          <Text className="text-[11px] text-slate-400 dark:text-slate-500">Đã xem</Text>
        </View>
      )}
    </>
  );
};

  const handleTextChange = (newText: string) => {
    setText(newText);
    
    if (id) {
      if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
      
      if (newText.trim().length > 0) {
        emitTypingStart(id);
        typingDebounceRef.current = setTimeout(() => {
          emitTypingStop(id);
        }, 3000);
      } else {
        emitTypingStop(id);
      }
    }
  };

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-white dark:bg-slate-900" 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ paddingTop: insets.top }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      {/* Header */}
      <View className="flex-row items-center px-2 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-10">
        <Pressable 
          onPress={() => router.back()} 
          className="p-2 mr-1 active:bg-slate-100 dark:active:bg-slate-800 rounded-full"
        >
          <ChevronLeft size={24} className="text-slate-900 dark:text-white" />
        </Pressable>
        
        <View className="flex-row items-center flex-1">
          {avatar ? (
            <Image source={{ uri: avatar }} className="w-8 h-8 rounded-full mr-3" />
          ) : (
            <View className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 items-center justify-center mr-3">
              <Text className="text-[14px] font-bold text-slate-500 dark:text-slate-300">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View className="flex-col">
            <Text className="text-[17px] font-bold text-slate-900 dark:text-white" numberOfLines={1}>
              {displayName}
            </Text>
            {isOtherTyping && (
              <Text className="text-xs text-[#8670ff]">Đang nhập...</Text>
            )}
          </View>
        </View>
      </View>

      {/* Messages */}
      {loading && !loadingOlder ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#8670ff" />
        </View>
      ) : error ? (
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-slate-500 dark:text-slate-400 text-center mb-4">{error}</Text>
          <Pressable 
            className="bg-slate-100 dark:bg-slate-800 px-6 py-2 rounded-full"
            onPress={() => fetchMessages()}
          >
            <Text className="text-slate-900 dark:text-white font-medium">Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={renderMessage}
          inverted={true}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          keyboardDismissMode="interactive"
          ListFooterComponent={
            loadingOlder ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#8670ff" />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center pt-20" style={{ transform: [{ scaleY: -1 }] }}>
              <Info size={40} className="text-slate-300 dark:text-slate-700 mb-4" />
              <Text className="text-slate-500 dark:text-slate-400 text-center">
                Chưa có tin nhắn nào. Bắt đầu trò chuyện!
              </Text>
            </View>
          }
        />
      )}

      {/* Composer */}
      <View className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className="flex-row items-end bg-slate-100 dark:bg-slate-800 rounded-3xl px-4 py-2 min-h-[44px] max-h-[120px]">
          <TextInput
            className="flex-1 text-[15px] text-slate-900 dark:text-white pt-2 pb-2"
            placeholder="Nhắn tin..."
            placeholderTextColor="#94A3B8"
            multiline
            value={text}
            onChangeText={handleTextChange}
            style={{ textAlignVertical: 'center' }}
          />
          <Pressable 
            onPress={handleSend}
            disabled={!text.trim() || sending}
            className={`ml-2 mb-1 w-8 h-8 rounded-full items-center justify-center ${text.trim() ? 'bg-[#8670ff]' : 'bg-slate-300 dark:bg-slate-700'}`}
          >
            <Send size={16} color="white" style={{ marginLeft: 2 }} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
