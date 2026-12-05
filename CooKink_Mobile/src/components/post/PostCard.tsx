import { AppText } from '../ui/AppText';
import React from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { ThumbsUp, MessageCircle, Share as ShareIcon, Crown } from 'lucide-react-native';
import { PostItem, togglePostLike } from '../../services/posts';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { AttachedRecipesRenderer } from './attached-recipes';
import { sharePost } from '../../utils/share';
import { formatTimeAgo } from '../../utils/formatTimeAgo';

interface PostCardProps {
  post: PostItem;
}

export default function PostCard({ post }: PostCardProps) {
  const router = useRouter();
  const { isDark } = useTheme();
  const { token } = useAuth();

  const postAuthor = post.author || post.authorId;
  const authorId = postAuthor?._id || postAuthor?.id;
  const authorName = postAuthor?.displayName || postAuthor?.name || postAuthor?.username || 'Đầu bếp CooKink';
  const authorAvatar = postAuthor?.avatarUrl || postAuthor?.avatar;
  const postId = post._id || post.id;
  const attachedRecipes = post.recipeIds || [];

  const [localIsLiked, setLocalIsLiked] = React.useState(post.isLiked || false);
  const [localLikeCount, setLocalLikeCount] = React.useState(post.likeCount || 0);

  React.useEffect(() => {
    setLocalIsLiked(post.isLiked || false);
    setLocalLikeCount(post.likeCount || 0);
  }, [post.isLiked, post.likeCount]);

  const handleToggleLike = async () => {
    if (!token || !postId) {
      router.push('/(auth)/login');
      return;
    }

    const prevIsLiked = localIsLiked;
    const prevLikeCount = localLikeCount;

    setLocalIsLiked(!prevIsLiked);
    setLocalLikeCount(prevIsLiked ? Math.max(0, prevLikeCount - 1) : prevLikeCount + 1);

    try {
      const result = await togglePostLike(postId, token);
      if (result) {
        setLocalIsLiked(result.isLiked);
        setLocalLikeCount(result.likeCount);
      } else {
        // Revert on failure
        setLocalIsLiked(prevIsLiked);
        setLocalLikeCount(prevLikeCount);
      }
    } catch (e) {
      setLocalIsLiked(prevIsLiked);
      setLocalLikeCount(prevLikeCount);
    }
  };

  return (
    <View className="bg-white dark:bg-[#020617] px-4 py-5 mb-3 border-b-[6px] border-slate-100 dark:border-slate-900/50">
      {/* Header Author */}
      <TouchableOpacity 
        className="flex-row items-center mb-3"
        onPress={() => {
          if (authorId) router.push(`/(main)/users/${authorId}`);
        }}
      >
        {authorAvatar ? (
          <Image source={{ uri: authorAvatar }} className="w-[44px] h-[44px] rounded-full bg-slate-200 dark:bg-slate-800" />
        ) : (
          <View className="w-[44px] h-[44px] rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center">
            <AppText weight="bold" className="text-[18px] text-slate-500 dark:text-slate-300">
              {authorName.charAt(0).toUpperCase()}
            </AppText>
          </View>
        )}
        <View className="ml-3 flex-1">
          <View className="flex-row items-center">
            <AppText weight="bold" className="text-[15px] text-slate-900 dark:text-slate-100">{authorName}</AppText>
            {postAuthor?.premium?.isActive && (
              <View className="ml-1.5 h-[22px] w-[22px] items-center justify-center rounded-full border border-violet-300 dark:border-violet-500/50 bg-white dark:bg-slate-900">
                <Crown size={12} color={isDark ? "#c4b5fd" : "#7c3aed"} />
              </View>
            )}
          </View>
          {post.createdAt && (
            <AppText className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              {formatTimeAgo(post.createdAt)}
            </AppText>
          )}
        </View>
      </TouchableOpacity>

      {/* Content wrapper linking to Post Detail */}
      <TouchableOpacity 
        activeOpacity={0.8}
        onPress={() => {
          if (postId) router.push(`/(main)/posts/${postId}`);
        }}
      >
        {/* Text Content */}
        {post.content ? (
          <AppText 
            className="text-[18px] leading-7 text-slate-800 dark:text-slate-200 mb-3"
            numberOfLines={4}
          >
            {post.content}
          </AppText>
        ) : null}
      </TouchableOpacity>

      {/* Attached Recipes */}
      {attachedRecipes.length > 0 && (
        <View className="mb-3">
          <AttachedRecipesRenderer 
            recipes={attachedRecipes} 
            layout={post.recipeLayout}
            postId={postId}
          />
        </View>
      )}

      <View className="flex-row items-center pt-3 mt-1 border-t border-slate-50 dark:border-slate-800/50">
        <TouchableOpacity 
          className="flex-row items-center py-1.5 pr-5"
          onPress={handleToggleLike}
        >
          <ThumbsUp 
            size={20} 
            color={localIsLiked ? "#8670ff" : (isDark ? "#94a3b8" : "#64748b")} 
            fill={localIsLiked ? "#8670ff" : "transparent"} 
          />
          <AppText weight="medium" className={`ml-1.5  text-[14px] ${localIsLiked ? 'text-[#8670ff]' : 'text-slate-600 dark:text-slate-400'}`}>
            {localLikeCount}
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity 
          className="flex-row items-center py-1.5 pr-5"
          onPress={() => {
            if (postId) router.push(`/(main)/posts/${postId}`);
          }}
        >
          <MessageCircle size={20} color={isDark ? "#94a3b8" : "#64748b"} />
          <AppText weight="medium" className="ml-1.5 text-[14px] text-slate-600 dark:text-slate-400">
            {post.commentCount || 0}
          </AppText>
        </TouchableOpacity>

        <View className="flex-1" />

        <TouchableOpacity 
          className="py-1.5 pl-3"
          onPress={() => sharePost(post)}
        >
          <ShareIcon size={20} color={isDark ? "#94a3b8" : "#64748b"} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
