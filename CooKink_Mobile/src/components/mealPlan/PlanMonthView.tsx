import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import type { MealPlanDay } from '../../services/mealPlan';
import { getLocalYYYYMMDD } from '../../services/mealPlan';
import RecipeImage from '../recipe/RecipeImage';
import { cloudinaryPresets } from '../../utils/cloudinary';

interface PlanMonthViewProps {
  daysData: MealPlanDay[];
  currentMonthDate: string;
  isLocked?: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate?: (dateKey: string) => void;
}

export default function PlanMonthView({
  daysData,
  currentMonthDate,
  isLocked,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: PlanMonthViewProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const iconColor = isDark ? '#94A3B8' : '#64748B';

  const monthGrid = useMemo(() => {
    if (!currentMonthDate) return [];
    const [year, month] = currentMonthDate.split('-').map(Number);
    const firstDayOfMonth = new Date(year, month - 1, 1);

    // JS getDay(): 0=Sunday, 1=Monday... We want Monday to be first column
    let startOffset = firstDayOfMonth.getDay() - 1;
    if (startOffset === -1) startOffset = 6; // Sunday becomes index 6

    const startDate = new Date(firstDayOfMonth);
    startDate.setDate(firstDayOfMonth.getDate() - startOffset);

    const grid = [];
    for (let i = 0; i < 42; i++) {
      // 6 rows * 7 days
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dateKey = getLocalYYYYMMDD(d);

      grid.push({
        dateKey,
        dayNumber: d.getDate(),
        isCurrentMonth: d.getMonth() === month - 1,
        items: (daysData || []).find((dd) => dd?.scheduledDate === dateKey)?.items || [],
      });
    }
    return grid;
  }, [currentMonthDate, daysData]);

  if (monthGrid.length === 0) return null;

  const [year, month] = currentMonthDate.split('-').map(Number);
  const headerText = `Tháng ${month} ${year}`;
  const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <View className="flex-1 bg-gray-50 dark:bg-slate-950">
      <View className="flex-row items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800">
        <TouchableOpacity onPress={onPrevMonth} className="p-2">
          <ChevronLeft color={iconColor} size={24} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-gray-800 dark:text-slate-200 capitalize">
          {headerText}
        </Text>
        <TouchableOpacity onPress={onNextMonth} className="p-2">
          <ChevronRight color={iconColor} size={24} />
        </TouchableOpacity>
      </View>

      <View className="p-2 relative flex-1">
        {/* Weekday Header */}
        <View className="flex-row mb-2">
          {weekdays.map((wd, i) => (
            <View key={i} className="flex-1 items-center">
              <Text className="text-xs font-medium text-gray-500 dark:text-slate-400">{wd}</Text>
            </View>
          ))}
        </View>

        {/* Grid */}
        <View className="flex-row flex-wrap">
          {monthGrid.map((cell, idx) => {
            const isToday = cell.dateKey === getLocalYYYYMMDD();
            const itemCount = cell.items.length;
            const opacityClass = cell.isCurrentMonth ? 'opacity-100' : 'opacity-40';

            return (
              <TouchableOpacity
                key={idx}
                onPress={() => onSelectDate?.(cell.dateKey)}
                className={`w-[14.28%] p-1 ${opacityClass}`}
              >
                <View
                  className={`aspect-square w-full rounded-xl items-center p-1 border ${isToday ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}
                >
                  <Text
                    className={`text-[10px] font-bold mb-0.5 ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-700 dark:text-slate-300'}`}
                  >
                    {cell.dayNumber}
                  </Text>

                  <View className="flex-1 w-full items-center justify-center relative">
                    {itemCount === 0 ? (
                      <View className="w-1 h-1 rounded-full bg-gray-200 dark:bg-slate-700" />
                    ) : (
                      <View className="w-full h-full relative">
                        <RecipeImage
                          sourceUri={cell.items[0]?.recipe?.coverImage}
                          transform={cloudinaryPresets.thumb}
                          className="w-full h-full rounded-md"
                          resizeMode="cover"
                        />
                        {itemCount > 1 && (
                          <View className="absolute -top-1 -right-1 bg-indigo-600 border border-white dark:border-slate-900 rounded-full h-4 min-w-[16px] px-0.5 items-center justify-center shadow-sm z-10">
                            <Text className="text-[8px] font-bold text-white leading-none">
                              +{itemCount - 1}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLocked && (
          <View className="absolute inset-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm items-center justify-center p-6 z-10">
            <View className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-900/30 items-center justify-center mb-4">
              <Lock size={32} color="#8B5CF6" />
            </View>
            <Text className="text-xl font-bold text-gray-800 dark:text-slate-100 mb-2 text-center">
              Gói Premium
            </Text>
            <Text className="text-gray-500 dark:text-slate-400 text-center mb-6">
              Nâng cấp Premium để xem và lên kế hoạch cho cả tháng.
            </Text>
            <TouchableOpacity className="bg-purple-500 px-8 py-3 rounded-full">
              <Text className="text-white font-bold text-base">Nâng cấp ngay</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}
