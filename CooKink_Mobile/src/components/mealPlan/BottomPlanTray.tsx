import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MealPlanDay } from '../../services/mealPlan';
import RecipeImage from '../recipe/RecipeImage';
import { cloudinaryPresets } from '../../utils/cloudinary';

interface BottomPlanTrayProps {
  todayData?: MealPlanDay;
}

export default function BottomPlanTray({ todayData }: BottomPlanTrayProps) {
  const insets = useSafeAreaInsets();

  if (!todayData || !todayData.items || todayData.items.length === 0) {
    return null; // Hide if no items today
  }

  return (
    <View 
      className="absolute bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 border-t border-gray-200 dark:border-slate-800"
      style={{ paddingBottom: Math.max(insets.bottom, 16), paddingTop: 12 }}
    >
      <View className="px-4 mb-2">
        <Text className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
          Món hôm nay
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {todayData.items.map((item) => (
          item?.recipe && (
            <View key={item._id} className="mr-3">
              <RecipeImage
                sourceUri={item.recipe.coverImage}
                transform={cloudinaryPresets.thumb}
                className="w-16 h-16 rounded-xl bg-gray-200 dark:bg-slate-800 shadow-sm"
                resizeMode="cover"
              />
            </View>
          )
        ))}
      </ScrollView>
    </View>
  );
}
