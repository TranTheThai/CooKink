import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { AppText } from '../../src/components/ui/AppText';
import { View, TouchableOpacity, Image, Dimensions, RefreshControl, SafeAreaView, Alert, Platform, ActionSheetIOS } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter, useFocusEffect } from 'expo-router';
import { User as UserIcon, Grid, Utensils, Bookmark, Heart, Folder, Crown, Settings, HelpCircle, LogOut } from 'lucide-react-native';
import AppHeader, { AppHeaderMenuItem } from '../../src/components/layout/AppHeader';
import UserAvatar from '../../src/components/ui/UserAvatar';
import { useTheme } from '../../src/context/ThemeContext';
import { listRecipes, getRecipeUrlId, type RecipeItem } from '../../src/services/recipes';
import { listCollections, updateCollection, deleteCollection, type Collection } from '../../src/services/collections';
import usePaginatedResource from '../../src/hooks/usePaginatedResource';
import { PaginatedList } from '../../src/components/common/PaginatedList';
import RecipeMasonryList from '../../src/components/recipe/RecipeMasonryList';
import ImageViewerModal from '../../src/components/media/ImageViewerModal';
import ProfileRecipeLibraryToolbar, { ProfileRecipeFilter, ProfileRecipeSort } from '../../src/components/profile/ProfileRecipeLibraryToolbar';
import ProfileRecipeSortModal from '../../src/components/profile/ProfileRecipeSortModal';
import ProfileCollectionMenuModal from '../../src/components/profile/ProfileCollectionMenuModal';
import ProfileCollectionEditModal from '../../src/components/profile/ProfileCollectionEditModal';
import ProfilePremiumBanner from '../../src/components/premium/ProfilePremiumBanner';
import { getCollectionIcon, getCollectionColorOption } from '../../src/constants/collectionAppearance';
import ProfileRecipeEmptyState from '../../src/components/profile/ProfileRecipeEmptyState';
import { Edit2 } from 'lucide-react-native';
import { listPosts, type PostItem } from '../../src/services/posts';
import PostCard from '../../src/components/post/PostCard';

type TabType = 'posts' | 'recipes' | 'bookmark' | 'heart';

