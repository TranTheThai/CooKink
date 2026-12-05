import React, { useState, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, FlatList, useColorScheme, Modal, TouchableWithoutFeedback } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Star, Send, ThumbsUp, MessageCircle, MoreVertical, X, ChevronDown, Edit3, Trash2, Flag } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import {
  listRecipeRatings,
  submitRecipeRating,
  deleteRecipeRating,
  toggleRecipeRatingLike,
  createRecipeRatingReply,
  updateRecipeRatingReply,
  removeRecipeRatingReply,
  getRecipe,
  type RecipeRatingItem
} from '../../../src/services/recipes';
import { createReport, type ReportReason } from '../../../src/services/reports';
import usePaginatedResource from '../../../src/hooks/usePaginatedResource';
import { PaginatedList } from '../../../src/components/common/PaginatedList';
import UserAvatar from '../../../src/components/ui/UserAvatar';
import { formatTimeAgo } from '../../../src/utils/formatTimeAgo';

const getRatingId = (item: RecipeRatingItem) => {
  return String(item._id || item.id || '');
};

interface RatingItemCardProps {
  item: RecipeRatingItem;
  isReply?: boolean;
  parentId?: string;
  onReply: (parentId: string, replyId: string | null, username: string) => void;
  onEdit: (isRoot: boolean, id: string, content: string, parentId?: string, currentRating?: number) => void;
  onDelete: (isRoot: boolean, id: string, parentId?: string) => void;
  onReport: (id: string) => void;
  currentUserId?: string;
  recipeId: string;
  recipeAuthorId?: string | null;
  token?: string | null;
  onRequireAuth: () => void;
  visibleReplyCount?: number;
  onShowMoreReplies?: () => void;
  onHideReplies?: () => void;
  isHighlighted?: boolean;
  rootOwnerId?: string;
}

