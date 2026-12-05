import React, { useCallback, useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../src/context/AuthContext';
import { listRecipes, getRecipeId, getRecipeUrlId, type RecipeItem } from '../../src/services/recipes';
import usePaginatedResource from '../../src/hooks/usePaginatedResource';
import RecipeMasonryList from '../../src/components/recipe/RecipeMasonryList';
import { ChefHat, AlertCircle, Search as SearchIcon, FileText } from 'lucide-react-native';
import { useRouter, useNavigation } from 'expo-router';
import { listPosts, type PostItem } from '../../src/services/posts';
import PostCard from '../../src/components/post/PostCard';
import CreatePostHeader from '../../src/components/post/CreatePostHeader';

import AppHeader, { type HomeTab } from '../../src/components/layout/AppHeader';
import { viewHistoryService } from '../../src/services/viewHistory';
import RecipeCard from '../../src/components/recipe/RecipeCard';
import HomeCategorySection from '../../src/components/home/HomeCategorySection';
import HomeRecipeCarousel from '../../src/components/home/HomeRecipeCarousel';

export default function HomeFeed() {
  const { token, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<HomeTab>('delicious');
  const [viewHistoryRecipes, setViewHistoryRecipes] = useState<RecipeItem[]>([]);

  const fetchCommunityRecipePage = useCallback(
    async (request: { page?: number; limit?: number }) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return listRecipes({ page: request.page, limit: request.limit }, token);
    },
    [token]
  );

  const {
    items,
    loading,
    refreshing,
    loadingMore,
    error,
    hasMore,
    refresh,
    loadMore,
  } = usePaginatedResource<RecipeItem, Record<string, unknown>>({
    fetchPage: fetchCommunityRecipePage,
    mode: 'page',
    limit: 10,
    enabled: !authLoading && activeTab !== 'explore',
    resetKeys: [token],
    getItemId: (recipe) => getRecipeId(recipe) ?? undefined,
  });

  const fetchPostsPage = useCallback(
    async (request: { page?: number; limit?: number }) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const res = await listPosts({ page: request.page, limit: request.limit }, token);
      return res || { data: [] };
    },
    [token]
  );

  const {
    items: postItems,
    loading: postsLoading,
    refreshing: postsRefreshing,
    loadingMore: postsLoadingMore,
    hasMore: postsHasMore,
    refresh: refreshPosts,
    loadMore: loadMorePosts,
  } = usePaginatedResource<PostItem, Record<string, unknown>>({
    fetchPage: fetchPostsPage,
    mode: 'page',
    limit: 10,
    enabled: !authLoading && activeTab === 'explore',
    resetKeys: [token],
    getItemId: (post) => post._id || post.id,
  });

  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'explore') {
        if (postItems.length === 0 && !postsLoading) {
          refreshPosts();
        }
      } else {
        if (items.length === 0 && !loading) {
          refresh();
        }
        if (token) {
          viewHistoryService.getViewHistory('recipe', 10, token).then(response => {
            const items = response.data?.items || [];
            const targets = items.map(item => item.target).filter(Boolean) as RecipeItem[];
            setViewHistoryRecipes(targets);
          }).catch(() => {
            // silent fail
          });
        } else {
          setViewHistoryRecipes([]);
        }
      }
    }, [activeTab, refreshPosts, refresh, postItems.length, items.length, postsLoading, loading, token])
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', (e) => {
      // Trigger a refresh when the home tab icon is pressed again
      if (activeTab === 'explore') {
        refreshPosts();
      } else {
        refresh();
      }
    });

    return unsubscribe;
  }, [navigation, activeTab, refreshPosts, refresh]);

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <AppHeader 
        variant="homeHero" 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
      />

      {activeTab === 'explore' ? (
        <FlatList
          data={postItems}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          renderItem={({ item }) => <PostCard post={item} />}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={postsRefreshing} onRefresh={refreshPosts} tintColor="#8670ff" />
          }
          onEndReached={loadMorePosts}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={<CreatePostHeader />}
          ListFooterComponent={
            postsLoadingMore ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#8670ff" />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !postsLoading ? (
              <View className="flex-1 justify-center items-center px-6 py-20">
                <View className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mb-4">
                  <FileText size={36} color="#8670ff" />
                </View>
                <Text className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">Chưa có bài viết</Text>
                <Text className="text-slate-500 dark:text-slate-400 text-center">Các bài viết mới từ cộng đồng sẽ xuất hiện tại đây.</Text>
              </View>
            ) : (
              <View className="py-20 items-center">
                <ActivityIndicator size="large" color="#8670ff" />
              </View>
            )
          }
        />
      ) : (
        <RecipeMasonryList
          data={items}
          variant="md"
          loading={loading}
          refreshing={refreshing}
          loadingMore={loadingMore}
          hasMore={hasMore}
          error={error}
          onLoadMore={loadMore}
          onRefreshList={refresh}
          emptyTitle="Chưa có công thức"
          emptyMessage="Các món ngon từ cộng đồng sẽ xuất hiện tại đây."
          EmptyIcon={<ChefHat size={40} color="#7C5CFF" />}
          ErrorIcon={<AlertCircle size={40} color="#EF4444" />}
          getItemKey={(item) => getRecipeId(item)}
          gridStyle={{ paddingHorizontal: 12 }}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 100 }}
          onPressRecipe={(recipe) => {
            const id = getRecipeUrlId(recipe);
            if (id) router.push(`/recipe/${id}`);
          }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              <HomeCategorySection />
              
              <HomeRecipeCarousel
                title="Đề xuất"
                sort="recommended"
                onPressViewAll={() => router.push({ pathname: '/search', params: { sort: 'recommended' } })}
              />

              <HomeRecipeCarousel
                title="Vừa lên Sóng"
                sort="latest"
                onPressViewAll={() => router.push({ pathname: '/search', params: { sort: 'latest' } })}
              />
              
              <HomeRecipeCarousel
                title="Vừa truy cập"
                data={viewHistoryRecipes}
                loading={loading}
              />
            </View>
          }
        />
      )}
    </View>
  );
}
