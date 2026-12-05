import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Image, Alert, Modal, TouchableWithoutFeedback, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { ChevronLeft, MessageCircle, UserPlus, UserMinus, Utensils, FileText, Lock, Check, Flag, Search, Grid, Folder, MoreHorizontal, Crown } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { getPublicUserProfile, followUser, unfollowUser, getRelationshipStatus, UserProfile } from '../../../src/services/users';
import { listRecipes, getRecipeUrlId, RecipeItem } from '../../../src/services/recipes';
import { listPosts, PostItem } from '../../../src/services/posts';
import { createOrGetDirectConversation } from '../../../src/services/messages';
import { listUserPublicCollections, type Collection } from '../../../src/services/collections';
import { getCollectionColorOption, getCollectionIcon } from '../../../src/constants/collectionAppearance';
import RecipeCard from '../../../src/components/recipe/RecipeCard';
import ImageViewerModal from '../../../src/components/media/ImageViewerModal';
import { PaginatedList } from '../../../src/components/common/PaginatedList';
import RecipeMasonryList from '../../../src/components/recipe/RecipeMasonryList';
import PostCard from '../../../src/components/post/PostCard';
import ReportModal from '../../../src/components/report/ReportModal';
import UserAvatar from '../../../src/components/ui/UserAvatar';
import AppHeader from '../../../src/components/layout/AppHeader';
import { AppText } from '../../../src/components/ui/AppText';
import ProfileRecipeLibraryToolbar from '../../../src/components/profile/ProfileRecipeLibraryToolbar';

