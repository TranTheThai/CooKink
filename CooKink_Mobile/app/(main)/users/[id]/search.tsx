import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, Keyboard, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { ChevronLeft, Search as SearchIcon, X, Folder } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../../src/context/ThemeContext';
import { useAuth } from '../../../../src/context/AuthContext';
import { listRecipes, type RecipeItem, getRecipeUrlId } from '../../../../src/services/recipes';
import { listPosts, type PostItem } from '../../../../src/services/posts';
import { listUserPublicCollections, type Collection } from '../../../../src/services/collections';
import { PaginatedList } from '../../../../src/components/common/PaginatedList';
import RecipeMasonryList from '../../../../src/components/recipe/RecipeMasonryList';
import PostCard from '../../../../src/components/post/PostCard';

type TabType = 'recipes' | 'posts' | 'collections';

export default function UserProfileSearchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDark } = useTheme();
  const { token } = useAuth();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<TabType>('recipes');
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  
  // Timeout ref for debounce
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // States for Recipes
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [recipesPage, setRecipesPage] = useState(1);
  const [recipesLoading, setRecipesLoading] = useState(false);
  const [recipesLoadingMore, setRecipesLoadingMore] = useState(false);
  const [recipesHasMore, setRecipesHasMore] = useState(false);
  const [recipesFetchedForKeyword, setRecipesFetchedForKeyword] = useState<string | null>(null);

  // States for Posts
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [postsPage, setPostsPage] = useState(1);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);
  const [postsHasMore, setPostsHasMore] = useState(false);
  const [postsFetchedForKeyword, setPostsFetchedForKeyword] = useState<string | null>(null);

  // States for Collections
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionsPage, setCollectionsPage] = useState(1);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [collectionsLoadingMore, setCollectionsLoadingMore] = useState(false);
  const [collectionsHasMore, setCollectionsHasMore] = useState(false);
  const [collectionsFetchedForKeyword, setCollectionsFetchedForKeyword] = useState<string | null>(null);

  // Debounce effect
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    
    // Only search if length >= 2 or empty
    if (keyword.length >= 2 || keyword === '') {
      timerRef.current = setTimeout(() => {
        setDebouncedKeyword(keyword.trim());
      }, 500);
    }
    
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [keyword]);

  // Fetch logic for Recipes
  const fetchRecipes = useCallback(async (page: number, isLoadMore: boolean, search: string) => {
    if (!id) return;
    if (isLoadMore) setRecipesLoadingMore(true);
    else setRecipesLoading(true);

    try {
      const res = await listRecipes({ author: id, search, limit: 10, page });
      let newItems: RecipeItem[] = [];
      let hasMoreData = false;

      if (res && typeof res === 'object' && 'data' in res) {
        newItems = (res as any).data;
        hasMoreData = (res as any).pagination?.hasMore || false;
      } else if (Array.isArray(res)) {
        newItems = res;
        hasMoreData = (res as any[]).length === 10;
      }

      setRecipes(prev => isLoadMore ? [...prev, ...newItems] : newItems);
      setRecipesHasMore(hasMoreData);
      setRecipesPage(page);
      setRecipesFetchedForKeyword(search);
    } catch (err) {
      console.error('Error fetching recipes:', err);
    } finally {
      if (isLoadMore) setRecipesLoadingMore(false);
      else setRecipesLoading(false);
    }
  }, [id]);

  // Fetch logic for Posts
  const fetchPosts = useCallback(async (page: number, isLoadMore: boolean, search: string) => {
    if (!id) return;
    if (isLoadMore) setPostsLoadingMore(true);
    else setPostsLoading(true);

    try {
      const res = await listPosts({ author: id, search, limit: 10, page });
      let newItems: PostItem[] = [];
      let hasMoreData = false;

      if (res && typeof res === 'object' && 'data' in res) {
        newItems = (res as any).data;
        hasMoreData = (res as any).pagination?.hasMore || false;
      } else if (Array.isArray(res)) {
        newItems = res;
        hasMoreData = (res as any[]).length === 10;
      }

      setPosts(prev => isLoadMore ? [...prev, ...newItems] : newItems);
      setPostsHasMore(hasMoreData);
      setPostsPage(page);
      setPostsFetchedForKeyword(search);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      if (isLoadMore) setPostsLoadingMore(false);
      else setPostsLoading(false);
    }
  }, [id]);

  // Fetch logic for Collections
  const fetchCollections = useCallback(async (page: number, isLoadMore: boolean, search: string) => {
    if (!id) return;
    if (isLoadMore) setCollectionsLoadingMore(true);
    else setCollectionsLoading(true);

    try {
      const res = await listUserPublicCollections(id, { search, limit: 10, page }, token);
      const newItems = res?.data || [];
      const hasMoreData = res?.pagination?.hasMore || false;

      setCollections(prev => isLoadMore ? [...prev, ...newItems] : newItems);
      setCollectionsHasMore(hasMoreData);
      setCollectionsPage(page);
      setCollectionsFetchedForKeyword(search);
    } catch (err) {
      console.error('Error fetching collections:', err);
    } finally {
      if (isLoadMore) setCollectionsLoadingMore(false);
      else setCollectionsLoading(false);
    }
  }, [id, token]);

  // Trigger fetch when tab or debouncedKeyword changes
  useEffect(() => {
    if (debouncedKeyword === '') {
      // Clear all states if empty
      setRecipes([]);
      setPosts([]);
      setCollections([]);
      setRecipesFetchedForKeyword(null);
      setPostsFetchedForKeyword(null);
      setCollectionsFetchedForKeyword(null);
      return;
    }

    if (activeTab === 'recipes' && recipesFetchedForKeyword !== debouncedKeyword) {
      fetchRecipes(1, false, debouncedKeyword);
    } else if (activeTab === 'posts' && postsFetchedForKeyword !== debouncedKeyword) {
      fetchPosts(1, false, debouncedKeyword);
    } else if (activeTab === 'collections' && collectionsFetchedForKeyword !== debouncedKeyword) {
      fetchCollections(1, false, debouncedKeyword);
    }
  }, [activeTab, debouncedKeyword, fetchRecipes, fetchPosts, fetchCollections, recipesFetchedForKeyword, postsFetchedForKeyword, collectionsFetchedForKeyword]);

  // Render Helpers
  const renderEmptyState = () => {
    if (!debouncedKeyword) {
      return (
        <View className="flex-1 items-center justify-center p-6 mt-10">
          <SearchIcon size={48} color={isDark ? '#334155' : '#cbd5e1'} />
          <Text className="text-slate-500 dark:text-slate-400 mt-4 text-center">
            Tìm kiếm món ăn, bài viết hoặc bộ sưu tập của người dùng này.
          </Text>
        </View>
      );
    }

    const message = activeTab === 'recipes' 
      ? 'Không tìm thấy món ăn phù hợp.' 
      : activeTab === 'posts' 
        ? 'Không tìm thấy bài viết phù hợp.' 
        : 'Không tìm thấy bộ sưu tập công khai phù hợp.';

    return (
      <View className="flex-1 items-center justify-center p-6 mt-10">
        <SearchIcon size={48} color={isDark ? '#334155' : '#cbd5e1'} />
        <Text className="text-slate-500 dark:text-slate-400 mt-4 text-center">
          {message}
        </Text>
      </View>
    );
  };

  const renderCollectionItem = ({ item }: { item: Collection }) => (
    <TouchableOpacity 
      className="bg-white dark:bg-slate-900 p-4 mb-3 rounded-2xl border border-slate-100 dark:border-slate-800 flex-row items-center mx-4"
      onPress={() => router.push(`/profile/collections/${item._id || item.id}`)}
    >
      <View className="w-12 h-12 rounded-xl bg-[#8670ff]/10 items-center justify-center mr-4">
        <Folder size={24} color="#8670ff" />
      </View>
      <View className="flex-1">
        <Text className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">{item.name}</Text>
        <Text className="text-sm text-slate-500 dark:text-slate-400">{item.itemCount || 0} mục</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <Stack.Screen 
        options={{
          headerShown: false,
        }} 
      />

      {/* Header Search Bar */}
      <View 
        className="flex-row items-center px-4 pb-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950"
        style={{ paddingTop: insets.top + 10 }}
      >
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={isDark ? '#ffffff' : '#0f172a'} />
        </TouchableOpacity>
        <View className="flex-1 flex-row items-center bg-slate-100 dark:bg-slate-800 rounded-full px-4 h-11">
          <SearchIcon size={18} color={isDark ? '#94a3b8' : '#64748b'} />
          <TextInput
            className="flex-1 h-full ml-2 text-[15px] text-slate-900 dark:text-white"
            placeholder="Tìm kiếm..."
            placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
            value={keyword}
            onChangeText={setKeyword}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          {keyword.length > 0 && (
            <TouchableOpacity onPress={() => setKeyword('')} className="p-1">
              <X size={16} color={isDark ? '#94a3b8' : '#64748b'} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View className="flex-row border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950">
        <TouchableOpacity 
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'recipes' ? 'border-[#8670ff]' : 'border-transparent'}`}
          onPress={() => setActiveTab('recipes')}
        >
          <Text className={`font-medium ${activeTab === 'recipes' ? 'text-[#8670ff]' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>Món ăn</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'posts' ? 'border-[#8670ff]' : 'border-transparent'}`}
          onPress={() => setActiveTab('posts')}
        >
          <Text className={`font-medium ${activeTab === 'posts' ? 'text-[#8670ff]' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>Bài viết</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'collections' ? 'border-[#8670ff]' : 'border-transparent'}`}
          onPress={() => setActiveTab('collections')}
        >
          <Text className={`font-medium ${activeTab === 'collections' ? 'text-[#8670ff]' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>Bộ sưu tập</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View className="flex-1 bg-slate-50 dark:bg-slate-950 pt-3">
        {activeTab === 'recipes' && (
          <RecipeMasonryList
            data={recipes}
            getItemKey={(item) => item._id || item.id || ''}
            loading={recipesLoading}
            loadingMore={recipesLoadingMore}
            hasMore={recipesHasMore}
            onLoadMore={() => recipesHasMore && !recipesLoadingMore && fetchRecipes(recipesPage + 1, true, debouncedKeyword)}
            onRefreshList={() => fetchRecipes(1, false, debouncedKeyword)}
            ListEmptyComponent={renderEmptyState()}
            gridStyle={{ paddingHorizontal: 16 }}
            rowGap={16}
            onPressRecipe={(recipe) => {
              const recipeUrlId = getRecipeUrlId(recipe);
              if (recipeUrlId) router.push(`/recipe/${recipeUrlId}`);
            }}
          />
        )}

        {activeTab === 'posts' && (
          <PaginatedList
            data={posts}
            keyExtractor={(item: any) => item._id || item.id}
            loading={postsLoading}
            loadingMore={postsLoadingMore}
            hasMore={postsHasMore}
            onLoadMore={() => postsHasMore && !postsLoadingMore && fetchPosts(postsPage + 1, true, debouncedKeyword)}
            onRefreshList={() => fetchPosts(1, false, debouncedKeyword)}
            ListEmptyComponent={renderEmptyState()}
            renderItem={({ item }) => <PostCard post={item as any} />}
            contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          />
        )}

        {activeTab === 'collections' && (
          <PaginatedList
            data={collections}
            keyExtractor={(item: any) => item._id || item.id || item.name}
            loading={collectionsLoading}
            loadingMore={collectionsLoadingMore}
            hasMore={collectionsHasMore}
            onLoadMore={() => collectionsHasMore && !collectionsLoadingMore && fetchCollections(collectionsPage + 1, true, debouncedKeyword)}
            onRefreshList={() => fetchCollections(1, false, debouncedKeyword)}
            ListEmptyComponent={renderEmptyState()}
            renderItem={renderCollectionItem}
            contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          />
        )}
      </View>
    </View>
  );
}
