import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import type { MealPlanDay, MealPlanItem } from '../../services/mealPlan';
import { getLocalYYYYMMDD } from '../../services/mealPlan';
import PlanRecipeCard from './PlanRecipeCard';
import PlanWeekItemMenu from './PlanWeekItemMenu';
import RescheduleDayModal, { type RescheduleDayOption } from './RescheduleDayModal';

interface PlanWeekViewProps {
  daysData: MealPlanDay[];
  currentStartDate: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onPressRecipe: (recipeId: string) => void;
  onRescheduleRecipe?: (itemId: string, sourceDateKey: string, targetDateKey: string) => void;
  onRemoveRecipe?: (itemId: string, sourceDateKey: string) => void;
}
export default function PlanWeekView({ daysData, currentStartDate, onPrevWeek, onNextWeek, onPressRecipe, onRescheduleRecipe, onRemoveRecipe }: PlanWeekViewProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const iconColor = isDark ? '#94A3B8' : '#64748B';

  const weekDates = useMemo(() => {
    if (!currentStartDate) return [];
    const [year, month, day] = currentStartDate.split('-').map(Number);
    const anchor = new Date(year, month - 1, day);
    
    // Calculate Monday of that week
    const dayOfWeek = anchor.getDay();
    const diff = anchor.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(anchor.setDate(diff));

    const week = [];
    
    const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateKey = getLocalYYYYMMDD(d);
      week.push({
        dateKey,
        dayNumber: d.getDate(),
        monthNumber: d.getMonth() + 1,
        weekday: dayNames[d.getDay()],
        items: (daysData || []).find((dd) => dd?.scheduledDate === dateKey)?.items || [],
      });
    }
    return week;
  }, [currentStartDate, daysData]);

  if (weekDates.length === 0) return null;

  const firstDay = weekDates[0];
  const lastDay = weekDates[6];
  const headerText = `Lịch: ${firstDay.weekday}, ${firstDay.dayNumber}/${firstDay.monthNumber} - ${lastDay.weekday}, ${lastDay.dayNumber}/${lastDay.monthNumber}`;

  const [selectedItem, setSelectedItem] = React.useState<{item: MealPlanItem, sourceDateKey: string} | null>(null);
  const [showMenu, setShowMenu] = React.useState(false);
  const [showReschedule, setShowReschedule] = React.useState(false);

  const handleOpenMenu = (item: MealPlanItem, sourceDateKey: string) => {
    setSelectedItem({ item, sourceDateKey });
    setShowMenu(true);
  };

  const handleReschedule = (targetDateKey: string) => {
    if (selectedItem && onRescheduleRecipe) {
      onRescheduleRecipe(selectedItem.item._id, selectedItem.sourceDateKey, targetDateKey);
    }
    setShowReschedule(false);
    setSelectedItem(null);
  };

  const rescheduleOptions: RescheduleDayOption[] = useMemo(() => {
    if (!selectedItem) return [];
    return weekDates.map(day => ({
      dateKey: day.dateKey,
      label: `${day.weekday} ${day.dayNumber}/${day.monthNumber}`,
      isCurrent: day.dateKey === selectedItem.sourceDateKey,
    }));
  }, [weekDates, selectedItem]);

  return (
    <>
    <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800">
        <TouchableOpacity onPress={onPrevWeek} className="p-2">
          <ChevronLeft color={iconColor} size={24} />
        </TouchableOpacity>
        <Text className="text-sm font-bold text-gray-800 dark:text-slate-200">
          {headerText}
        </Text>
        <TouchableOpacity onPress={onNextWeek} className="p-2">
          <ChevronRight color={iconColor} size={24} />
        </TouchableOpacity>
      </View>

      <View className="px-4 pt-4">
        {weekDates.map((day) => {
          const isToday = day.dateKey === getLocalYYYYMMDD();
          
          return (
            <View key={day.dateKey} className="mb-6">
              <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center">
                    <Text className={`text-base font-bold ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-800 dark:text-slate-200'}`}>
                      {day.weekday}
                    </Text>
                    <Text className="text-base text-gray-500 dark:text-slate-400 ml-2 font-medium">
                      {day.dayNumber}/{day.monthNumber}
                    </Text>
                  </View>
                  <TouchableOpacity className="p-1 rounded-full bg-gray-100 dark:bg-slate-800">
                    <Plus size={16} color={iconColor} />
                  </TouchableOpacity>
                </View>

                {(!day.items || day.items.length === 0) ? (
                  <View className="border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-2xl p-4 items-center justify-center">
                    <Text className="text-gray-400 dark:text-slate-500 text-sm">Chưa có công thức</Text>
                  </View>
                ) : (
                  <View>
                    {day.items.map((item) => (
                      item?.recipe && (
                        <PlanRecipeCard
                          key={item._id}
                          item={item}
                          showDragHandle={false}
                          showMenu
                          onPress={() => onPressRecipe(item.recipe.shortId || item.recipe._id)}
                          onPressMenu={() => handleOpenMenu(item, day.dateKey)}
                        />
                      )
                    ))}
                  </View>
                )}
            </View>
          );
        })}
      </View>
    </ScrollView>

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
        if (selectedItem?.item._id && selectedItem?.sourceDateKey) {
          onRemoveRecipe?.(selectedItem.item._id, selectedItem.sourceDateKey);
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
      onSelectDay={handleReschedule}
      options={rescheduleOptions}
      recipeTitle={selectedItem?.item.recipe?.title}
      isDark={isDark}
    />
    </>
  );
}
