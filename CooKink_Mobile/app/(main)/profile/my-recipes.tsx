import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import {
  listRecipes,
  getRecipeUrlId,
  type RecipeItem,
  type ListRecipesParams,
} from '../../../src/services/recipes';
import usePaginatedResource from '../../../src/hooks/usePaginatedResource';
import RecipeMasonryList from '../../../src/components/recipe/RecipeMasonryList';

export default function MyRecipesScreen() {
  const { token } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'private' | 'public'>('private');

  const {
    items: recipes,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
  } = usePaginatedResource<RecipeItem, ListRecipesParams>({
    fetchPage: (params) => listRecipes(params, token),
    params: { owner: 'me', status: activeTab },
    resetKeys: [activeTab, token],
  });

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <Stack.Screen
        options={{
          title: 'Công thức của tôi',
          headerBackTitle: 'Cá nhân',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: isDark ? '#0f172a' : '#ffffff' },
          headerTintColor: isDark ? '#f1f5f9' : '#111827',
        }}
      />

      {/* Tabs */}
      <View className="flex-row border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
        <TouchableOpacity
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'private' ? (isDark ? 'border-indigo-400' : 'border-indigo-600') : 'border-transparent'}`}
          onPress={() => setActiveTab('private')}
        >
          <Text
            className={`font-medium ${activeTab === 'private' ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : isDark ? 'text-slate-400' : 'text-gray-500'}`}
          >
            Bản nháp
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-3 items-center border-b-2 ${activeTab === 'public' ? (isDark ? 'border-indigo-400' : 'border-indigo-600') : 'border-transparent'}`}
          onPress={() => setActiveTab('public')}
        >
          <Text
            className={`font-medium ${activeTab === 'public' ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : isDark ? 'text-slate-400' : 'text-gray-500'}`}
          >
            Đã đăng
          </Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-gray-50 dark:bg-slate-950">
        <RecipeMasonryList
          key={activeTab} // Force remount on tab change if needed for grid layout key
          data={recipes}
          variant="auto"
          getItemKey={(item) => item._id || item.id}
          loading={loading}
          refreshing={refreshing}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onRefreshList={refresh}
          onLoadMore={loadMore}
          error={error}
          emptyMessage={
            activeTab === 'private' ? 'Bạn chưa có bản nháp nào.' : 'Bạn chưa đăng công thức nào.'
          }
          gridStyle={{ paddingHorizontal: 16 }}
          rowGap={16}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 16 }}
          onPressRecipe={(recipe) => {
            const recipeUrlId = getRecipeUrlId(recipe);
            if (recipeUrlId) router.push(`/recipe/${recipeUrlId}`);
          }}
          renderOverlay={(item) => {
            const isDraft = !item.isPublic;
            if (isDraft) {
              return (
                <View className="absolute top-2 left-2 flex-row items-center gap-x-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 z-10 shadow-sm">
                  <Lock size={14} color={isDark ? '#f1f5f9' : '#1f2937'} />
                  <Text className="text-gray-800 dark:text-slate-100 text-[12px] font-bold">
                    Món nháp
                  </Text>
                </View>
              );
            }

            return (
              <View className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-green-500 z-10 shadow-sm">
                <Text className="text-white text-[9px] font-bold uppercase">Đã đăng</Text>
              </View>
            );
          }}
        />
      </View>
    </View>
  );
}
