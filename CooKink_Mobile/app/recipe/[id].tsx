import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Share, Modal, TouchableWithoutFeedback, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Clock, Star, Users, Heart, MoreVertical, Share as ShareIcon, Edit3, FolderPlus, Flag , Calendar, Pin, CalendarDays, Trash2, MessageCircle } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { createOrGetDirectConversation } from '../../src/services/messages';
import { getRecipe, trackRecipeView, toggleRecipeSave, checkRecipeSavedState, getRecipeId, getRecipeUrlId, type RecipeItem } from '../../src/services/recipes';
import { shareRecipe } from '../../src/utils/share';
import { cloudinaryUrl, cloudinaryPresets } from '../../src/utils/cloudinary';
import { getCookTimeText, getRatingText, getRecipeAuthor, getRecipeImage, getServingsText } from '../../src/utils/recipeFormat';
import UserAvatar from '../../src/components/ui/UserAvatar';
import { useTheme } from '../../src/context/ThemeContext';
import AddToPlanModal from '../../src/components/recipe/AddToPlanModal';
import RecipeImage, { RECIPE_PLACEHOLDER_IMAGE } from '../../src/components/recipe/RecipeImage';
import ReportModal from '../../src/components/report/ReportModal';
import ImageViewerModal from '../../src/components/media/ImageViewerModal';
import { getRecipeMealPlanStatus, addRecipeToPlan, getLocalYYYYMMDD, deleteMealPlanItem } from '../../src/services/mealPlan';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();
  const { isDark } = useTheme();
  
  const [recipe, setRecipe] = useState<RecipeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Interaction states
  const [isSaving, setIsSaving] = useState(false);
  const [localSaved, setLocalSaved] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const [planStatus, setPlanStatus] = useState<{status: string, scheduledDate: string | null, isPinnedToday?: boolean, todayItemId?: string, scheduledItemId?: string} | null>(null);
  const [isPlanModalVisible, setIsPlanModalVisible] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [isReportModalVisible, setIsReportModalVisible] = useState(false);
  
  // ImageViewer state
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);

  const openViewer = (images: string[], index: number = 0) => {
    setViewerImages(images);
    setViewerInitialIndex(index);
    setViewerVisible(true);
  };

  const recipeObjectId = recipe ? getRecipeId(recipe) : '';
  const recipeRouteId = recipe ? getRecipeUrlId(recipe) : (id || '');

  useEffect(() => {
    if (!id) return;
    
    let isMounted = true;
    
    const fetchRecipeAndState = async () => {
      setLoading(true);
      setError(null);
      try {
        const recipeData = await getRecipe(id, token);
        const loadedRecipeObjectId = getRecipeId(recipeData);
        const loadedRecipeRouteId = getRecipeUrlId(recipeData);
        const [isSaved, statusData] = await Promise.all([
          token && loadedRecipeObjectId ? checkRecipeSavedState(loadedRecipeObjectId, token) : Promise.resolve(false),
          token && loadedRecipeObjectId ? getRecipeMealPlanStatus(loadedRecipeObjectId, token).catch(() => null) : Promise.resolve(null),
        ]);

        if (isMounted) {
          setRecipe(recipeData);
          setLocalSaved(isSaved);
          if (statusData) setPlanStatus(statusData);
        }

        if (loadedRecipeRouteId && loadedRecipeRouteId !== id) {
          router.replace(`/recipe/${loadedRecipeRouteId}`);
        }

        if (loadedRecipeObjectId) {
          await trackRecipeView(loadedRecipeObjectId, token).catch(() => {});
        }
      } catch (err: any) {
        if (isMounted) setError(err?.message || 'Không thể tải công thức');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    
    fetchRecipeAndState();
    
    return () => {
      isMounted = false;
    };
  }, [id, token]);

  const handleRemoveFromPlan = (itemId: string) => {
    setIsMenuVisible(false);
    Alert.alert(
      'Gỡ khỏi kế hoạch?',
      'Món này sẽ bị xoá khỏi lịch nấu của bạn.',
      [
        { text: 'Huỷ', style: 'cancel' },
        { 
          text: 'Gỡ', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMealPlanItem(itemId, token!);
              Alert.alert('Thành công', 'Đã gỡ khỏi kế hoạch.');
              if (!recipeObjectId) return;
              const newStatus = await getRecipeMealPlanStatus(recipeObjectId, token!);
              setPlanStatus(newStatus);
            } catch (err: any) {
              Alert.alert('Lỗi', err.message || 'Không thể gỡ khỏi kế hoạch.');
            }
          }
        }
      ]
    );
  };

  const handlePinToday = async () => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    if (isPinning || !recipeObjectId) return;
    
    setIsPinning(true);
    try {
      const isPinnedToday = planStatus?.isPinnedToday === true;
      if (isPinnedToday && planStatus?.todayItemId) {
        // Unpin
        await deleteMealPlanItem(planStatus.todayItemId, token);
        const newStatus = await getRecipeMealPlanStatus(recipeObjectId, token);
        setPlanStatus(newStatus);
      } else {
        // Pin
        await addRecipeToPlan(recipeObjectId, getLocalYYYYMMDD(), token);
        Alert.alert('Thành công', 'Đã thêm món ăn vào kế hoạch hôm nay!');
        const newStatus = await getRecipeMealPlanStatus(recipeObjectId, token);
        setPlanStatus(newStatus);
      }
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Không thể thao tác.');
    } finally {
      setIsPinning(false);
    }
  };

  const handleSaveToggle = async () => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    
    if (isSaving || !recipeObjectId) return;

    // Optimistic update
    const previousState = localSaved;
    setLocalSaved(!previousState);
    setIsSaving(true);

    try {
      const res = await toggleRecipeSave(recipeObjectId, token);
      setLocalSaved(res.saved);
    } catch (err) {
      // Revert on error
      setLocalSaved(previousState);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRatingPress = () => {
    router.push(`/recipe/${recipeRouteId}/ratings`);
  };

  const handleShare = async () => {
    if (recipe) {
      await shareRecipe(recipe as RecipeItem);
    }
  };

  const handleStartChat = async () => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }
    
    const author = getRecipeAuthor(recipe);
    if (!author?._id && !author?.id) return;
    
    setIsStartingChat(true);
    try {
      const authorName = author?.name || author?.displayName || author?.username || 'Đầu bếp CooKink';
      const authorAvatar = author?.avatar || author?.avatarUrl || '';
      const authorId = String(author?._id || author?.id);
      const conv = await createOrGetDirectConversation(token, authorId);
      if (conv) {
        router.push({
          pathname: '/(main)/messages/[id]',
          params: { id: conv._id, name: authorName, avatarUrl: authorAvatar }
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
      setIsStartingChat(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color="#7C5CFF" />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center px-6">
        <Stack.Screen options={{ headerShown: false }} />
        <Text className="text-xl font-bold text-gray-800 dark:text-slate-100 mb-2">Lỗi</Text>
        <Text className="text-gray-500 dark:text-slate-400 text-center mb-6">{error || 'Không tìm thấy công thức'}</Text>
        <TouchableOpacity 
          className="bg-primary px-6 py-3 rounded-full"
          onPress={() => router.back()}
        >
          <Text className="text-white font-bold">Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const title = recipe.title || recipe.name || 'Công thức';
  const description = recipe.description || '';
  const image = getRecipeImage(recipe);
  const cookTime = getCookTimeText(recipe);
  const rating = getRatingText(recipe);
  const servings = getServingsText(recipe);
  
  const author = getRecipeAuthor(recipe);
  const authorName = author?.name || author?.displayName || author?.username || 'Đầu bếp CooKink';
  const authorAvatar = author?.avatar || author?.avatarUrl || '';
  const authorIsPremium = author?.premium?.isActive;
  
  const isAuthor = token && user && (author?._id === user.id || author?.id === user.id || author?.uid === user.id || author?._id === user._id || author?._id === (user as any)?._id);

  const ingredients = recipe.ingredientItems || [];
  const steps = recipe.steps || [];

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      {/* Header Overlay */}
      <View 
        className="absolute top-0 left-0 right-0 z-10 flex-row justify-between px-4" 
        style={{ paddingTop: Math.max(insets.top, 16) }}
      >
        <TouchableOpacity 
          className="w-10 h-10 rounded-full bg-black/40 items-center justify-center backdrop-blur-md"
          onPress={() => router.back()}
        >
          <ChevronLeft color="white" size={24} />
        </TouchableOpacity>
        <View className="flex-row items-center gap-x-3">
          <TouchableOpacity 
            onPress={handleSaveToggle}
            disabled={isSaving}
            className="w-10 h-10 rounded-full bg-black/40 items-center justify-center backdrop-blur-md"
          >
            <Heart color={localSaved ? '#EC4899' : 'white'} fill={localSaved ? '#EC4899' : 'transparent'} size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={handleShare}
            className="w-10 h-10 rounded-full bg-black/40 items-center justify-center backdrop-blur-md"
          >
            <ShareIcon color="white" size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setIsMenuVisible(true)}
            className="w-10 h-10 rounded-full bg-black/40 items-center justify-center backdrop-blur-md"
          >
            <MoreVertical color="white" size={20} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Cover Image */}
        <TouchableOpacity 
          className="aspect-[4/3] w-full bg-gray-100 relative"
          activeOpacity={0.9}
          onPress={() => image ? openViewer([cloudinaryUrl(image)]) : null}
        >
          <RecipeImage
            sourceUri={image}
            transform={cloudinaryPresets.hero}
            className="w-full h-full"
            resizeMode="cover"
          />
        </TouchableOpacity>

        {/* Content Body */}
        <View className="p-5 -mt-6 bg-white dark:bg-slate-950 rounded-t-3xl shadow-sm border-t border-gray-100 dark:border-slate-800">
          <Text className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">{title}</Text>
          
          <View className="flex-row items-center gap-x-3 pb-5 border-b border-gray-100 dark:border-slate-800">
            <TouchableOpacity 
              className="flex-row items-center gap-x-3 flex-1"
              onPress={() => {
                const targetId = author?._id || author?.id;
                if (targetId) router.push(`/(main)/users/${targetId}`);
              }}
            >
              <UserAvatar src={authorAvatar} name={authorName} size={40} isPremium={authorIsPremium} />
              <View className="flex-1">
                <Text className="text-base font-bold text-gray-900 dark:text-slate-100">{authorName}</Text>
                <Text className="text-xs text-gray-500 dark:text-slate-400">Tác giả</Text>
              </View>
            </TouchableOpacity>
            <View className="flex-row items-center gap-x-2">
              {!isAuthor && (
                <TouchableOpacity 
                  className="bg-[#8670ff]/10 dark:bg-[#8670ff]/20 w-10 h-10 rounded-full items-center justify-center" 
                  onPress={handleStartChat}
                  disabled={isStartingChat}
                >
                  {isStartingChat ? (
                    <ActivityIndicator size="small" color="#8670ff" />
                  ) : (
                    <MessageCircle size={18} color="#8670ff" />
                  )}
                </TouchableOpacity>
              )}
              <TouchableOpacity className="bg-primary/10 dark:bg-primary/20 px-4 py-2 rounded-full opacity-50" disabled>
                <Text className="text-primary font-bold text-sm">Theo dõi</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View className="flex-row justify-between py-5 border-b border-gray-100 dark:border-slate-800">
            <View className="items-center flex-1 border-r border-gray-100 dark:border-slate-800">
              <Star size={24} color="#8670ff" fill="#8670ff" className="mb-1" />
              <Text className="text-gray-900 dark:text-slate-100 font-bold">{rating || 'N/A'}</Text>
              <Text className="text-xs text-gray-500 dark:text-slate-400">Đánh giá</Text>
            </View>
            <View className="items-center flex-1 border-r border-gray-100 dark:border-slate-800">
              <Clock size={24} color="#6B7280" className="mb-1" />
              <Text className="text-gray-900 dark:text-slate-100 font-bold">{cookTime || 'N/A'}</Text>
              <Text className="text-xs text-gray-500 dark:text-slate-400">Thời gian</Text>
            </View>
            <View className="items-center flex-1">
              <Users size={24} color="#6B7280" className="mb-1" />
              <Text className="text-gray-900 dark:text-slate-100 font-bold">{servings || 'N/A'}</Text>
              <Text className="text-xs text-gray-500 dark:text-slate-400">Khẩu phần</Text>
            </View>
          </View>

          {description ? (
            <View className="py-5 border-b border-gray-100 dark:border-slate-800">
              <Text className="text-gray-700 dark:text-slate-300 text-base leading-relaxed">{description}</Text>
            </View>
          ) : null}

          {/* Ingredients Section */}
          <View className="py-5 border-b border-gray-100 dark:border-slate-800">
            <Text className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4">Nguyên liệu</Text>
            {ingredients.length > 0 ? (
              ingredients.map((item, index) => {
                const isSection = item.type === 'section';
                if (isSection) {
                  return (
                    <Text key={item.id || index} className="text-lg font-bold text-gray-800 dark:text-slate-200 mt-4 mb-2">
                      {item.title || item.rawText}
                    </Text>
                  );
                }
                return (
                  <View key={item.id || index} className="flex-row items-center py-2 gap-x-3">
                    <View className="w-2 h-2 rounded-full bg-primary" />
                    <Text className="text-gray-800 dark:text-slate-200 flex-1 text-base">{item.ingredientName || item.rawText}</Text>
                    {item.amountText ? (
                      <Text className="text-gray-500 dark:text-slate-400 font-medium">{item.amountText}</Text>
                    ) : null}
                  </View>
                );
              })
            ) : (
              <Text className="text-gray-500 dark:text-slate-400 italic">Chưa cập nhật nguyên liệu</Text>
            )}
          </View>

          {/* Steps Section */}
          <View className="py-5 border-b border-gray-100 dark:border-slate-800">
            <Text className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4">Cách làm</Text>
            {steps.length > 0 ? (
              steps.map((step, index) => (
                <View key={index} className="mb-6 flex-row">
                  <View className="w-8 h-8 rounded-full bg-primary/10 dark:bg-primary/20 items-center justify-center mr-3 mt-1">
                    <Text className="text-primary font-bold">{step.order || index + 1}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-gray-800 dark:text-slate-200 text-base leading-relaxed mb-3">
                      {step.text}
                    </Text>
                    {step.stepImages && step.stepImages.length > 0 ? (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-x-2">
                        {step.stepImages.map((img, imgIdx) => (
                          <TouchableOpacity 
                            key={imgIdx} 
                            className="w-32 h-32 rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-800 mr-2"
                            activeOpacity={0.9}
                            onPress={() => openViewer(step.stepImages!.map(i => cloudinaryUrl(i)), imgIdx)}
                          >
                            <RecipeImage 
                              sourceUri={img}
                              transform={cloudinaryPresets.card}
                              className="w-full h-full"
                              resizeMode="cover"
                            />
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    ) : null}
                  </View>
                </View>
              ))
            ) : (
              <Text className="text-gray-500 dark:text-slate-400 italic">Chưa cập nhật cách làm</Text>
            )}
          </View>

          {/* Ratings Entry Point */}
          <View className="py-5">
            <Text className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4">Đánh giá & Bình luận</Text>
            <TouchableOpacity 
              onPress={handleRatingPress}
              className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 items-center flex-row"
            >
              <View className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-[#8670ff]/20 items-center justify-center mr-3">
                <Star size={20} color="#8670ff" fill="#8670ff" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-gray-800 dark:text-slate-100">Đánh giá công thức này</Text>
                <Text className="text-sm text-gray-500 dark:text-slate-400">Chia sẻ trải nghiệm của bạn với cộng đồng</Text>
              </View>
              <ChevronLeft size={20} color={isDark ? "#94a3b8" : "#9CA3AF"} style={{ transform: [{ rotate: '180deg' }] }} />
            </TouchableOpacity>
          </View>
          
        </View>
      </ScrollView>

      {/* Floating Action Bar */}
      <View 
        className="absolute bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 flex-row px-5 py-3 gap-x-3 shadow-lg"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
                {(() => {
          const isPinnedToday = planStatus?.isPinnedToday === true || (planStatus?.status === 'SCHEDULED' && planStatus?.scheduledDate === getLocalYYYYMMDD());
          return (
            <TouchableOpacity 
              onPress={handlePinToday}
              disabled={isPinning}
              className={`flex-1 px-4 py-3 rounded-full items-center justify-center flex-row gap-x-2 bg-primary`}
            >
              {isPinning ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Pin color="white" size={18} />
              )}
              <Text className="text-white font-bold text-base">
                {isPinnedToday ? 'Bỏ nấu hôm nay' : 'Nấu hôm nay'}
              </Text>
            </TouchableOpacity>
          );
        })()}
        
        <TouchableOpacity 
          onPress={() => router.push('/(main)/plan')}
          className="w-12 h-12 rounded-full items-center justify-center border bg-gray-50 dark:bg-slate-800 border-gray-100 dark:border-slate-700"
        >
          <CalendarDays color={isDark ? '#94a3b8' : '#6B7280'} size={24} />
        </TouchableOpacity>
      </View>

      {/* Dropdown Menu Modal */}
      <Modal visible={isMenuVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setIsMenuVisible(false)}>
          <View className="flex-1 bg-black/40 justify-end">
            <TouchableWithoutFeedback>
              <View className="bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-8 shadow-lg">
                <Text className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4 text-center">Tùy chọn</Text>
                
                {isAuthor && (
                  <TouchableOpacity 
                    onPress={() => {
                      setIsMenuVisible(false);
                    router.push({ pathname: '/create', params: { id: recipeObjectId } });
                    }}
                    className="flex-row items-center py-4 border-b border-gray-100 dark:border-slate-800"
                  >
                    <Edit3 size={20} color={isDark ? "#cbd5e1" : "#4B5563"} />
                    <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium">Sửa công thức</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity 
                  onPress={() => {
                    setIsMenuVisible(false);
                    if (!token) {
                      router.push('/(auth)/login');
                      return;
                    }
                    Alert.alert('Thông báo', 'Tính năng bộ sưu tập sẽ được triển khai ở Phase 7.12.2/7.12.3');
                  }}
                  className="flex-row items-center py-4 border-b border-gray-100 dark:border-slate-800"
                >
                  <FolderPlus size={20} color={isDark ? "#cbd5e1" : "#4B5563"} />
                  <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium">Lưu vào bộ sưu tập</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => {
                    setIsMenuVisible(false);
                    handleShare();
                  }}
                  className="flex-row items-center py-4 border-b border-gray-100 dark:border-slate-800"
                >
                  <ShareIcon size={20} color={isDark ? "#cbd5e1" : "#4B5563"} />
                  <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium">Chia sẻ</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => {
                    setIsMenuVisible(false);
                    if (!token) {
                      router.push('/(auth)/login');
                      return;
                    }
                    setIsReportModalVisible(true);
                  }}
                  className="flex-row items-center py-4"
                >
                  <Flag size={20} color="#EF4444" />
                  <Text className="text-base text-red-500 dark:text-red-400 ml-3 font-medium">Báo cáo vi phạm</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Add To Plan Modal */}
      {recipeObjectId && title && (
        <AddToPlanModal
          visible={isPlanModalVisible}
          onClose={() => setIsPlanModalVisible(false)}
          recipeId={recipeObjectId}
          recipeTitle={title}
          onSuccess={() => {
            if (token) {
              getRecipeMealPlanStatus(recipeObjectId, token)
                .then(res => setPlanStatus(res))
                .catch(() => {});
            }
            setIsPlanModalVisible(false);
          }}
        />
      )}

      {/* Report Modal */}
      {recipeObjectId && token && (
        <ReportModal
          visible={isReportModalVisible}
          onClose={() => setIsReportModalVisible(false)}
          token={token}
          targetId={recipeObjectId}
          targetType="recipe"
          onSuccess={(isDuplicate) => {
            setIsReportModalVisible(false);
            if (isDuplicate) {
              Alert.alert('Thông báo', 'Bạn đã báo cáo nội dung này rồi.');
            } else {
              Alert.alert('Thành công', 'Cảm ơn bạn đã báo cáo. Chúng tôi sẽ xem xét nội dung này.');
            }
          }}
        />
      )}

      <ImageViewerModal
        visible={viewerVisible}
        images={viewerImages}
        initialIndex={viewerInitialIndex}
        fallbackSource={RECIPE_PLACEHOLDER_IMAGE}
        onClose={() => setViewerVisible(false)}
      />

    </View>
  );
}