export default function ProfileTab() {
  const router = useRouter();
  const { user, token, logout } = useAuth();
  const { isDark } = useTheme();
  
  const [activeTab, setActiveTab] = useState<TabType>('recipes');
  const [draftCount, setDraftCount] = useState<number>(0);
  const [viewerVisible, setViewerVisible] = useState(false);
  
  const [bookmarkCollections, setBookmarkCollections] = useState<Collection[]>([]);
  const [heartCollections, setHeartCollections] = useState<Collection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<any>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [loadingCollections, setLoadingCollections] = useState(false);

  // Recipes pagination
  const {
    items: recipes,
    loading: loadingRecipes,
    refreshing: refreshingRecipes,
    loadingMore,
    hasMore,
    error: errorRecipes,
    refresh: refreshRecipes,
    loadMore,
  } = usePaginatedResource<RecipeItem>({
    fetchPage: (params) => listRecipes({ ...params, owner: 'me' }, token),
    params: {},
    resetKeys: [token],
  });

  // Posts pagination
  const {
    items: posts,
    loading: loadingPosts,
    refreshing: refreshingPosts,
    loadingMore: loadingMorePosts,
    hasMore: hasMorePosts,
    error: errorPosts,
    refresh: refreshPosts,
    loadMore: loadMorePosts,
  } = usePaginatedResource<PostItem>({
    fetchPage: async (params) => {
      const res = await listPosts({ ...params, cursor: params.cursor || undefined, owner: 'me' }, token);
      if (!res) throw new Error('Failed to fetch posts');
      return res as any;
    },
    params: {},
    resetKeys: [token],
  });

  // Recipe Library states
  const [recipeSearchQuery, setRecipeSearchQuery] = useState('');
  const [debouncedRecipeSearchQuery, setDebouncedRecipeSearchQuery] = useState('');
  const [activeRecipeFilter, setActiveRecipeFilter] = useState<ProfileRecipeFilter>('all');
  const [recipeSort, setRecipeSort] = useState<ProfileRecipeSort>('latest');
  const [isSortModalVisible, setIsSortModalVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRecipeSearchQuery(recipeSearchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [recipeSearchQuery]);

  const normalizeText = (text: string) => text.toLowerCase().trim();

  const matchesRecipeSearch = (recipe: RecipeItem, query: string) => {
    if (!query) return true;
    const q = normalizeText(query);
    const title = normalizeText(recipe.title || recipe.name || '');
    const desc = normalizeText(recipe.description || '');
    const tagsMatch = recipe.tags?.some(t => normalizeText(t).includes(q));
    return title.includes(q) || desc.includes(q) || tagsMatch;
  };

  const filterProfileRecipes = (list: RecipeItem[], filter: ProfileRecipeFilter) => {
    return list.filter((r) => {
      if (filter === 'published') return r.isPublic === true;
      if (filter === 'draft') return r.isPublic === false;
      return true; // 'all'
    });
  };

  const sortProfileRecipes = (list: RecipeItem[], sort: ProfileRecipeSort) => {
    return [...list].sort((a, b) => {
      if (sort === 'latest') {
        const dateA = new Date(a.publishedAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.publishedAt || b.createdAt || 0).getTime();
        return dateB - dateA;
      }
      if (sort === 'oldest') {
        const dateA = new Date(a.publishedAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.publishedAt || b.createdAt || 0).getTime();
        return dateA - dateB;
      }
      if (sort === 'rating') {
        return (b.averageRating || b.rating || 0) - (a.averageRating || a.rating || 0);
      }
      if (sort === 'views') {
        return (b.viewCount || b.views || 0) - (a.viewCount || a.views || 0);
      }
      if (sort === 'saves') {
        return (b.saveCount || 0) - (a.saveCount || 0);
      }
      return 0;
    });
  };

  const filteredAndSortedRecipes = useMemo(() => {
    let result = recipes || [];
    result = filterProfileRecipes(result, activeRecipeFilter);
    result = result.filter(r => matchesRecipeSearch(r, debouncedRecipeSearchQuery));
    result = sortProfileRecipes(result, recipeSort);
    return result;
  }, [recipes, activeRecipeFilter, debouncedRecipeSearchQuery, recipeSort]);

  const fetchCollectionsData = useCallback(async () => {
    if (!token) return;
    setLoadingCollections(true);
    try {
      const [bookmarks, hearts] = await Promise.all([
        listCollections({ type: 'post' }, token).catch(() => {
          return [];
        }),
        listCollections({ type: 'recipe' }, token).catch(() => {
          return [];
        }),
      ]);
      setBookmarkCollections(bookmarks || []);
      setHeartCollections(hearts || []);
    } finally {
      setLoadingCollections(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      // Fetch draft count
      const fetchDraftsCount = async () => {
        if (!token) return;
        try {
          const res = await listRecipes({ owner: 'me', status: 'private', limit: 1 }, token);
          if (!Array.isArray(res) && res.pagination) {
            setDraftCount(res.pagination.total);
          } else if (Array.isArray(res)) {
            setDraftCount(res.length);
          }
        } catch {
        }
      };

      fetchDraftsCount();
      if (activeTab === 'bookmark' || activeTab === 'heart') {
        fetchCollectionsData();
      }
    }, [token, activeTab, fetchCollectionsData])
  );

  const handleUpdateCollection = async (collectionId: string, payload: any) => {
    try {
      await updateCollection(collectionId, payload, token);
      fetchCollectionsData(); // Reload collections
    } catch (error) {
      throw error;
    }
  };

  const handleDeleteCollection = async (collection: any) => {
    try {
      await deleteCollection(collection._id || collection.id, token);
      fetchCollectionsData(); // Reload collections
    } catch {
    }
  };

  const stats = user?.stats || {
    postsCount: 0,
    recipesCount: 0,
    followersCount: 0,
    followingCount: 0,
  };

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
              src={user?.avatarUrl || user?.avatar}
              name={user?.displayName || user?.name}
              size={112}
              isPremium={user?.premium?.isActive}
            />
          </TouchableOpacity>
          <TouchableOpacity 
            className="absolute bottom-0 right-0 w-8 h-8 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-900/80 border-2 border-white dark:border-slate-950 shadow-sm"
            onPress={() => router.push('/(main)/settings/edit-profile')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Edit2 size={14} color="#8670ff" />
          </TouchableOpacity>
        </View>
        <View className="flex-row items-center justify-center">
          <AppText variant="heading" weight="bold" className="text-[22px] text-gray-900 dark:text-slate-100 mr-1.5" numberOfLines={1}>
            {user?.displayName || user?.name || 'Người dùng CooKink'}
          </AppText>
          {user?.premium?.isActive && (
            <View className="h-7 w-7 items-center justify-center rounded-full border border-violet-300 dark:border-violet-500/50 bg-white dark:bg-slate-900 ml-1">
              <Crown size={15} color={isDark ? "#c4b5fd" : "#7c3aed"} />
            </View>
          )}
        </View>
        <AppText variant="body" weight="regular" className="text-[15px] text-gray-500 dark:text-slate-400 mt-1" numberOfLines={1}>
          @{user?.username || 'user'}
        </AppText>
        
        {user?.bio && (
          <AppText variant="body" weight="regular" className="text-[15px] text-gray-600 dark:text-slate-300 text-center leading-5 px-4 mt-2">
            {user.bio}
          </AppText>
        )}


        {/* Stats */}
        <View className="flex-row items-center justify-between w-full mt-[24px] py-4 border-t border-gray-100 dark:border-slate-800">
          {renderStat('Công thức', stats.recipesCount || 0)}
          <View className="w-px h-8 bg-gray-100 dark:bg-slate-800" />
          <TouchableOpacity className="flex-1" onPress={() => router.push(`/(main)/users/${user?._id || user?.id}/connections?type=followers`)}>
            {renderStat('Người theo dõi', stats.followersCount || 0)}
          </TouchableOpacity>
          <View className="w-px h-8 bg-gray-100 dark:bg-slate-800" />
          <TouchableOpacity className="flex-1" onPress={() => router.push(`/(main)/users/${user?._id || user?.id}/connections?type=following`)}>
            {renderStat('Đang theo dõi', stats.followingCount || 0)}
          </TouchableOpacity>
        </View>
      </View>

      <ProfilePremiumBanner user={user} />

      {/* Internal Tabs */}
      <View className="flex-row border-b border-gray-100 dark:border-slate-800">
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
          onPress={() => setActiveTab('bookmark')}
          className={`flex-1 py-3.5 items-center justify-center border-b-[3px] ${activeTab === 'bookmark' ? (isDark ? 'border-white' : 'border-[#5146E8]') : 'border-transparent'}`}
        >
          <Bookmark size={24} color={activeTab === 'bookmark' ? (isDark ? '#f8fafc' : '#5146E8') : '#94a3b8'} />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setActiveTab('heart')}
          className={`flex-1 py-3.5 items-center justify-center border-b-[3px] ${activeTab === 'heart' ? (isDark ? 'border-white' : 'border-[#5146E8]') : 'border-transparent'}`}
        >
          <Heart size={24} color={activeTab === 'heart' ? (isDark ? '#f8fafc' : '#5146E8') : '#94a3b8'} />
        </TouchableOpacity>
      </View>

      {/* Recipe Library Toolbar */}
      {activeTab === 'recipes' && (
        <ProfileRecipeLibraryToolbar
          searchQuery={recipeSearchQuery}
          onSearchChange={setRecipeSearchQuery}
          activeFilter={activeRecipeFilter}
          onFilterChange={setActiveRecipeFilter}
          draftCount={draftCount}
          totalCount={filteredAndSortedRecipes.length}
          activeSort={recipeSort}
          onSortPress={() => setIsSortModalVisible(true)}
          onFilterPress={() => {
            // Optional: open advanced filter if needed
          }}
        />
      )}
    </View>
  );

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
        onLongPress={() => {
          if (item.isDefault || item.isSystem) return;
          setSelectedCollection(item);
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

  const getListData = () => {
    if (activeTab === 'recipes') return recipes;
    if (activeTab === 'posts') return [];
    
    return activeTab === 'bookmark' ? bookmarkCollections : heartCollections;
  };

  const getEmptyMessage = () => {
    switch (activeTab) {
      case 'posts': return 'Chưa có bài viết nào';
      case 'recipes': {
        if (debouncedRecipeSearchQuery) return 'Không tìm thấy món phù hợp';
        if (activeRecipeFilter === 'draft') return 'Chưa có bản nháp';
        return 'Chưa có công thức nào';
      }
      case 'bookmark': return 'Chưa có bộ sưu tập bài viết';
      case 'heart': return 'Chưa có bộ sưu tập công thức';
    }
  };

  const isRecipes = activeTab === 'recipes';
  const isCollections = activeTab === 'bookmark' || activeTab === 'heart';

  const menuItems: AppHeaderMenuItem[] = [
    {
      key: 'premium',
      label: 'Premium',
      icon: <Crown size={20} color="#8B5CF6" />,
      onPress: () => router.push('/premium'),
    },
    {
      key: 'settings',
      label: 'Cài đặt',
      icon: <Settings size={20} color={isDark ? '#cbd5e1' : '#475569'} />,
      onPress: () => router.push('/(main)/settings'),
    },
    {
      key: 'help',
      label: 'Trợ giúp',
      icon: <HelpCircle size={20} color={isDark ? '#cbd5e1' : '#475569'} />,
      onPress: () => {},
    },
    {
      key: 'logout',
      label: 'Đăng xuất',
      icon: <LogOut size={20} color="#EF4444" />,
      destructive: true,
      onPress: () => {
        // Handle logout
        if (token) {
          logout().then(() => router.replace('/(auth)/login'));
        }
      },
    },
  ];

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <AppHeader variant="tabTitle" title="" menuItems={menuItems} />
      
      {isRecipes ? (
        <RecipeMasonryList
          key={activeTab}
          data={filteredAndSortedRecipes}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            filteredAndSortedRecipes.length === 0 && !loadingRecipes && !refreshingRecipes ? (
              <ProfileRecipeEmptyState />
            ) : null
          }
          variant="auto"
          loading={loadingRecipes}
          refreshing={refreshingRecipes}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onRefreshList={refreshRecipes}
          onLoadMore={loadMore}
          error={errorRecipes}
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
          showOwnerMenu={true}
          onPressRecipeOwnerMenu={() => {
            // TODO: Implement bottom sheet menu for owner actions: Edit, Share, Delete, Move to draft
          }}
          showsVerticalScrollIndicator={false}
        />
      ) : activeTab === 'posts' ? (
        <PaginatedList
          data={posts}
          ListHeaderComponent={renderHeader}
          key="posts"
          renderItem={({ item }) => <PostCard post={item as any} />}
          loading={loadingPosts}
          refreshing={refreshingPosts}
          loadingMore={loadingMorePosts}
          hasMore={hasMorePosts}
          onRefreshList={refreshPosts}
          onLoadMore={loadMorePosts}
          error={errorPosts}
          emptyTitle="Trống"
          emptyMessage="Chưa có bài đăng nào"
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <PaginatedList
          data={getListData() as any[]}
          ListHeaderComponent={renderHeader}
          numColumns={2}
          key={activeTab} // force remount on tab change to reset columns/layout
          columnWrapperStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 16 }}
          renderItem={isCollections ? renderCollectionItem as any : (() => null) as any}
          loading={loadingCollections}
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
        images={user?.avatarUrl || user?.avatar ? [user.avatarUrl || user.avatar] : []}
        onClose={() => setViewerVisible(false)}
      />

      <ProfileRecipeSortModal
        visible={isSortModalVisible}
        onClose={() => setIsSortModalVisible(false)}
        activeSort={recipeSort}
        onSelectSort={setRecipeSort}
      />

      {/* Collection Options Bottom Sheet */}
      <ProfileCollectionMenuModal
        visible={!!selectedCollection && !isEditModalVisible}
        collection={selectedCollection}
        onClose={() => setSelectedCollection(null)}
        onEdit={(col) => setIsEditModalVisible(true)}
        onDelete={(col) => handleDeleteCollection(col)}
      />

      {/* Edit Collection Modal */}
      <ProfileCollectionEditModal
        visible={isEditModalVisible}
        onClose={() => {
          setIsEditModalVisible(false);
          setSelectedCollection(null);
        }}
        collection={selectedCollection}
        onSave={handleUpdateCollection}
      />
    </View>
  );
}
