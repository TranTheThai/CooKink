import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../../src/context/AuthContext';
import { useTheme } from '../../../../src/context/ThemeContext';
import { getCollection, listCollectionItems, type Collection, type CollectionItem, type ListCollectionItemsParams } from '../../../../src/services/collections';
import usePaginatedResource from '../../../../src/hooks/usePaginatedResource';
import RecipeMasonryList from '../../../../src/components/recipe/RecipeMasonryList';
import { getRecipeUrlId } from '../../../../src/services/recipes';

export default function CollectionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [collection, setCollection] = useState<Collection | null>(null);
  const [loadingHeader, setLoadingHeader] = useState(true);

  // Fetch Collection Details for Header
  useEffect(() => {
    if (!id || !token) return;
    let isMounted = true;
    
    const fetchHeader = async () => {
      try {
        const data = await getCollection(id, token);
        if (isMounted) setCollection(data);
      } catch {
      } finally {
        if (isMounted) setLoadingHeader(false);
      }
    };
    
    fetchHeader();
    return () => { isMounted = false; };
  }, [id, token]);

  const {
    items,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
  } = usePaginatedResource<CollectionItem, ListCollectionItemsParams>({
    fetchPage: (params) => listCollectionItems(id!, params, token),
    params: {},
    resetKeys: [id, token],
  });

  if (!isAuthenticated) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-slate-950 items-center justify-center">
        <Stack.Screen options={{ 
          title: 'Bộ sưu tập',
          headerStyle: { backgroundColor: isDark ? '#0f172a' : '#ffffff' },
          headerTintColor: isDark ? '#f1f5f9' : '#111827',
        }} />
        <Text className="text-gray-500 dark:text-slate-400">Vui lòng đăng nhập.</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <Stack.Screen options={{ 
        title: collection ? collection.name : 'Bộ sưu tập',
        headerBackTitle: 'Trở lại',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: isDark ? '#0f172a' : '#ffffff' },
        headerTintColor: isDark ? '#f1f5f9' : '#111827',
      }} />

      <View className="flex-1 bg-gray-50 dark:bg-slate-950">
        {loadingHeader ? (
          <View className="py-10 items-center justify-center">
            <ActivityIndicator size="small" color="#6366F1" />
          </View>
        ) : (
          <RecipeMasonryList
            data={items}
            variant="auto"
            getRecipe={(item) => item.target}
            getItemKey={(item) => item._id || item.id}
            loading={loading && items.length === 0}
            refreshing={refreshing}
            loadingMore={loadingMore}
            hasMore={hasMore}
            onRefreshList={refresh}
            onLoadMore={loadMore}
            error={error}
            emptyMessage="Bộ sưu tập này chưa có công thức nào."
            gridStyle={{ paddingHorizontal: 16 }}
            rowGap={16}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 16 }}
            onPressRecipe={(recipe) => {
              const recipeUrlId = getRecipeUrlId(recipe);
              if (recipeUrlId) router.push(`/recipe/${recipeUrlId}`);
            }}
            ListHeaderComponent={
              collection?.description ? (
                <View className="px-5 mb-4">
                  <Text className="text-gray-600 dark:text-slate-400 text-sm">{collection.description}</Text>
                </View>
              ) : null
            }
          />
        )}
      </View>
    </View>
  );
}
