import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, Text, TouchableOpacity, ActivityIndicator, Image, Alert, Modal, 
  TouchableWithoutFeedback, KeyboardAvoidingView, Platform, 
  FlatList, TextInput, Keyboard 
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { ChevronLeft, MoreVertical, ThumbsUp, MessageCircle, Share as ShareIcon, Flag, Send } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { getPostById, togglePostLike, PostItem, deletePost, getPostComments, createPostComment, updatePostComment, deletePostComment as deleteCommentApi, PostCommentItem } from '../../../src/services/posts';
import { sharePost } from '../../../src/utils/share';
import ReportModal from '../../../src/components/report/ReportModal';
import PostRecipeCarousel from '../../../src/components/post/PostRecipeCarousel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PostCommentCard from '../../../src/components/post/PostCommentCard';
import { X } from 'lucide-react-native';

export default function PostDetailScreen() {
  const { id, focusRecipeId } = useLocalSearchParams<{ id: string; focusRecipeId?: string }>();
  const router = useRouter();
  const { token, user } = useAuth();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState<PostItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isLiking, setIsLiking] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [isReportModalVisible, setIsReportModalVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Comments state
  const [comments, setComments] = useState<PostCommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  
  const [inputText, setInputText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reportCommentId, setReportCommentId] = useState<string | null>(null);

  const [replyingTo, setReplyingTo] = useState<{ parentId: string; username: string } | null>(null);
  const [editingComment, setEditingComment] = useState<{ id: string; content: string } | null>(null);
  const [visibleReplyCountByCommentId, setVisibleReplyCountByCommentId] = useState<Record<string, number>>({});

  const hierarchicalComments = React.useMemo(() => {
    const map = new Map<string, PostCommentItem>();
    const roots: PostCommentItem[] = [];
    
    comments.forEach(c => {
      map.set(c._id || c.id!, { ...c, replies: [] });
    });

    comments.forEach(c => {
      const parentId = c.parentCommentId || c.rootCommentId;
      const id = c._id || c.id!;
      if (parentId && map.has(parentId)) {
        map.get(parentId)!.replies!.push(map.get(id)!);
      } else {
        roots.push(map.get(id)!);
      }
    });
    
    return roots;
  }, [comments]);

  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    
    const fetchPost = async () => {
      setLoading(true);
      setError(null);
      const data = await getPostById(id as string, token);
      if (isMounted) {
        if (data) {
          setPost(data);
        } else {
          setError('Không tìm thấy bài viết');
        }
        setLoading(false);
      }
    };

    fetchPost();
    return () => { isMounted = false; };
  }, [id, token]);

  const fetchComments = useCallback(async (pageNum: number, isRefresh = false) => {
    if (!id) return;
    try {
      const res = await getPostComments(id as string, pageNum, 20, token);
      const newComments = res?.data || [];
      const totalPages = res?.pagination?.totalPages || 1;
      
      if (isRefresh) {
        setComments(newComments);
      } else {
        setComments(prev => [...prev, ...newComments]);
      }
      
      setHasMore(pageNum < totalPages && newComments.length > 0);
    } catch (e) {
      console.error(e);
    }
  }, [id, token]);

  useEffect(() => {
    if (id) {
      setCommentsLoading(true);
      fetchComments(1, true).finally(() => setCommentsLoading(false));
    }
  }, [id, fetchComments]);

  const handleLoadMoreComments = async () => {
    if (loadingMore || !hasMore || commentsLoading) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchComments(nextPage, false);
    setLoadingMore(false);
  };

  const handleLike = async () => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    if (!post || isLiking) return;

    setIsLiking(true);
    // Optimistic
    const prevLiked = !!post.isLiked;
    const prevCount = post.likeCount || 0;
    setPost({
      ...post,
      isLiked: !prevLiked,
      likeCount: prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1,
    });

    const res = await togglePostLike(post._id || post.id || id, token);
    if (!res) {
      // Revert
      setPost({
        ...post,
        isLiked: prevLiked,
        likeCount: prevCount,
      });
    } else {
      setPost({
        ...post,
        isLiked: res.isLiked,
        likeCount: res.likeCount,
      });
    }
    setIsLiking(false);
  };

  const handleShare = async () => {
    if (post) {
      await sharePost(post);
    }
  };

  const postAuthorCheck = post?.author || post?.authorId;
  const isAuthor = user && post && (user.id === postAuthorCheck?._id || user._id === postAuthorCheck?._id || user.id === postAuthorCheck?.id);

  const handleDeletePost = () => {
    Alert.alert(
      'Xoá bài viết?',
      'Bạn có chắc chắn muốn xoá bài viết này không? Hành động này không thể hoàn tác.',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Xoá', 
          style: 'destructive',
          onPress: async () => {
            const postId = post?._id || post?.id || id;
            if (!postId || !token) return;
            setIsDeleting(true);
            try {
              const success = await deletePost(postId as string, token);
              if (success) {
                Alert.alert('Thành công', 'Bài viết đã được xoá');
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(main)');
                }
              } else {
                Alert.alert('Lỗi', 'Không thể xoá bài viết. Vui lòng thử lại.');
              }
            } catch (err) {
              Alert.alert('Lỗi', 'Đã xảy ra lỗi khi xoá bài viết.');
            } finally {
              setIsDeleting(false);
            }
          }
        }
      ]
    );
  };

  const handleSubmitComment = async () => {
    const text = inputText.trim();
    if (!text || !token) {
      if (!token) router.push('/(auth)/login');
      return;
    }
    
    setSubmitting(true);
    Keyboard.dismiss();
    
    const postIdStr = post?._id || post?.id || id;
    if (postIdStr) {
      if (editingComment) {
        const updated = await updatePostComment(postIdStr as string, editingComment.id, text, token);
        if (updated) {
          setComments(prev => prev.map(c => (c._id === editingComment.id || c.id === editingComment.id) ? { ...c, content: text } : c));
          handleCancelInput();
        }
      } else if (replyingTo) {
        const newComment = await createPostComment(postIdStr as string, text, token, replyingTo.parentId);
        if (newComment) {
          setComments(prev => [...prev, newComment]);
          setVisibleReplyCountByCommentId(prev => ({
            ...prev,
            [replyingTo.parentId]: (prev[replyingTo.parentId] || 0) + 1,
          }));
          handleCancelInput();
          setPost(prev => prev ? { ...prev, commentCount: (prev.commentCount || 0) + 1 } : prev);
        }
      } else {
        const newComment = await createPostComment(postIdStr as string, text, token);
        if (newComment) {
          setComments(prev => [newComment, ...prev]);
          handleCancelInput();
          setPost(prev => prev ? { ...prev, commentCount: (prev.commentCount || 0) + 1 } : prev);
        }
      }
    }
    setSubmitting(false);
  };

  if (loading || isDeleting) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color="#8670ff" />
      </View>
    );
  }

  if (error || !post) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950">
        <Stack.Screen 
          options={{
            title: 'Bài viết',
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
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Lỗi</Text>
          <Text className="text-slate-500 dark:text-slate-400 text-center">{error}</Text>
        </View>
      </View>
    );
  }

  const author = post.author || post.authorId;
  const authorIdStr = author?._id || author?.id;
  const authorName = author?.displayName || author?.name || author?.username || 'Đầu bếp CooKink';
  const authorAvatar = author?.avatarUrl || author?.avatar;
  const postId = post._id || post.id || id;
  const attachedRecipes = (post.recipeIds || []).filter(r => typeof r === 'object');

  const handleReply = (parentId: string, username: string) => {
    setEditingComment(null);
    setReplyingTo({ parentId, username });
    setInputText('');
  };

  const handleEdit = (id: string, content: string) => {
    setReplyingTo(null);
    setEditingComment({ id, content });
    setInputText(content);
  };

  const handleCancelInput = () => {
    setReplyingTo(null);
    setEditingComment(null);
    setInputText('');
  };

  const handleDeleteComment = (commentId: string) => {
    Alert.alert(
      'Xoá bình luận',
      'Bạn có chắc chắn muốn xoá nội dung này không?',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá',
          style: 'destructive',
          onPress: async () => {
            if (!token || !postId) return;
            try {
              const success = await deleteCommentApi(postId as string, commentId, token);
              if (success) {
                setComments(prev => prev.filter(c => c._id !== commentId && c.id !== commentId));
                setPost(prev => prev ? { ...prev, commentCount: Math.max(0, (prev.commentCount || 0) - 1) } : prev);
              }
            } catch (err) {
              Alert.alert('Lỗi', 'Không thể xoá bình luận');
            }
          }
        }
      ]
    );
  };

  const handleReportComment = (commentId: string) => {
    setReportCommentId(commentId);
  };

  const renderCommentItem = ({ item }: { item: PostCommentItem }) => {
    const cId = item._id || item.id!;
    return (
      <PostCommentCard
        item={item}
        postId={postId as string}
        postAuthorId={authorIdStr}
        currentUserId={user?.id || user?.uid}
        token={token}
        onRequireAuth={() => router.push('/(auth)/login')}
        onReply={handleReply}
        onEdit={handleEdit}
        onDelete={handleDeleteComment}
        onReport={handleReportComment}
        visibleReplyCount={visibleReplyCountByCommentId[cId] || 0}
        onShowMoreReplies={() => setVisibleReplyCountByCommentId(prev => ({ ...prev, [cId]: (prev[cId] || 0) + 10 }))}
        onHideReplies={() => setVisibleReplyCountByCommentId(prev => ({ ...prev, [cId]: 0 }))}
      />
    );
  };

  const renderHeader = () => (
    <View className="bg-white dark:bg-[#020617] pt-5">
      {/* Header Author */}
      <View className="px-4">
        <TouchableOpacity 
          className="flex-row items-center mb-4"
          onPress={() => {
            if (authorIdStr) router.push(`/(main)/users/${authorIdStr}`);
          }}
        >
          {authorAvatar ? (
            <Image source={{ uri: authorAvatar }} className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800" />
          ) : (
            <View className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center">
              <Text className="text-lg font-bold text-slate-500 dark:text-slate-300">
                {authorName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View className="ml-3 flex-1">
            <View className="flex-row items-center">
              <Text className="text-base font-bold text-slate-900 dark:text-slate-100">{authorName}</Text>
              {author?.premium?.isActive && (
                <View className="ml-1 bg-yellow-400 rounded-full w-4 h-4 items-center justify-center">
                  <Text className="text-[7px]">👑</Text>
                </View>
              )}
            </View>
            {post.createdAt && (
              <Text className="text-[13px] text-slate-500 dark:text-slate-400">
                {new Date(post.createdAt).toLocaleDateString('vi-VN')}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Text Content */}
        <Text className="text-[16px] leading-6 text-slate-800 dark:text-slate-200 mb-4">
          {post.content}
        </Text>
      </View>

      {/* Recipe Carousel */}
      {attachedRecipes.length > 0 && (
        <View className="mb-2">
          <Text className="text-[15px] font-bold text-slate-800 dark:text-slate-200 mb-1 px-4">Công thức đính kèm</Text>
          <PostRecipeCarousel 
            recipes={attachedRecipes as any[]} 
            focusRecipeId={focusRecipeId} 
            onPressRecipe={(recipe) => {
              const rId = recipe._id || recipe.id;
              if (rId) {
                router.push(`/(main)/recipes/${rId}`);
              }
            }} 
          />
        </View>
      )}

      {/* Actions */}
      <View className="flex-row items-center py-4 px-4 border-t border-b border-slate-100 dark:border-slate-800">
        <TouchableOpacity 
          className="flex-row items-center py-2 px-3 mr-4 rounded-full bg-slate-50 dark:bg-slate-900"
          onPress={handleLike}
          disabled={isLiking}
        >
          <ThumbsUp 
            size={20} 
            color={post.isLiked ? "#8670ff" : (isDark ? "#94a3b8" : "#64748b")} 
            fill={post.isLiked ? "#8670ff" : "transparent"} 
          />
          <Text className={`ml-2 font-medium ${post.isLiked ? 'text-[#8670ff]' : 'text-slate-600 dark:text-slate-400'}`}>
            {post.likeCount || 0}
          </Text>
        </TouchableOpacity>

        <View className="flex-row items-center py-2 px-3 mr-4 rounded-full bg-slate-50 dark:bg-slate-900">
          <MessageCircle size={20} color={isDark ? "#94a3b8" : "#64748b"} />
          <Text className="ml-2 font-medium text-slate-600 dark:text-slate-400">
            {post.commentCount || 0}
          </Text>
        </View>

        <View className="flex-1" />

        <TouchableOpacity 
          className="py-2 px-3"
          onPress={handleShare}
        >
          <ShareIcon size={20} color={isDark ? "#94a3b8" : "#64748b"} />
        </TouchableOpacity>
      </View>

      {/* Comments Title */}
      <View className="px-4 py-3 bg-white dark:bg-[#020617]">
        <Text className="text-lg font-bold text-slate-900 dark:text-white">Bình luận</Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-slate-50 dark:bg-slate-950"
    >
      <Stack.Screen 
        options={{
          title: 'Bài viết',
          headerShown: true,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: isDark ? '#020617' : '#ffffff' },
          headerTintColor: isDark ? '#ffffff' : '#0f172a',
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <ChevronLeft size={24} color={isDark ? '#ffffff' : '#0f172a'} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity onPress={() => setShowOptions(true)} className="p-2">
              <MoreVertical size={24} color={isDark ? '#ffffff' : '#0f172a'} />
            </TouchableOpacity>
          ),
        }} 
      />

      <View className="flex-1">
        <FlatList
          data={hierarchicalComments}
          keyExtractor={(item, idx) => item._id || item.id || idx.toString()}
          renderItem={renderCommentItem}
          ListHeaderComponent={renderHeader}
          onEndReached={handleLoadMoreComments}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 60 }} // Ensure last comment is not hidden
          ListFooterComponent={
            loadingMore ? (
              <View className="py-4 items-center bg-white dark:bg-[#020617]">
                <ActivityIndicator size="small" color="#8670ff" />
              </View>
            ) : commentsLoading ? (
              <View className="py-8 items-center bg-white dark:bg-[#020617]">
                <ActivityIndicator size="small" color="#8670ff" />
              </View>
            ) : comments.length === 0 ? (
              <View className="py-10 items-center bg-white dark:bg-[#020617]">
                <MessageCircle size={48} color="#e2e8f0" className="mb-4" />
                <Text className="text-slate-500 dark:text-slate-400 text-center text-base">
                  Chưa có bình luận nào.{'\n'}Hãy là người đầu tiên bình luận!
                </Text>
              </View>
            ) : null
          }
        />

        {/* Fixed Comment Input */}
        <View 
          className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#020617] flex-col"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          {(replyingTo || editingComment) && (
            <View className="flex-row justify-between items-center mb-2 px-1">
              <Text className="text-[#8670ff] font-medium text-sm">
                {editingComment ? 'Đang chỉnh sửa bình luận...' : `Đang trả lời @${replyingTo?.username}`}
              </Text>
              <TouchableOpacity onPress={handleCancelInput} className="p-1 active:opacity-50">
                <X size={18} color={isDark ? '#94a3b8' : '#64748b'} />
              </TouchableOpacity>
            </View>
          )}
          <View className="flex-row items-end">
            <TextInput
              className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-2xl px-4 py-3 text-[15px] text-slate-900 dark:text-white min-h-[48px] max-h-[100px]"
              placeholder={token ? "Viết bình luận..." : "Đăng nhập để bình luận"}
              placeholderTextColor="#94a3b8"
              multiline
              value={inputText}
              onChangeText={setInputText}
              editable={!!token && !submitting}
              autoFocus={!!replyingTo || !!editingComment}
            />
            <TouchableOpacity 
              onPress={handleSubmitComment}
              disabled={submitting || !inputText.trim()}
              className={`ml-3 w-12 h-12 rounded-full items-center justify-center ${
                inputText.trim() && !submitting ? 'bg-[#8670ff]' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Send size={20} color={inputText.trim() ? "#ffffff" : "#94a3b8"} style={{ marginLeft: 2 }} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Options Modal */}
      <Modal visible={showOptions} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setShowOptions(false)}>
          <View className="flex-1 bg-black/50 justify-end">
            <TouchableWithoutFeedback>
              <View className="bg-white dark:bg-slate-900 rounded-t-3xl p-6 pb-10">
                <View className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-6" />
                
                {isAuthor ? (
                  <>
                    <TouchableOpacity 
                      onPress={() => {
                        setShowOptions(false);
                        router.push(`/posts/edit/${postId}`);
                      }}
                      className="flex-row items-center py-4 border-b border-slate-100 dark:border-slate-800"
                    >
                      <Text className="text-base text-slate-700 dark:text-slate-300 ml-3 font-medium">Chỉnh sửa bài viết</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      onPress={() => {
                        setShowOptions(false);
                        handleDeletePost();
                      }}
                      className="flex-row items-center py-4 border-b border-slate-100 dark:border-slate-800"
                    >
                      <Text className="text-base text-red-500 ml-3 font-medium">Xoá bài viết</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity 
                    onPress={() => {
                      setShowOptions(false);
                      if (!token) {
                        router.push('/(auth)/login');
                        return;
                      }
                      setIsReportModalVisible(true);
                    }}
                    className="flex-row items-center py-4"
                  >
                    <Flag size={20} color="#EF4444" />
                    <Text className="text-base text-red-500 ml-3 font-medium">Báo cáo bài viết</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Report Modal */}
      {postId && token && (
        <ReportModal
          visible={isReportModalVisible || !!reportCommentId}
          onClose={() => {
            setIsReportModalVisible(false);
            setReportCommentId(null);
          }}
          token={token}
          targetId={reportCommentId || (postId as string)}
          targetType={reportCommentId ? "comment" : "post"}
          onSuccess={(isDuplicate) => {
            setIsReportModalVisible(false);
            setReportCommentId(null);
            if (isDuplicate) {
              Alert.alert('Thông báo', `Bạn đã báo cáo ${reportCommentId ? 'bình luận' : 'bài viết'} này rồi.`);
            } else {
              Alert.alert('Thành công', 'Cảm ơn bạn đã báo cáo. Chúng tôi sẽ xem xét.');
            }
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
}
