import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Clock, User, GripVertical, MoreVertical } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import type { MealPlanItem } from '../../services/mealPlan';
import RecipeImage from '../recipe/RecipeImage';
import { cloudinaryPresets } from '../../utils/cloudinary';

interface PlanRecipeCardProps {
  item: MealPlanItem;
  onPress: () => void;
  showDragHandle?: boolean;
  showMenu?: boolean;
  onPressMenu?: () => void;
}

export default function PlanRecipeCard({ item, onPress, showDragHandle, showMenu, onPressMenu }: PlanRecipeCardProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { recipe, order } = item || {};
  const iconColor = isDark ? '#94A3B8' : '#64748B'; // slate-400 / slate-500

  if (!recipe) return null;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      className="flex-row items-center bg-white dark:bg-slate-900 rounded-2xl p-3 mb-4 shadow-sm border border-gray-100 dark:border-slate-800"
    >
      {showDragHandle && (
        <View className="mr-2">
          <GripVertical size={20} color={iconColor} />
        </View>
      )}
      
      {!showDragHandle && (
        <View className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-900/30 items-center justify-center mr-3">
          <Text className="text-indigo-600 dark:text-indigo-400 font-bold">{order}</Text>
        </View>
      )}
      <RecipeImage
        sourceUri={recipe?.coverImage}
        transform={cloudinaryPresets.card}
        className="w-20 h-20 rounded-xl bg-gray-200 dark:bg-slate-800"
        resizeMode="cover"
      />

      <View className="flex-1 ml-4 justify-center">
        <Text className="text-base font-bold text-gray-800 dark:text-slate-100 mb-1" numberOfLines={2}>
          {recipe?.title || 'Công thức'}
        </Text>
        
        <View className="flex-row items-center mt-1">
          {(recipe?.cookingTime || 0) > 0 && (
            <View className="flex-row items-center mr-3">
              <Clock size={12} color={iconColor} />
              <Text className="text-xs text-gray-500 dark:text-slate-400 ml-1">
                {recipe.cookingTime} phút
              </Text>
            </View>
          )}
          
          {recipe.author?.name && (
            <View className="flex-row items-center flex-1">
              <User size={12} color={iconColor} />
              <Text className="text-xs text-gray-500 dark:text-slate-400 ml-1" numberOfLines={1}>
                {recipe.author.name}
              </Text>
            </View>
          )}
        </View>
      </View>

      {showMenu && (
        <TouchableOpacity className="p-2 ml-1" onPress={onPressMenu}>
          <MoreVertical size={20} color={iconColor} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}
