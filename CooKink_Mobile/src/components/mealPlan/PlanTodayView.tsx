import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CalendarX2 } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { getLocalYYYYMMDD, type MealPlanDay } from '../../services/mealPlan';
import PlanRecipeCard from './PlanRecipeCard';
import PlanWeekItemMenu from './PlanWeekItemMenu';
import RescheduleDayModal from './RescheduleDayModal';
import { useState, useMemo } from 'react';

interface PlanTodayViewProps {
  dayData?: MealPlanDay;
  onPressRecipe: (recipeId: string) => void;
  onExplore: () => void;
  onRemoveRecipe?: (itemId: string, sourceDateKey: string) => void;
  onRescheduleRecipe?: (itemId: string, sourceDateKey: string, targetDateKey: string) => void;
}

export default function PlanTodayView({ dayData, onPressRecipe, onExplore, onRemoveRecipe, onRescheduleRecipe }: PlanTodayViewProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [showMenu, setShowMenu] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{item: any, dateKey: string} | null>(null);

  const rescheduleOptions = useMemo(() => {
    if (!selectedItem) return [];
    const options = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dateKey = getLocalYYYYMMDD(d);
      
      let label = '';
      if (i === 0) label = 'Hôm nay';
      else if (i === 1) label = 'Ngày mai';
      else {
        const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const dayName = days[d.getDay()];
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        label = `${dayName} ${dd}/${mm}`;
      }
      
      options.push({
        dateKey,
        label,
        isCurrent: dateKey === selectedItem.dateKey
      });
    }
    return options;
  }, [selectedItem]);

  if (!dayData || !dayData.items || dayData.items.length === 0) {
    return (
      <View className="flex-1 justify-center items-center py-20 px-6">
        <View className="w-24 h-24 rounded-full bg-gray-100 dark:bg-slate-800 items-center justify-center mb-6 border border-gray-200 dark:border-slate-700">
          <CalendarX2 size={48} color={isDark ? '#475569' : '#9CA3AF'} />
        </View>
        <Text className="text-lg font-bold text-gray-800 dark:text-slate-200 text-center mb-2">
          Chưa có món nào trong kế hoạch hôm nay
        </Text>
        <Text className="text-gray-500 dark:text-slate-400 text-center mb-8 leading-relaxed">
          Khám phá công thức và thêm vào kế hoạch nấu ăn.
        </Text>
        <TouchableOpacity
          onPress={onExplore}
          className="bg-indigo-600 dark:bg-indigo-500 px-8 py-3 rounded-full shadow-sm"
        >
          <Text className="text-white font-bold text-base">Khám phá món ngon</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 px-4 pt-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-xl font-bold text-gray-800 dark:text-slate-100">
          Hôm nay
        </Text>
        <Text className="text-sm font-medium text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-slate-800 px-3 py-1 rounded-full">
          {dayData.items.length} món
        </Text>
      </View>
      
      {dayData.items.map((item) => (
        item?.recipe && (
          <PlanRecipeCard
            key={item._id}
            item={item}
            onPress={() => onPressRecipe(item.recipe.shortId || item.recipe._id)}
            showMenu
            onPressMenu={() => {
              setSelectedItem({ item, dateKey: dayData.scheduledDate });
              setShowMenu(true);
            }}
          />
        )
      ))}
      <View className="h-20" /> 

      <PlanWeekItemMenu
        visible={showMenu}
        onClose={() => setShowMenu(false)}
        onReschedule={() => setShowReschedule(true)}
        onViewRecipe={() => {
          setShowMenu(false);
          const recipeUrlId = selectedItem?.item.recipe.shortId || selectedItem?.item.recipe._id;
          if (recipeUrlId) {
            onPressRecipe(recipeUrlId);
          }
        }}
        onRemove={() => {
          if (selectedItem?.item._id && selectedItem?.dateKey) {
            onRemoveRecipe?.(selectedItem.item._id, selectedItem.dateKey);
          }
        }}
        recipeTitle={selectedItem?.item.recipe?.title}
        isDark={isDark}
      />

      <RescheduleDayModal
        visible={showReschedule}
        onClose={() => {
          setShowReschedule(false);
          setSelectedItem(null);
        }}
        onSelectDay={(targetDateKey: string) => {
          if (selectedItem?.item._id && selectedItem?.dateKey) {
            onRescheduleRecipe?.(selectedItem.item._id, selectedItem.dateKey, targetDateKey);
          }
          setShowReschedule(false);
          setSelectedItem(null);
        }}
        options={rescheduleOptions}
        recipeTitle={selectedItem?.item.recipe?.title}
        isDark={isDark}
      />
    </View>
  );
}
