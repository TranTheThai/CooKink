import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ScrollView, 
  ActivityIndicator, Image, Alert, KeyboardAvoidingView, Platform 
} from 'react-native';
import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, X, Utensils } from 'lucide-react-native';
import { useAuth } from '../../../../src/context/AuthContext';
import { useTheme } from '../../../../src/context/ThemeContext';
import { getPostById, updatePost } from '../../../../src/services/posts';
import RecipePickerModal from '../../../../src/components/post/RecipePickerModal';
import { RecipeItem } from '../../../../src/services/recipes';
import RecipeImage from '../../../../src/components/recipe/RecipeImage';
import { cloudinaryPresets } from '../../../../src/utils/cloudinary';
import { getRecipeImage } from '../../../../src/utils/recipeFormat';

export default function EditPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token, user } = useAuth();
  const { isDark } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [content, setContent] = useState('');
  const [selectedRecipes, setSelectedRecipes] = useState<RecipeItem[]>([]);
  const [isRecipePickerVisible, setIsRecipePickerVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id || !token) return;
    
    let isMounted = true;
    const fetchPost = async () => {
      setIsLoading(true);
      const post = await getPostById(id, token);
      if (isMounted && post) {
        // Verify author
        const postAuthor = post.author || post.authorId;
        const isAuthor = user && (user.id === postAuthor?._id || user._id === postAuthor?._id || user.id === postAuthor?.id);
        if (!isAuthor) {
          Alert.alert('Lỗi', 'Bạn không có quyền chỉnh sửa bài viết này.');
          if (router.canGoBack()) router.back();
          else router.replace('/(main)');
          return;
        }

        setContent(post.content || '');

        // Map attached recipes properly for RecipeItem
        const recipes = (post.recipeIds || []).map(r => typeof r === 'object' ? r : { _id: r, id: r } as RecipeItem);
        setSelectedRecipes(recipes as RecipeItem[]);
      }
      if (isMounted) setIsLoading(false);
    };

    fetchPost();

    return () => {
      isMounted = false;
    };
  }, [id, token, user]);

  // Kick out guests immediately
  if (!token) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ title: 'Chỉnh sửa bài viết' }} />
        <Text className="text-slate-500 mb-4">Vui lòng đăng nhập để thao tác</Text>
        <TouchableOpacity 
          className="bg-[#8670ff] px-6 py-2 rounded-full"
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text className="text-white font-bold">Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleAttachRecipe = () => {
    setIsRecipePickerVisible(true);
  };

  const removeRecipe = (idToRemove: string) => {
    setSelectedRecipes(prev => prev.filter(r => (r._id || r.id) !== idToRemove));
  };

  const handleSubmit = async () => {
    const currentRecipeIds = selectedRecipes.map(r => r._id || r.id).filter(Boolean) as string[];
    
    if (!content.trim() && currentRecipeIds.length === 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập nội dung hoặc đính kèm công thức.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updatedPost = await updatePost(id as string, {
        content: content.trim(),
        recipeIds: currentRecipeIds,
        visibility: 'public'
      }, token);

      if (updatedPost) {
        // Success
        Alert.alert('Thành công', 'Cập nhật bài viết thành công!', [
          {
            text: 'OK',
            onPress: () => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(main)');
              }
            }
          }
        ]);
      } else {
        Alert.alert('Lỗi', 'Cập nhật thất bại. Vui lòng thử lại.');
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Có lỗi xảy ra khi cập nhật');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = (content.trim().length > 0 || selectedRecipes.length > 0) && !isSubmitting;

  if (isLoading) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color="#8670ff" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-white dark:bg-slate-950"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen 
        options={{
          title: 'Chỉnh sửa bài viết',
          headerShown: true,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: isDark ? '#020617' : '#ffffff' },
          headerTintColor: isDark ? '#ffffff' : '#0f172a',
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4" disabled={isSubmitting}>
              <ChevronLeft size={24} color={isDark ? '#ffffff' : '#0f172a'} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity 
              onPress={handleSubmit} 
              disabled={!canSubmit}
              className={`px-4 py-1.5 rounded-full ${canSubmit ? 'bg-[#8670ff]' : 'bg-slate-200 dark:bg-slate-800'}`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text className={`font-bold ${canSubmit ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`}>Lưu</Text>
              )}
            </TouchableOpacity>
          ),
        }} 
      />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* User Info Row */}
        <View className="flex-row items-center px-5 py-4">
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800" />
          ) : (
            <View className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center">
              <Text className="text-base font-bold text-slate-500 dark:text-slate-300">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          )}
          <View className="ml-3">
            <Text className="text-base font-bold text-slate-900 dark:text-white">{user?.name || 'Người dùng'}</Text>
            <View className="flex-row items-center mt-0.5">
              <View className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs border border-slate-200 dark:border-slate-700">
                <Text className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">Công khai</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Text Input */}
        <TextInput
          className="px-5 text-base text-slate-900 dark:text-slate-100 min-h-[120px] pb-4"
          placeholder="Bạn đang nghĩ gì?"
          placeholderTextColor={isDark ? "#475569" : "#94a3b8"}
          multiline
          textAlignVertical="top"
          value={content}
          onChangeText={setContent}
          editable={!isSubmitting}
        />

        {/* Selected Recipes Grid */}
        {selectedRecipes.length > 0 && (
          <View className="px-5 pb-4 flex-col gap-2">
            {selectedRecipes.map((recipe, index) => (
              <View key={recipe._id || recipe.id || index} className="flex-row items-center p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 relative">
                <RecipeImage
                  sourceUri={getRecipeImage(recipe)}
                  transform={cloudinaryPresets.thumb}
                  className="w-12 h-12 rounded-lg bg-slate-200 dark:bg-slate-800" 
                  resizeMode="cover" 
                />
                <View className="flex-1 ml-3 mr-6">
                  <Text className="text-[14px] font-bold text-slate-900 dark:text-slate-100" numberOfLines={1}>
                    {recipe.title || 'Công thức'}
                  </Text>
                  <Text className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5" numberOfLines={1}>
                    Đính kèm công thức
                  </Text>
                </View>
                <TouchableOpacity 
                  className="absolute top-2 right-2 w-6 h-6 bg-slate-200 dark:bg-slate-700 rounded-full items-center justify-center"
                  onPress={() => removeRecipe((recipe._id || recipe.id) as string)}
                  disabled={isSubmitting}
                >
                  <X size={14} color={isDark ? "#cbd5e1" : "#475569"} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Toolbar / Actions */}
      <View className="flex-row items-center justify-around px-2 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#020617]">
        <TouchableOpacity 
          className="flex-row items-center py-2 px-4 rounded-full bg-slate-50 dark:bg-slate-900"
          onPress={handleAttachRecipe}
          disabled={isSubmitting || selectedRecipes.length >= 3}
        >
          <Utensils size={20} color={selectedRecipes.length >= 3 ? (isDark ? "#475569" : "#cbd5e1") : "#f59e0b"} />
          <Text className={`ml-2 font-medium ${selectedRecipes.length >= 3 ? 'text-slate-400 dark:text-slate-600' : 'text-slate-700 dark:text-slate-300'}`}>Công thức</Text>
        </TouchableOpacity>
      </View>

      {/* Recipe Picker Modal */}
      {isRecipePickerVisible && (
        <RecipePickerModal
          visible={isRecipePickerVisible}
          onClose={() => setIsRecipePickerVisible(false)}
          onSelect={(ids, recipes) => {
            setSelectedRecipes(recipes);
          }}
          initialSelectedIds={selectedRecipes.map(r => r._id || r.id).filter(Boolean) as string[]}
          maxSelect={3}
        />
      )}
    </KeyboardAvoidingView>
  );
}
