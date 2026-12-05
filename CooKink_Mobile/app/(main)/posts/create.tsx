import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, 
  Image, Alert, KeyboardAvoidingView, Platform, Modal, Pressable
} from 'react-native';
import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, X, Utensils, Globe, Users, Lock, ChevronDown, Check } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { createPost } from '../../../src/services/posts';
import RecipePickerModal from '../../../src/components/post/RecipePickerModal';
import { RecipeItem } from '../../../src/services/recipes';
import Button from '../../../src/components/ui/Button';
import RecipeImage from '../../../src/components/recipe/RecipeImage';
import { cloudinaryPresets } from '../../../src/utils/cloudinary';
import { getRecipeImage } from '../../../src/utils/recipeFormat';

export default function CreatePostScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { token, user } = useAuth();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [content, setContent] = useState('');
  const [selectedRecipes, setSelectedRecipes] = useState<RecipeItem[]>([]);
  const [isRecipePickerVisible, setIsRecipePickerVisible] = useState(params.openRecipePicker === 'true');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isVisibilityModalVisible, setVisibilityModalVisible] = useState(false);
  const [visibility, setVisibility] = useState<'public' | 'friends' | 'private'>('public');

  const VISIBILITY_OPTIONS = [
    { value: 'public', label: 'Công khai', description: 'Mọi người có thể xem', icon: Globe },
    { value: 'friends', label: 'Bạn bè', description: 'Chỉ bạn bè mới có thể xem', icon: Users },
    { value: 'private', label: 'Riêng tư', description: 'Chỉ mình bạn xem được', icon: Lock },
  ] as const;

  const selectedVisibility = VISIBILITY_OPTIONS.find(o => o.value === visibility)!;

  // Kick out guests immediately
  if (!token) {
    // Optionally alert
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ title: 'Tạo bài viết' }} />
        <Text className="text-slate-500 mb-4">Vui lòng đăng nhập để tạo bài viết</Text>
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
      const newPost = await createPost({
        content: content.trim(),
        recipeIds: currentRecipeIds,
        visibility: visibility
      }, token);

      if (newPost) {
        // Success
        Alert.alert('Thành công', 'Đăng bài viết thành công!', [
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
        Alert.alert('Lỗi', 'Đăng bài thất bại. Vui lòng thử lại.');
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Có lỗi xảy ra khi đăng bài');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = (content.trim().length > 0 || selectedRecipes.length > 0) && !isSubmitting;

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-white dark:bg-slate-950"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Custom Header */}
      <View 
        className="flex-row items-center justify-between px-2 pb-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950" 
        style={{ paddingTop: Math.max(insets.top, 16) }}
      >
        <View className="flex-row items-center">
          <Pressable 
            onPress={() => router.back()} 
            disabled={isSubmitting}
            className="p-2 mr-1 active:bg-slate-100 dark:active:bg-slate-800 rounded-full"
          >
            <ChevronLeft size={24} color={isDark ? '#ffffff' : '#0f172a'} />
          </Pressable>
          <Text className="text-xl font-bold text-slate-900 dark:text-white">Tạo bài viết</Text>
        </View>
        <View className="pr-2 shrink-0">
          <Button 
            title="Đăng"
            variant="primary"
            size="sm"
            onPress={handleSubmit}
            disabled={!canSubmit}
            loading={isSubmitting}
          />
        </View>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* User Info Row */}
        <View className="flex-row items-center px-5 py-4">
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800" />
          ) : (
            <View className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center">
              <Text className="text-lg font-bold text-slate-500 dark:text-slate-300">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          )}
          <View className="ml-3 flex-1">
            <Text className="text-base font-bold text-slate-900 dark:text-white">{user?.name || 'Người dùng'}</Text>
            <TouchableOpacity 
              onPress={() => setVisibilityModalVisible(true)}
              className="flex-row items-center mt-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md self-start border border-slate-200 dark:border-slate-700"
            >
              <selectedVisibility.icon size={12} color={isDark ? '#cbd5e1' : '#475569'} />
              <Text className="text-[12px] text-slate-700 dark:text-slate-300 font-bold ml-1.5 mr-1">{selectedVisibility.label}</Text>
              <ChevronDown size={14} color={isDark ? '#cbd5e1' : '#475569'} />
            </TouchableOpacity>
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

        {/* Recipe Action Button directly below input */}
        <View className="px-5 mb-4 items-start">
          <TouchableOpacity 
            className={`flex-row items-center py-2.5 px-4 rounded-xl border ${selectedRecipes.length > 0 ? 'border-[#8670ff] bg-[#f5f3ff] dark:bg-[#3730a3]/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'}`}
            onPress={handleAttachRecipe}
            disabled={isSubmitting || selectedRecipes.length >= 3}
          >
            <Utensils size={18} color={selectedRecipes.length > 0 ? "#8670ff" : (isDark ? "#94a3b8" : "#64748b")} />
            <Text className={`ml-2 font-bold ${selectedRecipes.length > 0 ? 'text-[#8670ff] dark:text-[#818cf8]' : 'text-slate-600 dark:text-slate-400'}`}>Gắn công thức</Text>
          </TouchableOpacity>
        </View>

        {/* Selected Recipes Grid */}
        {selectedRecipes.length > 0 && (
          <View className="px-5 pb-4 flex-col gap-3">
            {selectedRecipes.map((recipe, index) => {
              const image = getRecipeImage(recipe) || (recipe as any).image;
              const title = recipe.title || recipe.name || 'Công thức';
              return (
                <View key={recipe._id || recipe.id || index} className="flex-row bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-gray-100 dark:border-slate-800 shadow-sm relative pr-10">
                  {/* Left: Image */}
                  <View className="w-[80px] h-[80px] bg-gray-100 dark:bg-slate-800 relative">
                    <RecipeImage
                      sourceUri={image}
                      transform={cloudinaryPresets.card}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  </View>
                  {/* Right: Info */}
                  <View className="flex-1 p-3 justify-center">
                    <Text className="text-sm font-bold text-gray-800 dark:text-slate-100 leading-tight mb-1" numberOfLines={2}>
                      {title}
                    </Text>
                    <Text className="text-xs text-gray-500 dark:text-slate-400 leading-snug" numberOfLines={1}>
                      Đính kèm công thức
                    </Text>
                  </View>
                  {/* Remove Button */}
                  <TouchableOpacity 
                    className="absolute top-2 right-2 w-7 h-7 bg-white/90 dark:bg-slate-800/90 rounded-full items-center justify-center shadow-sm border border-slate-100 dark:border-slate-700"
                    onPress={() => removeRecipe(recipe._id || recipe.id as string)}
                    disabled={isSubmitting}
                  >
                    <X size={14} color={isDark ? "#cbd5e1" : "#475569"} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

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

      {/* Visibility Bottom Sheet Modal */}
      <Modal visible={isVisibilityModalVisible} transparent animationType="fade">
        <View className="flex-1 bg-black/50 justify-end">
          <TouchableOpacity className="flex-1" onPress={() => setVisibilityModalVisible(false)} />
          <View className="bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-8">
            <View className="items-center mb-4">
              <View className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full" />
            </View>
            <Text className="text-xl font-bold text-slate-900 dark:text-white mb-4">Ai có thể xem bài viết này?</Text>
            {VISIBILITY_OPTIONS.map(option => {
              const isSelected = visibility === option.value;
              return (
                <TouchableOpacity 
                  key={option.value}
                  className={`flex-row items-center p-4 rounded-xl mb-2 ${isSelected ? 'bg-[#f5f3ff] dark:bg-[#3730a3]/30 border border-[#8670ff]' : 'bg-slate-50 dark:bg-slate-800 border border-transparent'}`}
                  onPress={() => {
                    setVisibility(option.value);
                    setVisibilityModalVisible(false);
                  }}
                >
                  <View className={`w-12 h-12 rounded-full items-center justify-center mr-4 ${isSelected ? 'bg-[#8670ff]' : 'bg-slate-200 dark:bg-slate-700'}`}>
                    <option.icon size={22} color={isSelected ? '#ffffff' : (isDark ? '#e2e8f0' : '#475569')} />
                  </View>
                  <View className="flex-1">
                    <Text className={`text-base font-bold ${isSelected ? 'text-[#5b21b6] dark:text-[#818cf8]' : 'text-slate-900 dark:text-white'}`}>{option.label}</Text>
                    <Text className={`text-sm ${isSelected ? 'text-[#8670ff] dark:text-[#a5b4fc]' : 'text-slate-500 dark:text-slate-400'}`}>{option.description}</Text>
                  </View>
                  {isSelected && (
                    <View className="w-6 h-6 rounded-full bg-[#8670ff] items-center justify-center">
                      <Check size={14} color="#ffffff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
