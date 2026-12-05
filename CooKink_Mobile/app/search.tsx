import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Frown, Utensils, Search as SearchIcon, FileText, User, UserPlus, MessageCircle, X } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { listRecipes, getRecipeId, getRecipeUrlId, type RecipeItem } from '../src/services/recipes';
import { listPosts, type PostItem } from '../src/services/posts';
import { searchUsers } from '../src/services/users';
import usePaginatedResource from '../src/hooks/usePaginatedResource';
import RecipeMasonryList from '../src/components/recipe/RecipeMasonryList';
import PostCard from '../src/components/post/PostCard';
import { useTheme } from '../src/context/ThemeContext';

type SearchTab = 'recipes' | 'posts' | 'users';

export default function SearchScreen() {
  const params = useLocalSearchParams<{ query?: string; categoryId?: string; categoryName?: string; sort?: string }>();
  const { token } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<SearchTab>('recipes');

  const [categoryId, setCategoryId] = useState<string | undefined>(params.categoryId);
  const [categoryName, setCategoryName] = useState<string | undefined>(params.categoryName);
  const query = params.query;
  const sort = params.sort;

  // Sync state if params change from outside
  React.useEffect(() => {
    setCategoryId(params.categoryId);
    setCategoryName(params.categoryName);
  }, [params.categoryId, params.categoryName]);

  // --- Recipes ---
  const fetchSearchRecipes = useCallback(
    async (request: { page?: number; limit?: number }) => {
      if (!query && !categoryId && !sort) return { data: [], pagination: { hasMore: false } };
      await new Promise((resolve) => setTimeout(resolve, 300));
      return listRecipes({ search: query, categoryId, sort, page: request.page, limit: request.limit }, token);
    },
    [query, categoryId, sort, token]
  );

  const {
    items: recipeItems,
    loading: recipesLoading,
    refreshing: recipesRefreshing,
    loadingMore: recipesLoadingMore,
    error: recipesError,
    hasMore: recipesHasMore,
    refresh: refreshRecipes,
    loadMore: loadMoreRecipes,
  } = usePaginatedResource<RecipeItem, Record<string, unknown>>({
    fetchPage: fetchSearchRecipes,
    mode: 'page',
    limit: 12,
    enabled: (!!query || !!categoryId || !!sort) && activeTab === 'recipes',
    resetKeys: [query, categoryId, sort, token],
    getItemId: (recipe) => getRecipeId(recipe) ?? undefined,
  });

  // --- Posts ---
  const fetchSearchPosts = useCallback(
    async (request: { page?: number; limit?: number }) => {
      if (!query) return { data: [], pagination: { hasMore: false } };
      await new Promise((resolve) => setTimeout(resolve, 300));
      const res = await listPosts({ search: query, page: request.page, limit: request.limit }, token);
      return res || { data: [] };
    },
    [query, token]
  );

  const {
    items: postItems,
    loading: postsLoading,
    refreshing: postsRefreshing,
    loadingMore: postsLoadingMore,
    error: postsError,
    hasMore: postsHasMore,
    refresh: refreshPosts,
    loadMore: loadMorePosts,
  } = usePaginatedResource<PostItem, Record<string, unknown>>({
    fetchPage: fetchSearchPosts,
    mode: 'page',
    limit: 10,
    enabled: !!query && activeTab === 'posts',
    resetKeys: [query, token],
    getItemId: (post) => post._id || post.id,
  });

  // --- Users ---
  const fetchSearchUsers = useCallback(
    async (request: { page?: number; limit?: number }) => {
      if (!query) return { data: [], pagination: { hasMore: false } };
      await new Promise((resolve) => setTimeout(resolve, 300));
      const res = await searchUsers(query, token, request.page, request.limit);
      return { data: res }; // Adjust if API returns pagination in future
    },
    [query, token]
  );

  const {
    items: userItems,
    loading: usersLoading,
    refreshing: usersRefreshing,
    loadingMore: usersLoadingMore,
    error: usersError,
    hasMore: usersHasMore,
    refresh: refreshUsers,
    loadMore: loadMoreUsers,
  } = usePaginatedResource<any, Record<string, unknown>>({
    fetchPage: fetchSearchUsers,
    mode: 'page',
    limit: 20,
    enabled: !!query && activeTab === 'users',
    resetKeys: [query, token],
    getItemId: (user) => user._id || user.id,
  });

  const TabButton = ({ id, label }: { id: SearchTab; label: string }) => {
    const isActive = activeTab === id;
    return (
      <TouchableOpacity 
        onPress={() => setActiveTab(id)}
        className="flex-1 items-center justify-center py-3 border-b-2"
        style={{ borderBottomColor: isActive ? '#8670ff' : 'transparent' }}
      >
        <Text className={`font-bold ${isActive ? 'text-[#8670ff]' : 'text-slate-500 dark:text-slate-400'}`}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = (title: string, message: string, Icon: any) => (
    <View className="flex-1 items-center justify-center pt-20 px-6">
      <View className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full items-center justify-center mb-4">
        <Icon size={32} color="#94a3b8" />
      </View>
      <Text className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2 text-center">
        {title}
      </Text>
      <Text className="text-slate-500 dark:text-slate-400 text-center leading-5">
        {message}
      </Text>
    </View>
  );

  const renderUserItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      onPress={() => router.push(`/(main)/users/${item._id || item.id}`)}
      className="flex-row items-center px-4 py-3 border-b border-slate-100 dark:border-slate-800"
    >
      <View className="w-12 h-12 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 mr-3">
        {item.avatar ? (
          <Image source={{ uri: item.avatar }} className="w-full h-full" resizeMode="cover" />
        ) : (
          <View className="w-full h-full items-center justify-center">
            <User size={24} color="#94a3b8" />
          </View>
        )}
      </View>
      <View className="flex-1 justify-center">
        <Text className="text-base font-bold text-slate-900 dark:text-white" numberOfLines={1}>
          {item.name || item.displayName || 'Người dùng'}
        </Text>
        <Text className="text-sm text-slate-500 dark:text-slate-400" numberOfLines={1}>
          {item.username ? `@${item.username}` : (item.bio || 'Chưa có tiểu sử')}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white dark:bg-slate-950">
      {/* Header */}
      <View className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex-col gap-y-3">
        <View className="flex-row items-center gap-x-3">
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} color={isDark ? "#e2e8f0" : "#374151"} />
          </TouchableOpacity>
          <TouchableOpacity 
            className="flex-1 flex-row items-center bg-gray-100 dark:bg-slate-800 rounded-full px-4 h-11 border border-gray-200 dark:border-slate-700"
            onPress={() => router.back()} // Go back to input to change query
          >
            <SearchIcon size={18} color={isDark ? "#94a3b8" : "#6B7280"} />
            <Text className="flex-1 ml-3 text-base text-gray-900 dark:text-slate-100" numberOfLines={1}>
              {query || 'Tìm kiếm...'}
            </Text>
          </TouchableOpacity>
        </View>
        {categoryName && (
          <View className="flex-row items-center self-start bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800 rounded-full px-3 py-1.5 ml-9">
            <Text className="text-sm font-medium text-indigo-700 dark:text-indigo-300 mr-2">
              Danh mục: {categoryName}
            </Text>
            <TouchableOpacity onPress={() => {
              setCategoryId(undefined);
              setCategoryName(undefined);
              router.setParams({ categoryId: '', categoryName: '' });
            }}>
              <X size={14} color={isDark ? "#818cf8" : "#4338ca"} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View className="flex-row border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#020617]">
        <TabButton id="recipes" label="Công thức" />
        <TabButton id="posts" label="Bài viết" />
        <TabButton id="users" label="Người dùng" />
      </View>

      {/* Content */}
      <View className="flex-1">
        {activeTab === 'recipes' && (
          <RecipeMasonryList
            data={recipeItems}
            variant="md"
            loading={recipesLoading}
            refreshing={recipesRefreshing}
            loadingMore={recipesLoadingMore}
            hasMore={recipesHasMore}
            error={recipesError}
            onLoadMore={loadMoreRecipes}
            onRefreshList={refreshRecipes}
            emptyTitle="Không tìm thấy công thức"
            emptyMessage={`Không có công thức nào khớp với "${query}".`}
            EmptyIcon={<Utensils size={40} color="#9CA3AF" />}
            ErrorIcon={<Frown size={40} color="#EF4444" />}
            getItemKey={(item) => getRecipeId(item) || Math.random().toString()}
            gridStyle={{ paddingHorizontal: 12 }}
            contentContainerStyle={{ paddingTop: 12, paddingBottom: 100 }}
            onPressRecipe={(recipe) => {
              const id = getRecipeUrlId(recipe);
              if (id) router.push(`/recipe/${id}`);
            }}
            showsVerticalScrollIndicator={false}
          />
        )}

        {activeTab === 'posts' && (
          <FlatList
            data={postItems}
            keyExtractor={(item, index) => item._id || item.id || index.toString()}
            renderItem={({ item }) => <PostCard post={item} />}
            onEndReached={loadMorePosts}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={postsRefreshing} onRefresh={refreshPosts} tintColor="#8670ff" />}
            contentContainerStyle={{ flexGrow: 1, paddingTop: 10, paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              !postsLoading ? renderEmptyState(
                'Không tìm thấy bài viết',
                `Không có bài viết nào khớp với "${query}".`,
                FileText
              ) : null
            }
            ListFooterComponent={
              postsLoading || postsLoadingMore ? (
                <View className="py-6 items-center">
                  <ActivityIndicator size="small" color="#8670ff" />
                </View>
              ) : null
            }
          />
        )}

        {activeTab === 'users' && (
          <FlatList
            data={userItems}
            keyExtractor={(item, index) => item._id || item.id || index.toString()}
            renderItem={renderUserItem}
            onEndReached={loadMoreUsers}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={usersRefreshing} onRefresh={refreshUsers} tintColor="#8670ff" />}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              !usersLoading ? renderEmptyState(
                'Không tìm thấy người dùng',
                `Không có người dùng nào khớp với "${query}".`,
                User
              ) : null
            }
            ListFooterComponent={
              usersLoading || usersLoadingMore ? (
                <View className="py-6 items-center">
                  <ActivityIndicator size="small" color="#8670ff" />
                </View>
              ) : null
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