export default function PublicUserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token, user } = useAuth();
  const { isDark } = useTheme();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination states
  const [recipesPage, setRecipesPage] = useState(1);
  const [recipesHasMore, setRecipesHasMore] = useState(true);
  const [recipesLoading, setRecipesLoading] = useState(true);
  const [recipesLoadingMore, setRecipesLoadingMore] = useState(false);

  const [postsPage, setPostsPage] = useState(1);
  const [postsHasMore, setPostsHasMore] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);

  const [collectionsLoading, setCollectionsLoading] = useState(false);

  const [isFollowing, setIsFollowing] = useState(false);
  const [isFriend, setIsFriend] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  
  type TabType = 'posts' | 'recipes' | 'collections';
  const [activeTab, setActiveTab] = useState<TabType>('recipes');
  
  // Recipe Toolbar states
  const [recipeSearchQuery, setRecipeSearchQuery] = useState('');
  const [debouncedRecipeSearchQuery, setDebouncedRecipeSearchQuery] = useState('');
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRecipeSearchQuery(recipeSearchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [recipeSearchQuery]);

  const normalizeText = (text: string) => text.toLowerCase().trim();

  const filteredRecipes = useMemo(() => {
    let result = recipes || [];
    if (debouncedRecipeSearchQuery) {
      const q = normalizeText(debouncedRecipeSearchQuery);
      result = result.filter((r) => {
        const title = normalizeText(r.title || r.name || '');
        const desc = normalizeText(r.description || '');
        const tagsMatch = r.tags?.some(t => normalizeText(t).includes(q));
        return title.includes(q) || desc.includes(q) || tagsMatch;
      });
    }
    return result;
  }, [recipes, debouncedRecipeSearchQuery]);

  // ImageViewer state
  const [viewerVisible, setViewerVisible] = useState(false);
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);

  const isSelf = user?.id === id || user?._id === id || (user as any)?.uid === id;

  const fetchProfileData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const data = await getPublicUserProfile(id, token);
    setProfile(data);
    setLoading(false);

    if (token && !isSelf) {
      const rel = await getRelationshipStatus(id, token);
      setIsFollowing(rel.isFollowing);
      setIsFriend(rel.isFriend || false);
    }
  }, [id, token, isSelf]);
  
  const fetchCollectionsData = useCallback(async () => {
    if (!id) return;
    setCollectionsLoading(true);
    try {
      const res = await listUserPublicCollections(id, { limit: 100 }, token);
      if (res && res.data) {
        setCollections(res.data);
      } else if (Array.isArray(res)) {
        setCollections(res);
      }
    } catch {
    } finally {
      setCollectionsLoading(false);
    }
  }, [id, token]);

  const fetchRecipes = useCallback(async (page = 1, shouldAppend = false) => {
    if (!id) return;
    if (page === 1) setRecipesLoading(true);
    else setRecipesLoadingMore(true);

    try {
      const res = await listRecipes({ author: id, limit: 10, page, status: 'public' });
      let newItems: RecipeItem[] = [];
      let hasMoreData = false;

      if (Array.isArray(res)) {
        newItems = res;
        hasMoreData = res.length === 10;
      } else if (res && 'data' in res) {
        newItems = res.data;
        hasMoreData = res.pagination?.hasMore || false;
      }
      
      if (shouldAppend) {
        setRecipes(prev => [...prev, ...newItems]);
      } else {
        setRecipes(newItems);
      }
      setRecipesHasMore(hasMoreData);
      setRecipesPage(page);
    } catch (err) {
      console.error('Error fetching recipes:', err);
    } finally {
      if (page === 1) setRecipesLoading(false);
      else setRecipesLoadingMore(false);
    }
  }, [id]);

  const fetchPosts = useCallback(async (page = 1, shouldAppend = false) => {
    if (!id) return;
    if (page === 1) setPostsLoading(true);
    else setPostsLoadingMore(true);

    try {
      const res = await listPosts({ author: id, limit: 10, page });
      let newItems: PostItem[] = [];
      let hasMoreData = false;

      if (res && typeof res === 'object' && 'data' in res) {
        newItems = (res as any).data;
        hasMoreData = (res as any).pagination?.hasMore || false;
      } else if (Array.isArray(res)) {
        newItems = res;
        hasMoreData = (res as any[]).length === 10;
      }
      
      if (shouldAppend) {
        setPosts(prev => [...prev, ...newItems]);
      } else {
        setPosts(newItems);
      }
      setPostsHasMore(hasMoreData);
      setPostsPage(page);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      if (page === 1) setPostsLoading(false);
      else setPostsLoadingMore(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      fetchProfileData();
      fetchRecipes(1, false);
      fetchPosts(1, false);
      fetchCollectionsData();
    }, [fetchProfileData, fetchRecipes, fetchPosts, fetchCollectionsData])
  );

  const handleFollowToggle = async () => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    if (isSelf || actionLoading) return;

    setActionLoading(true);
    
    // Optimistic UI
    const prevIsFollowing = isFollowing;
    const prevFollowersCount = profile?.followersCount || 0;
    
    setIsFollowing(!prevIsFollowing);
    if (profile) {
      setProfile({
        ...profile,
        followersCount: prevIsFollowing ? Math.max(0, prevFollowersCount - 1) : prevFollowersCount + 1,
      });
    }

    const success = prevIsFollowing ? await unfollowUser(id, token) : await followUser(id, token);
    
    if (!success) {
      // Revert if failed
      setIsFollowing(prevIsFollowing);
      if (profile) {
        setProfile({
          ...profile,
          followersCount: prevFollowersCount,
        });
      }
    } else {
      const rel = await getRelationshipStatus(id, token);
      setIsFriend(rel.isFriend || false);
    }
    setActionLoading(false);
  };

  const handleMessage = async () => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    if (isSelf || actionLoading) return;

    if (!isFriend) {
      Alert.alert("Thông báo", "Các bạn chưa phải là bạn bè trên CooKink.");
      return;
    }

    setActionLoading(true);
    try {
      const conv = await createOrGetDirectConversation(token, id);
      if (conv) {
        router.push({
          pathname: '/(main)/messages/[id]',
          params: { 
            id: conv._id, 
            name: profile?.displayName || profile?.name || profile?.username || 'Người dùng', 
            avatarUrl: profile?.avatarUrl || profile?.avatar || '' 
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
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color="#8670ff" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950">
        <Stack.Screen options={{ headerShown: false }} />
        <AppHeader title="Hồ sơ" showBackButton />
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Lỗi</Text>
          <Text className="text-slate-500 dark:text-slate-400 text-center">Không tìm thấy người dùng này.</Text>
        </View>
      </View>
    );
  }

  if ((profile as any).isPrivate) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950">
        <Stack.Screen options={{ headerShown: false }} />
        <AppHeader title="Hồ sơ riêng tư" showBackButton />
        <View className="flex-1 justify-center items-center px-6">
          <View className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mb-4">
            <Lock size={32} color="#94a3b8" />
          </View>
          <Text className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Hồ sơ riêng tư</Text>
          <Text className="text-slate-500 dark:text-slate-400 text-center">
            Người dùng này đã giới hạn quyền xem hồ sơ.
          </Text>
        </View>
      </View>
    );
  }

  const avatar = profile.avatarUrl || profile.avatar;
  const displayName = profile.displayName || profile.name || profile.username || 'Người dùng';
  
  const renderStat = (label: string, value: number) => (
    <View className="items-center flex-1">
      <AppText weight="bold" className="text-lg text-gray-900 dark:text-slate-100">{value}</AppText>
      <AppText weight="medium" className="text-[10px] text-gray-500 dark:text-slate-400 mt-1 uppercase">{label}</AppText>
    </View>
  );

  const renderHeader = () => (
    <View className="bg-white dark:bg-slate-950">
      {/* Profile Info */}
      <View className="items-center px-6 pt-4 pb-4">
        <View className="mb-2 relative">
          <TouchableOpacity activeOpacity={0.9} onPress={() => setViewerVisible(true)}>
            <UserAvatar 
              src={avatar}
              name={displayName}
              size={112}
              isPremium={profile.premium?.isActive}
            />
          </TouchableOpacity>
        </View>
        <View className="flex-row items-center justify-center">
          <AppText variant="heading" weight="bold" className="text-[22px] text-gray-900 dark:text-slate-100 mr-1.5" numberOfLines={1}>
            {displayName}
          </AppText>
          {profile.premium?.isActive && (
            <View className="h-7 w-7 items-center justify-center rounded-full border border-violet-300 dark:border-violet-500/50 bg-white dark:bg-slate-900 ml-1">
              <Crown size={15} color={isDark ? "#c4b5fd" : "#7c3aed"} />
            </View>
          )}
        </View>
        {profile.username && (
          <AppText weight="medium" className="text-[15px] text-slate-500 dark:text-slate-400 mt-1">
            @{profile.username}
          </AppText>
        )}
        {profile.bio ? (
          <AppText className="text-center text-[15px] text-slate-600 dark:text-slate-300 mt-4 px-4 leading-relaxed">
            {profile.bio}
          </AppText>
        ) : null}

        {/* Stats */}
        <View className="flex-row w-full justify-around mt-6 mb-6">
          {renderStat('Công thức', profile.recipesCount || 0)}
          <TouchableOpacity className="flex-1" onPress={() => router.push(`/(main)/users/${id}/connections?type=followers`)}>
            {renderStat('Người theo dõi', profile.followersCount || 0)}
          </TouchableOpacity>
          <TouchableOpacity className="flex-1" onPress={() => router.push(`/(main)/users/${id}/connections?type=following`)}>
            {renderStat('Đang theo dõi', profile.followingCount || 0)}
          </TouchableOpacity>
        </View>

        {/* Actions */}
        {!isSelf ? (
          <View className="flex-row gap-x-3 w-full justify-center px-4">
            <TouchableOpacity 
              onPress={() => {
                if (!token) {
                  router.push('/(auth)/login');
                  return;
                }
                if (isFollowing) {
                  setActionSheetVisible(true);
                } else {
                  handleFollowToggle();
                }
              }}
              disabled={actionLoading}
              className={`flex-row items-center justify-center px-5 py-3 rounded-xl flex-1 ${
                isFollowing ? 'bg-gray-100 dark:bg-slate-800' : 'bg-[#5146E8]'
              }`}
            >
              {isFollowing ? (
                <>
                  <Check size={18} color={isDark ? "#cbd5e1" : "#475569"} />
                  <AppText weight="bold" className="text-gray-700 dark:text-slate-300 ml-2">Đang theo dõi</AppText>
                </>
              ) : (
                <>
                  <UserPlus size={18} color="#ffffff" />
                  <AppText weight="bold" className="text-white ml-2">Theo dõi</AppText>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={handleMessage}
              disabled={actionLoading}
              className="flex-row items-center justify-center px-5 py-3 rounded-xl bg-gray-100 dark:bg-slate-800 flex-1"
            >
              <MessageCircle size={18} color={isDark ? "#cbd5e1" : "#475569"} />
              <AppText weight="bold" className="text-gray-700 dark:text-slate-300 ml-2">Nhắn tin</AppText>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Tabs */}
      <View className="flex-row border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 mt-2">
        <TouchableOpacity 
          onPress={() => setActiveTab('posts')}
          className={`flex-1 py-3.5 items-center justify-center border-b-[3px] ${activeTab === 'posts' ? (isDark ? 'border-white' : 'border-[#5146E8]') : 'border-transparent'}`}
        >
          <Grid size={24} color={activeTab === 'posts' ? (isDark ? '#f8fafc' : '#5146E8') : '#94a3b8'} />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setActiveTab('recipes')}
          className={`flex-1 py-3.5 items-center justify-center border-b-[3px] ${activeTab === 'recipes' ? (isDark ? 'border-white' : 'border-[#5146E8]') : 'border-transparent'}`}
        >
          <Utensils size={24} color={activeTab === 'recipes' ? (isDark ? '#f8fafc' : '#5146E8') : '#94a3b8'} />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setActiveTab('collections')}
          className={`flex-1 py-3.5 items-center justify-center border-b-[3px] ${activeTab === 'collections' ? (isDark ? 'border-white' : 'border-[#5146E8]') : 'border-transparent'}`}
        >
          <Folder size={24} color={activeTab === 'collections' ? (isDark ? '#f8fafc' : '#5146E8') : '#94a3b8'} />
        </TouchableOpacity>
      </View>
      
      {/* Recipe Library Toolbar */}
      {activeTab === 'recipes' && (
        <ProfileRecipeLibraryToolbar
          searchQuery={recipeSearchQuery}
          onSearchChange={setRecipeSearchQuery}
          activeFilter="all"
          onFilterChange={() => {}}
          draftCount={0}
          totalCount={filteredRecipes.length}
          activeSort="latest"
          onSortPress={() => {}}
          onFilterPress={() => {}}
          hideFilters={true}
        />
      )}
    </View>
  );

  const getEmptyMessage = () => {
    switch (activeTab) {
      case 'posts': return 'Đầu bếp này chưa chia sẻ bài viết nào.';
      case 'recipes': return debouncedRecipeSearchQuery ? 'Không tìm thấy món phù hợp' : 'Đầu bếp này chưa chia sẻ công thức nào.';
      case 'collections': return 'Chưa có bộ sưu tập công khai nào.';
    }
  };

  const renderCollectionItem = ({ item }: { item: Collection | any }) => {
    const selectedColor = getCollectionColorOption(item.colorKey);
    const SelectedIcon = getCollectionIcon(item.iconKey).icon;
    
    return (
      <TouchableOpacity 
        className="flex-1 max-w-[50%] mb-4 p-2"
        onPress={() => {
          if (item._id || item.id) {
            router.push(`/profile/collections/${item._id || item.id}`);
          }
        }}
      >
        <View className={`aspect-square rounded-2xl items-center justify-center border-2 mb-2 ${selectedColor.classes.card}`}>
          {item.coverImageUrl ? (
            <Image source={{ uri: item.coverImageUrl }} className="w-full h-full rounded-2xl" resizeMode="cover" />
          ) : (
            <SelectedIcon size={40} color={selectedColor.hex} />
          )}
        </View>
        <AppText weight="medium" className="text-gray-800 dark:text-slate-200 text-base text-center" numberOfLines={1}>{item.name}</AppText>
        <AppText className="text-gray-500 dark:text-slate-400 text-xs text-center">{item.itemCount || 0} mục</AppText>
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <Stack.Screen options={{ headerShown: false }} />
      
      <AppHeader
        title={displayName}
        showBackButton
        transparent
        rightComponent={
          <View className="flex-row items-center gap-x-3">
            <TouchableOpacity onPress={() => router.push(`/(main)/users/${id}/search`)} className="w-10 h-10 items-center justify-center rounded-full bg-black/10 dark:bg-white/10">
              <Search size={20} color={isDark ? '#fff' : '#000'} />
            </TouchableOpacity>
            {!isSelf && (
              <TouchableOpacity onPress={() => setActionSheetVisible(true)} className="w-10 h-10 items-center justify-center rounded-full bg-black/10 dark:bg-white/10">
                <MoreHorizontal size={20} color={isDark ? '#fff' : '#000'} />
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {activeTab === 'recipes' ? (
        <RecipeMasonryList
          data={filteredRecipes}
          ListHeaderComponent={renderHeader}
          loading={recipesLoading}
          loadingMore={recipesLoadingMore}
          hasMore={recipesHasMore}
          onRefreshList={() => fetchRecipes(1, false)}
          onLoadMore={() => {
            if (recipesHasMore && !recipesLoadingMore) fetchRecipes(recipesPage + 1, true);
          }}
          emptyTitle="Trống"
          emptyMessage={getEmptyMessage()}
          getItemKey={(item) => item._id || item.id}
          gridStyle={{ paddingHorizontal: 16 }}
          rowGap={16}
          contentContainerStyle={{ paddingBottom: 160 }}
          onPressRecipe={(recipe) => {
            const recipeUrlId = getRecipeUrlId(recipe);
            if (recipeUrlId) router.push(`/recipe/${recipeUrlId}`);
          }}
          showsVerticalScrollIndicator={false}
        />
      ) : activeTab === 'posts' ? (
        <PaginatedList
          data={posts as any[]}
          ListHeaderComponent={renderHeader}
          key="posts"
          renderItem={({ item }) => <PostCard post={item as any} />}
          loading={postsLoading}
          loadingMore={postsLoadingMore}
          hasMore={postsHasMore}
          onRefreshList={() => fetchPosts(1, false)}
          onLoadMore={() => {
            if (postsHasMore && !postsLoadingMore) fetchPosts(postsPage + 1, true);
          }}
          emptyTitle="Trống"
          emptyMessage={getEmptyMessage()}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <PaginatedList
          data={collections}
          ListHeaderComponent={renderHeader}
          numColumns={2}
          key="collections"
          columnWrapperStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 16 }}
          renderItem={renderCollectionItem as any}
          loading={collectionsLoading}
          refreshing={false}
          error={null}
          emptyTitle="Trống"
          emptyMessage={getEmptyMessage()}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <ImageViewerModal
        visible={viewerVisible}
        images={avatar ? [avatar] : []}
        onClose={() => setViewerVisible(false)}
      />

      <Modal visible={actionSheetVisible} animationType="slide" transparent={true} onRequestClose={() => setActionSheetVisible(false)}>
        <TouchableWithoutFeedback onPress={() => setActionSheetVisible(false)}>
          <View className="flex-1 bg-black/50 justify-end">
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View className="bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-10">
                <View className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-6" />
                <TouchableOpacity
                  className="flex-row items-center p-4 rounded-xl mb-3 bg-red-50 dark:bg-red-500/10"
                  onPress={() => {
                    setActionSheetVisible(false);
                    handleFollowToggle();
                  }}
                >
                  <UserMinus size={22} color="#ef4444" />
                  <Text className="font-bold text-red-500 ml-3 text-[16px]">Huỷ theo dõi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-row items-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800"
                  onPress={() => {
                    setActionSheetVisible(false);
                    setReportModalVisible(true);
                  }}
                >
                  <Flag size={22} color={isDark ? "#cbd5e1" : "#475569"} />
                  <Text className="font-bold text-slate-600 dark:text-slate-300 ml-3 text-[16px]">Báo cáo người dùng</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <ReportModal
        visible={reportModalVisible}
        onClose={() => setReportModalVisible(false)}
        token={token || ''}
        targetId={id}
        targetType="user"
        onSuccess={() => {
          Alert.alert("Thành công", "Đã gửi báo cáo người dùng.");
        }}
      />
    </View>
  );
}
