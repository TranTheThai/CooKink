import React, { useState } from 'react';
import { View, Text, TouchableOpacity, useColorScheme, Modal, TouchableWithoutFeedback } from 'react-native';
import { ThumbsUp, MessageCircle, MoreVertical, Edit3, Trash2, Flag } from 'lucide-react-native';
import { toggleCommentLike, type PostCommentItem } from '../../services/posts';
import UserAvatar from '../ui/UserAvatar';
import { formatTimeAgo } from '../../utils/formatTimeAgo';

const getCommentId = (item: PostCommentItem) => {
  return String(item._id || item.id || '');
};

interface PostCommentCardProps {
  item: PostCommentItem;
  isReply?: boolean;
  parentId?: string;
  onReply: (parentId: string, username: string) => void;
  onEdit: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  onReport: (id: string) => void;
  currentUserId?: string;
  postAuthorId?: string | null;
  postId: string;
  token?: string | null;
  onRequireAuth: () => void;
  visibleReplyCount?: number;
  onShowMoreReplies?: () => void;
  onHideReplies?: () => void;
  isHighlighted?: boolean;
}

export default function PostCommentCard({
  item,
  isReply = false,
  parentId,
  onReply,
  onEdit,
  onDelete,
  onReport,
  currentUserId,
  postAuthorId,
  postId,
  token,
  onRequireAuth,
  visibleReplyCount = 0,
  onShowMoreReplies,
  onHideReplies,
  isHighlighted = false,
}: PostCommentCardProps) {
  const [isLiked, setIsLiked] = useState(Boolean(item.liked || item.isLiked));
  const [likeCount, setLikeCount] = useState(item.likeCount || 0);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [isMenuVisible, setIsMenuVisible] = useState(false);

  // Backend returns `user`, fallback to `author`
  const author = item.user || item.author;
  const authorName = author?.name || author?.displayName || author?.username || 'Người dùng';
  const authorAvatar = author?.avatar || author?.avatarUrl || '';
  const isPremium = author?.premium?.isActive;
  
  const isOwner = currentUserId && (
    String(author?._id || author?.uid || author?.id || author) === String(currentUserId)
  );

  const isPostAuthor = postAuthorId && (
    String(author?._id || author?.uid || author?.id) === String(postAuthorId)
  );

  const handleLike = async () => {
    if (!token) return onRequireAuth();
    try {
      setIsLiked(!isLiked);
      setLikeCount(prev => isLiked ? Math.max(0, prev - 1) : prev + 1);
      await toggleCommentLike(postId, getCommentId(item), token);
    } catch (e) {
      setIsLiked(isLiked);
      setLikeCount(likeCount);
    }
  };

  const handleMore = () => {
    if (!token) return onRequireAuth();
    setIsMenuVisible(true);
  };

  const actualParentId = isReply ? parentId! : getCommentId(item);
  const replies = item.replies || [];

  return (
    <View className={`bg-white dark:bg-[#020617] transition-colors duration-300 ${isReply ? 'mt-4' : 'px-4 py-4 border-b'} ${isHighlighted && !isReply ? 'bg-[#8670ff]/5 dark:bg-[#8670ff]/10 border-[#8670ff]/20' : 'border-slate-100 dark:border-slate-800/60'}`}>
      <View className="flex-row">
        <UserAvatar src={authorAvatar} name={authorName} size={isReply ? 32 : 40} isPremium={isPremium} />
        <View className="flex-1 ml-3">
          <View className="flex-row justify-between items-start">
            <View className="flex-1 mr-2">
              <View className="flex-row items-center">
                <Text className="font-bold text-slate-900 dark:text-slate-100" numberOfLines={1}>{authorName}</Text>
                {isPostAuthor && (
                  <View className="bg-[#8670ff]/10 px-1.5 py-0.5 rounded ml-2">
                    <Text className="text-[10px] font-bold text-[#8670ff]">Tác giả</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatTimeAgo(item.createdAt || Date.now())}
              </Text>
            </View>
            <TouchableOpacity onPress={handleMore} className="p-1 -mr-2 -mt-1 active:opacity-50">
              <MoreVertical size={16} color={isDark ? '#94a3b8' : '#64748b'} />
            </TouchableOpacity>
          </View>
          
          {item.content ? (
            <Text className="text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed mt-1.5">{item.content}</Text>
          ) : null}

          <View className="flex-row items-center gap-x-6 mt-2.5">
            <TouchableOpacity onPress={handleLike} className="flex-row items-center gap-x-1.5 active:opacity-50">
              <ThumbsUp size={16} color={isLiked ? "#8670ff" : (isDark ? "#94a3b8" : "#64748b")} fill={isLiked ? "#8670ff" : "transparent"} />
              <Text className={`text-[13px] ${isLiked ? 'text-[#8670ff] font-medium' : 'text-slate-600 dark:text-slate-400'}`}>
                {likeCount > 0 ? likeCount : 'Thích'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              if (!token) return onRequireAuth();
              onReply(actualParentId, authorName);
            }} className="flex-row items-center gap-x-1.5 active:opacity-50">
              <MessageCircle size={16} color={isDark ? '#94a3b8' : '#64748b'} />
              <Text className="text-[13px] text-slate-600 dark:text-slate-400">Phản hồi</Text>
            </TouchableOpacity>
          </View>

          {replies.length > 0 && !isReply && (
            <View className="mt-1">
              {replies.slice(0, visibleReplyCount).map(reply => (
                <PostCommentCard
                  key={getCommentId(reply)}
                  item={reply}
                  isReply={true}
                  parentId={getCommentId(item)}
                  onReply={onReply}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onReport={onReport}
                  currentUserId={currentUserId}
                  postId={postId}
                  postAuthorId={postAuthorId}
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
                  <Text className="text-[#8670ff] font-medium text-[13px]">
                    Xem thêm {replies.length - visibleReplyCount} phản hồi
                  </Text>
                </TouchableOpacity>
              ) : visibleReplyCount > 0 ? (
                <TouchableOpacity 
                  onPress={onHideReplies}
                  className="mt-3 flex-row items-center active:opacity-50"
                >
                  <Text className="text-slate-500 dark:text-slate-400 font-medium text-[13px]">Ẩn bớt phản hồi</Text>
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
                <Text className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 text-center">Tùy chọn</Text>
                
                {isOwner ? (
                  <>
                    <TouchableOpacity 
                      onPress={() => {
                        setIsMenuVisible(false);
                        onEdit(getCommentId(item), item.content || '');
                      }}
                      className="flex-row items-center py-4 border-b border-slate-100 dark:border-slate-800"
                    >
                      <Edit3 size={20} color={isDark ? "#cbd5e1" : "#4B5563"} />
                      <Text className="text-base text-slate-800 dark:text-slate-200 ml-3 font-medium">Chỉnh sửa</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      onPress={() => {
                        setIsMenuVisible(false);
                        onDelete(getCommentId(item));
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
                      onReport(getCommentId(item));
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
}