const RatingItemCard = ({
  item,
  isReply = false,
  parentId,
  onReply,
  onEdit,
  onDelete,
  onReport,
  currentUserId,
  recipeId,
  recipeAuthorId,
  token,
  onRequireAuth,
  visibleReplyCount = 0,
  onShowMoreReplies,
  onHideReplies,
  isHighlighted = false,
  rootOwnerId
}: RatingItemCardProps) => {
  const [isLiked, setIsLiked] = useState(Boolean(item.liked));
  const [likeCount, setLikeCount] = useState(item.likeCount || 0);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [isMenuVisible, setIsMenuVisible] = useState(false);

  const author = item.userId as any;
  const authorName = author?.name || author?.displayName || author?.username || 'Người dùng';
  const authorAvatar = author?.avatar || author?.avatarUrl || '';
  const isPremium = author?.premium?.isActive;
  
  const isOwner = currentUserId && (
    String(author?._id || author?.uid || author) === String(currentUserId)
  );

  const isRecipeAuthor = recipeAuthorId && (
    String(author?._id || author?.uid || author?.id) === String(recipeAuthorId)
  );

  const isCurrentUserRecipeAuthor = currentUserId && recipeAuthorId && (
    String(currentUserId) === String(recipeAuthorId)
  );

  const effectiveRootOwnerId = rootOwnerId || String(author?._id || author?.uid || author?.id);
  const isCurrentUserRootOwner = currentUserId && effectiveRootOwnerId && (
    String(currentUserId) === String(effectiveRootOwnerId)
  );

  const canReply = isCurrentUserRecipeAuthor || isCurrentUserRootOwner;

  const handleLike = async () => {
    if (!token) return onRequireAuth();
    try {
      setIsLiked(!isLiked);
      setLikeCount(prev => isLiked ? Math.max(0, prev - 1) : prev + 1);
      await toggleRecipeRatingLike(recipeId, item._id || item.id!, token);
    } catch (e) {
      setIsLiked(isLiked);
      setLikeCount(likeCount);
    }
  };

  const handleMore = () => {
    if (!token) return onRequireAuth();
    setIsMenuVisible(true);
  };

  const actualParentId = isReply ? parentId! : (item._id || item.id!);
  const replies = item.replies || [];

  return (
    <View className={`bg-white dark:bg-slate-900 transition-colors duration-300 ${isReply ? 'mt-4' : 'px-4 py-4 border-b'} ${isHighlighted && !isReply ? 'bg-primary/5 dark:bg-primary/10 border-primary/20' : 'border-gray-100 dark:border-slate-800'}`}>
      <View className="flex-row">
        <UserAvatar src={authorAvatar} name={authorName} size={isReply ? 32 : 40} isPremium={isPremium} />
        <View className="flex-1 ml-3">
          <View className="flex-row justify-between items-start">
            <View className="flex-1 mr-2">
              <View className="flex-row items-center">
                <Text className="font-bold text-gray-900 dark:text-gray-100" numberOfLines={1}>{authorName}</Text>
                {isRecipeAuthor && (
                  <View className="bg-primary/10 px-1.5 py-0.5 rounded ml-2">
                    <Text className="text-[10px] font-bold text-primary">Tác giả</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                {formatTimeAgo(item.createdAt || Date.now())}
              </Text>
            </View>
            <View className="flex-row items-center gap-x-2">
              {!isReply && (item.rating || 0) > 0 && (
                <View className="flex-row items-center bg-primary/10 px-2 py-0.5 rounded-full">
                  <Star size={12} color="#8670ff" fill="#8670ff" />
                  <Text className="ml-1 text-xs font-bold text-primary">{item.rating}</Text>
                </View>
              )}
              <TouchableOpacity onPress={handleMore} className="p-1 -mr-2 -mt-1 active:opacity-50">
                <MoreVertical size={16} color={isDark ? '#6B7280' : '#9CA3AF'} />
              </TouchableOpacity>
            </View>
          </View>
          
          {item.content ? (
            <Text className="text-gray-800 dark:text-gray-200 leading-relaxed mt-1.5">{item.content}</Text>
          ) : null}

          <View className="flex-row items-center gap-x-6 mt-2.5">
            <TouchableOpacity onPress={handleLike} className="flex-row items-center gap-x-1.5 active:opacity-50">
              <ThumbsUp size={16} color={isLiked ? "#8670ff" : (isDark ? "#9CA3AF" : "#6B7280")} fill={isLiked ? "#8670ff" : "transparent"} />
              <Text className={`text-sm ${isLiked ? 'text-primary font-medium' : 'text-gray-600 dark:text-gray-400'}`}>
                {likeCount > 0 ? likeCount : 'Thích'}
              </Text>
            </TouchableOpacity>
            {canReply && (
              <TouchableOpacity onPress={() => {
                if (!token) return onRequireAuth();
                onReply(actualParentId, isReply ? (item._id || item.id!) : null, authorName);
              }} className="flex-row items-center gap-x-1.5 active:opacity-50">
                <MessageCircle size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text className="text-sm text-gray-600 dark:text-gray-400">Phản hồi</Text>
              </TouchableOpacity>
            )}
          </View>

          {replies.length > 0 && !isReply && (
            <View className="mt-1">
              {replies.slice(0, visibleReplyCount).map(reply => (
                <RatingItemCard
                  key={reply._id || reply.id}
                  item={reply}
                  isReply={true}
                  parentId={item._id || item.id!}
                  rootOwnerId={effectiveRootOwnerId}
                  onReply={onReply}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onReport={onReport}
                  currentUserId={currentUserId}
                  recipeId={recipeId}
                  recipeAuthorId={recipeAuthorId}
                  token={token}
                  onRequireAuth={onRequireAuth}
                  isHighlighted={isHighlighted}
                />
              ))}

              {visibleReplyCount < replies.length ? (
                <TouchableOpacity 
                  onPress={onShowMoreReplies}
                  className="mt-3 flex-row items-center active:opacity-50"
                >
                  <Text className="text-primary font-medium text-sm">
                    Xem thêm {replies.length - visibleReplyCount} câu trả lời
                  </Text>
                </TouchableOpacity>
              ) : visibleReplyCount > 0 ? (
                <TouchableOpacity 
                  onPress={onHideReplies}
                  className="mt-3 flex-row items-center active:opacity-50"
                >
                  <Text className="text-gray-500 dark:text-gray-400 font-medium text-sm">Ẩn bớt câu trả lời</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      </View>

      <Modal visible={isMenuVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setIsMenuVisible(false)}>
          <View className="flex-1 bg-black/40 justify-end">
            <TouchableWithoutFeedback>
              <View className="bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-8 shadow-lg">
                <Text className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4 text-center">Tùy chọn</Text>
                
                {isOwner ? (
                  <>
                    <TouchableOpacity 
                      onPress={() => {
                        setIsMenuVisible(false);
                        onEdit(!isReply, item._id || item.id!, item.content || '', parentId, item.rating);
                      }}
                      className="flex-row items-center py-4 border-b border-gray-100 dark:border-slate-800"
                    >
                      <Edit3 size={20} color={isDark ? "#cbd5e1" : "#4B5563"} />
                      <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium">Chỉnh sửa</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      onPress={() => {
                        setIsMenuVisible(false);
                        onDelete(!isReply, item._id || item.id!, parentId);
                      }}
                      className="flex-row items-center py-4"
                    >
                      <Trash2 size={20} color="#EF4444" />
                      <Text className="text-base text-red-500 dark:text-red-400 ml-3 font-medium">Xoá</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity 
                    onPress={() => {
                      setIsMenuVisible(false);
                      onReport(item._id || item.id!);
                    }}
                    className="flex-row items-center py-4"
                  >
                    <Flag size={20} color="#EF4444" />
                    <Text className="text-base text-red-500 dark:text-red-400 ml-3 font-medium">Báo cáo vi phạm</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

export default function RecipeRatingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();
  const listRef = useRef<FlatList>(null);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [recipeAuthorId, setRecipeAuthorId] = useState<string | null>(null);

  React.useEffect(() => {
    if (id) {
      getRecipe(id as string, token)
        .then((res: any) => {
          const authorId = res?.authorId?._id || res?.authorId?.id || res?.authorId || res?.author?._id;
          if (authorId) setRecipeAuthorId(String(authorId));
        })
        .catch(() => {});
    }
  }, [id, token]);

  const [rating, setRating] = useState<number>(0);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sortOption, setSortOption] = useState<'relevant' | 'newest' | 'highest'>('relevant');
  
  const [replyingTo, setReplyingTo] = useState<{ parentId: string; replyId?: string; username: string } | null>(null);
  const [editingItem, setEditingItem] = useState<{ isRoot: boolean; id: string; content: string; parentId?: string } | null>(null);
  const [visibleReplyCountByRatingId, setVisibleReplyCountByRatingId] = useState<Record<string, number>>({});
  
  const [highlightedRatingId, setHighlightedRatingId] = useState<string | null>(null);

  const fetchRatingsPage = useCallback(
    async ({ page, limit }: { page?: number; limit?: number }) => {
      if (!id) throw new Error('Missing recipe ID');
      return listRecipeRatings(id as string, { page, limit, sort: sortOption }, token);
    },
    [id, token, sortOption]
  );

  const {
    items: ratings,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
  } = usePaginatedResource<RecipeRatingItem>({
    fetchPage: fetchRatingsPage,
    resetKeys: [id, token, sortOption],
  });

  const getSortLabel = () => {
    switch(sortOption) {
      case 'newest': return 'Mới nhất';
      case 'highest': return 'Đánh giá cao nhất';
      default: return 'Phù hợp nhất';
    }
  };

  const handleSortPress = () => {
    Alert.alert('Sắp xếp bình luận', 'Chọn tiêu chí sắp xếp:', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Phù hợp nhất', onPress: () => setSortOption('relevant') },
      { text: 'Mới nhất', onPress: () => setSortOption('newest') },
      { text: 'Đánh giá cao nhất', onPress: () => setSortOption('highest') }
    ]);
  };

  const handleAuthWall = () => {
    if (!token) {
      router.push({
        pathname: '/(auth)/login',
        params: { redirectTo: `/recipe/${id}/ratings` }
      });
      return false;
    }
    return true;
  };

  const myExistingRating = React.useMemo(() => {
    if (!token || !user) return null;
    return ratings.find(item => {
      const uId = typeof item.userId === 'object' ? (item.userId._id || item.userId.uid) : item.userId;
      return (String(uId) === String(user.id) || String(uId) === String(user.uid)) && !item.parentRatingId && !item.rootRatingId;
    });
  }, [ratings, user, token]);

  const scrollToMyRating = () => {
    if (!myExistingRating) return;
    
    const targetId = getRatingId(myExistingRating);
    if (targetId) {
      setHighlightedRatingId(targetId);
      setTimeout(() => setHighlightedRatingId(null), 3000);
    }

    const index = ratings.findIndex(r => getRatingId(r) === targetId);
    if (index >= 0 && listRef.current) {
      try {
        listRef.current.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
      } catch {
      }
    }
  };

  const handleScrollToIndexFailed = (info: { index: number; highestMeasuredFrameIndex: number; averageItemLength: number }) => {
    const wait = new Promise(resolve => setTimeout(resolve, 300));
    wait.then(() => {
      if (listRef.current) {
        listRef.current.scrollToIndex({ index: info.index, animated: true, viewPosition: 0.5 });
      }
    });
  };

  const handleEdit = (isRoot: boolean, itemId: string, itemContent: string, parentId?: string, currentRating?: number) => {
    setReplyingTo(null);
    setEditingItem({ isRoot, id: itemId, content: itemContent, parentId });
    setContent(itemContent);
    if (isRoot && currentRating) {
      setRating(currentRating);
    } else {
      setRating(0);
    }
  };

  const handleDelete = (isRoot: boolean, itemId: string, parentId?: string) => {
    Alert.alert(
      'Xoá bình luận',
      'Bạn có chắc chắn muốn xoá nội dung này không?',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSubmitting(true);
              if (isRoot) {
                await deleteRecipeRating(id as string, token!);
              } else if (parentId) {
                await removeRecipeRatingReply(id as string, parentId, itemId, token!);
              }
              refresh();
            } catch (err: any) {
              Alert.alert('Lỗi', err?.message || 'Không thể xoá');
            } finally {
              setIsSubmitting(false);
            }
          }
        }
      ]
    );
  };

  const handleReport = async (ratingId: string) => {
    if (!token) return handleAuthWall();
    Alert.alert('Báo cáo', 'Vui lòng chọn lý do báo cáo:', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Spam', onPress: () => submitReport(ratingId, 'spam') },
      { text: 'Quấy rối', onPress: () => submitReport(ratingId, 'harassment') },
      { text: 'Khác', onPress: () => submitReport(ratingId, 'other') }
    ]);
  };

  const submitReport = async (ratingId: string, reason: ReportReason) => {
    try {
      await createReport(token!, {
        reportTargetType: 'rating',
        reportTargetId: ratingId,
        reportReason: reason
      });
      Alert.alert('Thành công', 'Cảm ơn bạn đã báo cáo. Chúng tôi sẽ xem xét nội dung này.');
    } catch (err: any) {
      Alert.alert('Lỗi', err?.message || 'Không thể gửi báo cáo');
    }
  };

  const handleReply = (parentId: string, replyId: string | null, username: string) => {
    setEditingItem(null);
    setReplyingTo({ parentId, replyId: replyId || undefined, username });
    setContent('');
  };

  const handleCancelInput = () => {
    setReplyingTo(null);
    setEditingItem(null);
    setContent('');
    setRating(0);
  };

  const handleShowMoreReplies = (ratingId: string) => {
    setVisibleReplyCountByRatingId(prev => ({
      ...prev,
      [ratingId]: (prev[ratingId] ?? 0) + 10,
    }));
  };

  const handleHideReplies = (ratingId: string) => {
    setVisibleReplyCountByRatingId(prev => ({
      ...prev,
      [ratingId]: 0,
    }));
  };

  const handleSubmit = async () => {
    if (!handleAuthWall()) return;
    
    setIsSubmitting(true);
    try {
      if (editingItem) {
        if (editingItem.isRoot) {
          if (rating === 0) {
            Alert.alert('Lỗi', 'Vui lòng chọn số sao để đánh giá');
            setIsSubmitting(false);
            return;
          }
          await submitRecipeRating(id as string, { rating, content }, token!);
        } else if (editingItem.parentId) {
          await updateRecipeRatingReply(id as string, editingItem.parentId, editingItem.id, content, token!);
        }
      } else if (replyingTo) {
        if (!content.trim()) {
          Alert.alert('Lỗi', 'Vui lòng nhập nội dung');
          setIsSubmitting(false);
          return;
        }
        await createRecipeRatingReply(id as string, replyingTo.parentId, content, token!);
      } else {
        if (rating === 0) {
          Alert.alert('Lỗi', 'Vui lòng chọn số sao để đánh giá');
          setIsSubmitting(false);
          return;
        }
        await submitRecipeRating(id as string, { rating, content }, token!);
      }
      
      handleCancelInput();
      refresh();
    } catch (err: any) {
      Alert.alert('Lỗi', err?.message || 'Không thể gửi');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderRatingItem = ({ item }: { item: RecipeRatingItem }) => {
    const rId = getRatingId(item);
    const rootUserId = typeof item.userId === 'object' ? (item.userId._id || item.userId.uid) : item.userId;
    
    return (
      <RatingItemCard
        item={item}
        recipeId={id as string}
        recipeAuthorId={recipeAuthorId}
        currentUserId={user?.id || user?.uid}
        rootOwnerId={String(rootUserId)}
        token={token}
        onRequireAuth={() => handleAuthWall()}
        onReply={handleReply}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onReport={handleReport}
        visibleReplyCount={visibleReplyCountByRatingId[rId] || 0}
        onShowMoreReplies={() => handleShowMoreReplies(rId)}
        onHideReplies={() => handleHideReplies(rId)}
        isHighlighted={highlightedRatingId === rId}
      />
    );
  };

  const isCreatingReply = !!replyingTo;
  const isEditingReply = editingItem && !editingItem.isRoot;
  const isEditingRoot = editingItem && editingItem.isRoot;
  const hasRootRating = !!myExistingRating;

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-white dark:bg-slate-900"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View 
        className="bg-white dark:bg-slate-900 px-4 pb-3 pt-4 flex-row items-center justify-between z-10"
        style={{ paddingTop: Math.max(insets.top, 16) }}
      >
        <TouchableOpacity 
          className="w-10 h-10 items-center justify-center -ml-2 rounded-full active:bg-gray-100 dark:active:bg-slate-800"
          onPress={() => router.back()}
        >
          <ChevronLeft color={isDark ? '#F3F4F6' : '#1F2937'} size={28} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-gray-900 dark:text-gray-100">Đánh giá và bình luận</Text>
        <View className="w-10" />
      </View>

      {/* Sort Header */}
      <View className="bg-white dark:bg-slate-900 px-4 py-2.5 flex-row items-center justify-between border-b border-gray-100 dark:border-slate-800 z-10">
        <Text className="font-bold text-gray-900 dark:text-gray-100">Tất cả bình luận</Text>
        <TouchableOpacity 
          onPress={handleSortPress}
          className="flex-row items-center gap-x-1 bg-gray-100/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-full active:opacity-70"
        >
          <Text className="text-gray-700 dark:text-gray-300 font-medium text-sm">{getSortLabel()}</Text>
          <ChevronDown size={14} color={isDark ? '#9CA3AF' : '#4B5563'} />
        </TouchableOpacity>
      </View>

      <PaginatedList
        innerRef={listRef}
        data={ratings}
        renderItem={renderRatingItem}
        loading={loading}
        refreshing={refreshing}
        loadingMore={loadingMore}
        hasMore={hasMore}
        error={error}
        onRefresh={refresh}
        onLoadMore={loadMore}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        emptyMessage="Chưa có đánh giá nào. Hãy là người đầu tiên đánh giá công thức này!"
        contentContainerStyle={{ paddingBottom: 20, backgroundColor: isDark ? '#0f172a' : '#ffffff' }}
      />

      {/* Input Area */}
      <View 
        className="bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 px-4 py-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        {isCreatingReply || isEditingReply ? (
          <View>
            <View className="flex-row justify-between items-center mb-2 px-1">
              <Text className="text-primary font-medium text-sm">
                {isEditingReply ? 'Đang chỉnh sửa bình luận...' : `Đang trả lời @${replyingTo?.username}`}
              </Text>
              <TouchableOpacity onPress={handleCancelInput} className="p-1 active:opacity-50">
                <X size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            <View className="flex-row items-end gap-x-2">
              <TextInput
                className="flex-1 bg-gray-50 dark:bg-slate-800 rounded-2xl px-4 py-3 text-base text-gray-800 dark:text-gray-200 max-h-32 min-h-[48px] border border-gray-100 dark:border-slate-700"
                placeholder="Nhập nội dung..."
                placeholderTextColor={isDark ? "#6B7280" : "#9CA3AF"}
                multiline
                value={content}
                onChangeText={setContent}
                editable={!isSubmitting}
                autoFocus={true}
              />
              <TouchableOpacity 
                className={`w-12 h-12 rounded-full items-center justify-center ${(isSubmitting || !content.trim()) ? 'bg-primary/50' : 'bg-primary'}`}
                onPress={handleSubmit}
                disabled={isSubmitting || !content.trim()}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Send color="white" size={20} className="ml-1" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : hasRootRating && !isEditingRoot ? (
          <View className="bg-primary/5 dark:bg-primary/10 p-4 rounded-2xl border border-primary/10">
            <Text className="text-sm font-bold text-primary text-center mb-1">
              Cảm ơn bạn đã đánh giá món ăn này!
            </Text>
            <Text className="text-gray-600 dark:text-gray-400 text-center text-xs leading-relaxed mb-3">
              Bạn có thể nhấn vào biểu tượng ba chấm trên đánh giá của mình để chỉnh sửa hoặc xoá.
            </Text>
            <TouchableOpacity 
              onPress={scrollToMyRating}
              className="bg-primary py-2.5 rounded-full items-center justify-center active:opacity-80"
            >
              <Text className="text-white font-medium text-sm">Xem đánh giá của tôi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            {isEditingRoot && (
              <View className="flex-row justify-between items-center mb-2 px-1">
                <Text className="text-primary font-medium text-sm">Đang chỉnh sửa đánh giá...</Text>
                <TouchableOpacity onPress={handleCancelInput} className="p-1 active:opacity-50">
                  <X size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
                </TouchableOpacity>
              </View>
            )}
            <View className="flex-row justify-center mb-2.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity 
                  key={star} 
                  onPress={() => {
                    if (handleAuthWall()) setRating(star);
                  }}
                  className="px-2 active:opacity-70"
                >
                  <Star 
                    size={28} 
                    color={star <= rating ? "#8670ff" : (isDark ? "#4B5563" : "#D1D5DB")} 
                    fill={star <= rating ? "#8670ff" : "transparent"} 
                  />
                </TouchableOpacity>
              ))}
            </View>
            <View className="flex-row items-end gap-x-2">
              {token ? (
                <TextInput
                  className="flex-1 bg-gray-50 dark:bg-slate-800 rounded-2xl px-4 py-3 text-base text-gray-800 dark:text-gray-200 max-h-32 min-h-[48px] border border-gray-100 dark:border-slate-700"
                  placeholder="Chia sẻ trải nghiệm của bạn..."
                  placeholderTextColor={isDark ? "#6B7280" : "#9CA3AF"}
                  multiline
                  value={content}
                  onChangeText={setContent}
                  editable={!isSubmitting}
                  autoFocus={!!isEditingRoot}
                />
              ) : (
                <TouchableOpacity 
                  className="flex-1 bg-gray-50 dark:bg-slate-800 rounded-2xl px-4 py-3 h-[48px] justify-center border border-gray-100 dark:border-slate-700"
                  onPress={handleAuthWall}
                >
                  <Text className="text-gray-400 dark:text-gray-500 text-base">Đăng nhập để đánh giá...</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity 
                className={`w-12 h-12 rounded-full items-center justify-center ${isSubmitting || rating === 0 ? 'bg-primary/50' : 'bg-primary'}`}
                onPress={handleSubmit}
                disabled={isSubmitting || rating === 0}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Send color="white" size={20} className="ml-1" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
