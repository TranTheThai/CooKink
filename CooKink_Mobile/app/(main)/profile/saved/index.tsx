import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Folder } from 'lucide-react-native';
import { useAuth } from '../../../../src/context/AuthContext';
import { useTheme } from '../../../../src/context/ThemeContext';
import { listSaves, type SaveItem, type ListSavesParams } from '../../../../src/services/saves';
import { listCollections, type Collection } from '../../../../src/services/collections';
import usePaginatedResource from '../../../../src/hooks/usePaginatedResource';
import { PaginatedList } from '../../../../src/components/common/PaginatedList';
import RecipeMasonryList from '../../../../src/components/recipe/RecipeMasonryList';
import { getRecipeUrlId } from '../../../../src/services/recipes';

export default function SavedRecipesScreen() {
  const { token, isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [activeTab, setActiveTab] = useState<'all' | 'collections'>('all');
  
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);
  const [collectionsError, setCollectionsError] = useState<string | null>(null);

  const {
    items: saves,
    loading: loadingSaves,
    refreshing: refreshingSaves,
    loadingMore: loadingMoreSaves,
    hasMore: hasMoreSaves,
    error: errorSaves,
    refresh: refreshSaves,
    loadMore: loadMoreSaves,
  } = usePaginatedResource<SaveItem, ListSavesParams>({
    fetchPage: (params) => listSaves(params, token),
    params: { targetType: 'recipe' },
    resetKeys: [token],
  });

  const fetchCollections = useCallback(async () => {
    if (!token || !isAuthenticated) return;
    setLoadingCollections(true);
    setCollectionsError(null);
    try {
      const data = await listCollections({ type: 'recipe' }, token);
      setCollections(data || []);
    } catch (err: any) {
      setCollectionsError(err.message || 'Lỗi tải bộ sưu tập');
    } finally {
      setLoadingCollections(false);
    }
  }, [token, isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'all') {
        refreshSaves();
      } else {
        fetchCollections();
      }
    }, [refreshSaves, fetchCollections, activeTab])
  );

  const renderCollectionItem = ({ item }: { item: Collection }) => {
    return (
      <TouchableOpacity 
        className="bg-white dark:bg-slate-900 p-4 mb-3 rounded-2xl border border-gray-100 dark:border-slate-800 flex-row items-center shadow-sm mx-4"
        onPress={() => router.push(`/profile/collections/${item._id || item.id}`)}
      >
        <View className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-slate-800 items-center justify-center mr-4">
          <Folder size={24} color={isDark ? "#818cf8" : "#6366F1"} fill={item.isDefault ? (isDark ? "#818cf8" : "#6366F1") : "transparent"} />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-gray-800 dark:text-slate-100 mb-1">{item.name}</Text>
          <Text className="text-sm text-gray-500 dark:text-slate-400">{item.itemCount || 0} công thức</Text>
        </View>
        {item.isDefault && (
          <View className="px-2 py-1 bg-gray-100 dark:bg-slate-800 rounded-md">
            <Text className="text-[10px] text-gray-500 dark:text-slate-400 font-bold uppercase">Mặc định</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderGuestEmpty = () => (
    <PaginatedList
      data={[]}
      renderItem={() => null}
      emptyMessage="Vui lòng đăng nhập để xem các công thức đã lưu."
      contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 16 }}
    />
  );

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <Stack.Screen options={{ 
        title: 'Đã lưu & yêu thích',
        headerBackTitle: 'Cá nhân',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: isDark ? '#0f172a' : '#ffffff' },
        headerTintColor: isDark ? '#f1f5f9' : '#111827',
      }} />

      {/* Tabs */}
      <View className="flex-row border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
        <TouchableOpacity 
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'all' ? (isDark ? 'border-indigo-400' : 'border-indigo-600') : 'border-transparent'}`}
          onPress={() => setActiveTab('all')}
        >
          <Text className={`font-medium ${activeTab === 'all' ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : (isDark ? 'text-slate-400' : 'text-gray-500')}`}>Tất cả</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'collections' ? (isDark ? 'border-indigo-400' : 'border-indigo-600') : 'border-transparent'}`}
          onPress={() => setActiveTab('collections')}
        >
          <Text className={`font-medium ${activeTab === 'collections' ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : (isDark ? 'text-slate-400' : 'text-gray-500')}`}>Bộ sưu tập</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-gray-50 dark:bg-slate-950">
        {!isAuthenticated ? (
          renderGuestEmpty()
        ) : activeTab === 'all' ? (
          <RecipeMasonryList
            key="all-saves"
            data={saves}
            variant="auto"
            getRecipe={(item) => item.target}
            getItemKey={(item) => item._id}
            loading={loadingSaves}
            refreshing={refreshingSaves}
            loadingMore={loadingMoreSaves}
            hasMore={hasMoreSaves}
            onRefreshList={refreshSaves}
            onLoadMore={loadMoreSaves}
            error={errorSaves}
            emptyMessage="Bạn chưa lưu công thức nào."
            gridStyle={{ paddingHorizontal: 16 }}
            rowGap={16}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 16 }}
            onPressRecipe={(recipe) => {
              const recipeUrlId = getRecipeUrlId(recipe);
              if (recipeUrlId) router.push(`/recipe/${recipeUrlId}`);
            }}
          />
        ) : (
          <PaginatedList
            key="collections"
            data={collections}
            renderItem={renderCollectionItem}
            loading={loadingCollections}
            refreshing={loadingCollections}
            onRefresh={fetchCollections}
            error={collectionsError}
            emptyMessage="Chưa có bộ sưu tập nào."
            contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 16 }}
          />
        )}
      </View>
    </View>
  );
}
