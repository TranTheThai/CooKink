import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { ChefHat } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useColorScheme } from 'nativewind';
import { getMealPlanOverview, getLocalYYYYMMDD, rescheduleMealPlanItem, deleteMealPlanItem, type MealPlanDay } from '../../../src/services/mealPlan';

import PlanTodayTabs, { type PlanTabMode } from '../../../src/components/mealPlan/PlanTodayTabs';
import PlanTodayView from '../../../src/components/mealPlan/PlanTodayView';
import PlanWeekView from '../../../src/components/mealPlan/PlanWeekView';
import PlanMonthView from '../../../src/components/mealPlan/PlanMonthView';
import BottomPlanTray from '../../../src/components/mealPlan/BottomPlanTray';
import GradientHeader from '../../../src/components/layout/GradientHeader';

export default function PlanStackScreen() {
  const { isAuthenticated, token } = useAuth();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();

  const [activeMode, setActiveMode] = useState<PlanTabMode>('today');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMonthLocked, setIsMonthLocked] = useState(false);

  // Data states
  const [weekDaysData, setWeekDaysData] = useState<MealPlanDay[]>([]);
  const [monthDaysData, setMonthDaysData] = useState<MealPlanDay[]>([]);
  
  // Date trackers
  const todayKey = useMemo(() => getLocalYYYYMMDD(), []);
  const [currentWeekDate, setCurrentWeekDate] = useState<string>(todayKey);
  const [currentMonthDate, setCurrentMonthDate] = useState<string>(todayKey);

  const fetchWeekPlan = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getMealPlanOverview('week', currentWeekDate, token);
      setWeekDaysData(res.days || []);
      // Optional: Update currentWeekDate to res.range.startDate if backend shifts it,
      // but keeping local state is fine since we shift by 7 days manually.
    } catch (err: any) {
      setError(err.message || 'Lỗi tải kế hoạch tuần');
    } finally {
      setLoading(false);
    }
  }, [token, currentWeekDate]);

  const fetchMonthPlan = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    setIsMonthLocked(false);
    try {
      const res = await getMealPlanOverview('month', currentMonthDate, token);
      setMonthDaysData(res.days || []);
    } catch (err: any) {
      // Assuming backend throws 403 for Free users on month scope
      if (err.message && err.message.includes('403')) {
        setIsMonthLocked(true);
      } else {
        setError(err.message || 'Lỗi tải kế hoạch tháng');
      }
    } finally {
      setLoading(false);
    }
  }, [token, currentMonthDate]);

  // Effect to fetch based on mode
  useEffect(() => {
    if (!isAuthenticated) return;
    
    if (activeMode === 'today' || activeMode === 'week') {
      fetchWeekPlan();
    } else if (activeMode === 'month') {
      fetchMonthPlan();
    }
  }, [isAuthenticated, activeMode, fetchWeekPlan, fetchMonthPlan]);

  // Derived today data
  const todayData = useMemo(() => {
    return weekDaysData.find((d) => d.scheduledDate === todayKey);
  }, [weekDaysData, todayKey]);

  // Handlers for Week
  const handlePrevWeek = () => {
    const [y, m, d] = currentWeekDate.split('-').map(Number);
    const date = new Date(y, m - 1, d - 7);
    setCurrentWeekDate(getLocalYYYYMMDD(date));
  };

  const handleNextWeek = () => {
    const [y, m, d] = currentWeekDate.split('-').map(Number);
    const date = new Date(y, m - 1, d + 7);
    setCurrentWeekDate(getLocalYYYYMMDD(date));
  };

  // Handlers for Month
  const handlePrevMonth = () => {
    const [y, m, d] = currentMonthDate.split('-').map(Number);
    const date = new Date(y, m - 2, 1); // prev month
    setCurrentMonthDate(getLocalYYYYMMDD(date));
  };

  const handleNextMonth = () => {
    const [y, m, d] = currentMonthDate.split('-').map(Number);
    const date = new Date(y, m, 1); // next month
    setCurrentMonthDate(getLocalYYYYMMDD(date));
  };

  const handlePressRecipe = useCallback((recipeId: string) => {
    router.push(`/recipe/${recipeId}`);
  }, [router]);

  const handleExplore = useCallback(() => {
    router.push('/(tabs)');
  }, [router]);

  const handleRemoveRecipe = useCallback(async (itemId: string, sourceDateKey: string) => {
    if (!token) return;
    
    Alert.alert(
      'Gỡ khỏi kế hoạch?',
      'Món này sẽ bị xoá khỏi lịch nấu của bạn.',
      [
        { text: 'Huỷ', style: 'cancel' },
        { 
          text: 'Gỡ', 
          style: 'destructive',
          onPress: async () => {
            // Optimistic update
            setWeekDaysData((prev) => {
              const newData = JSON.parse(JSON.stringify(prev));
              const dayIndex = newData.findIndex((d: any) => d.scheduledDate === sourceDateKey);
              if (dayIndex > -1) {
                newData[dayIndex].items = newData[dayIndex].items.filter((i: any) => i._id !== itemId);
              }
              return newData;
            });
            
            try {
              await deleteMealPlanItem(itemId, token);
              fetchWeekPlan();
            } catch (err: any) {
              Alert.alert('Lỗi', err.message || 'Không thể gỡ món ăn.');
              fetchWeekPlan(); // revert on fail
            }
          }
        }
      ]
    );
  }, [token, fetchWeekPlan]);

  const handleDropRecipe = useCallback(async (itemId: string, sourceDateKey: string, targetDateKey: string) => {
    if (!token) return;
    
    let isDuplicate = false;

    setWeekDaysData((prev) => {
      const sourceDayIndex = prev.findIndex(d => d.scheduledDate === sourceDateKey);
      const targetDayIndex = prev.findIndex(d => d.scheduledDate === targetDateKey);
      
      if (sourceDayIndex > -1 && targetDayIndex > -1) {
        const itemIndex = prev[sourceDayIndex].items.findIndex(i => i._id === itemId);
        if (itemIndex > -1) {
          const itemToMove = prev[sourceDayIndex].items[itemIndex];
          
          // Check if target day already has this recipe
          const recipeId = itemToMove.recipe._id;
          const alreadyExists = prev[targetDayIndex].items.some(i => i.recipe._id === recipeId);
          
          if (alreadyExists) {
            isDuplicate = true;
            return prev; // Return unchanged state
          }
          
          // Deep clone for optimistic update to avoid reference mutation bugs
          const newData = JSON.parse(JSON.stringify(prev));
          const [movedItem] = newData[sourceDayIndex].items.splice(itemIndex, 1);
          newData[targetDayIndex].items.push(movedItem);
          return newData;
        }
      }
      return prev;
    });

    if (isDuplicate) {
      return; // Do nothing, no API call, item stays where it was
    }

    try {
      await rescheduleMealPlanItem(itemId, targetDateKey, token);
      // Fetch fresh data to ensure consistency
      fetchWeekPlan();
    } catch (err) {
      console.error('Failed to reschedule:', err);
      // Revert via fetch
      fetchWeekPlan();
    }
  }, [token, fetchWeekPlan]);

  const renderGuestState = () => (
    <View className="flex-1 justify-center items-center p-6 bg-gray-50 dark:bg-slate-950">
      <View className="w-20 h-20 rounded-full bg-indigo-100 dark:bg-indigo-900/30 items-center justify-center mb-6">
        <ChefHat size={40} color="#6366F1" />
      </View>
      <Text className="text-xl font-bold text-gray-800 dark:text-slate-100 text-center mb-2">Lên kế hoạch nấu ăn</Text>
      <Text className="text-gray-500 dark:text-slate-400 text-center mb-8">
        Đăng nhập để tạo thực đơn mỗi ngày và theo dõi dễ dàng hơn.
      </Text>
      <TouchableOpacity
        onPress={() => router.push('/(auth)/login')}
        className="bg-indigo-600 px-8 py-3 rounded-full"
      >
        <Text className="text-white font-bold text-base">Đăng nhập ngay</Text>
      </TouchableOpacity>
    </View>
  );

  if (!isAuthenticated) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-slate-950">
        <Stack.Screen options={{ headerShown: false }} />
        <GradientHeader title="Kế hoạch" showBack={true} />
        {renderGuestState()}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-slate-950">
      <Stack.Screen options={{ headerShown: false }} />
      <GradientHeader title="Kế hoạch" showBack={true} />
      
      <PlanTodayTabs activeMode={activeMode} onChangeMode={setActiveMode} />

      <View className="flex-1 relative">
        {loading && (
          <View className="absolute inset-0 z-50 bg-white/50 dark:bg-slate-950/50 items-center justify-center">
            <ActivityIndicator size="large" color="#6366F1" />
          </View>
        )}

        {error && !loading ? (
          <View className="flex-1 items-center justify-center py-10 px-6">
            <Text className="text-red-500 dark:text-red-400 text-center mb-4">{error}</Text>
            <TouchableOpacity 
              onPress={activeMode === 'month' ? fetchMonthPlan : fetchWeekPlan} 
              className="bg-gray-200 dark:bg-slate-800 px-6 py-2 rounded-full"
            >
              <Text className="text-gray-800 dark:text-slate-200 font-medium">Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {activeMode === 'today' && <PlanTodayView dayData={todayData} onPressRecipe={handlePressRecipe} onExplore={handleExplore} />}
            {activeMode === 'week' && (
              <PlanWeekView 
                daysData={weekDaysData} 
                currentStartDate={currentWeekDate} 
                onPrevWeek={handlePrevWeek} 
                onNextWeek={handleNextWeek} 
                onPressRecipe={handlePressRecipe}
                onRescheduleRecipe={handleDropRecipe}
              />
            )}
            {activeMode === 'month' && (
              <PlanMonthView 
                daysData={monthDaysData}
                currentMonthDate={currentMonthDate}
                isLocked={isMonthLocked}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
              />
            )}
          </>
        )}
      </View>

      {/* Show Bottom Tray only in Week or Month views to avoid redundancy */}
      {activeMode !== 'today' && (
        <BottomPlanTray todayData={todayData} />
      )}
    </View>
  );
}
