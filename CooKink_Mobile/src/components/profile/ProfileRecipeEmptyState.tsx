import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { AppText } from '../ui/AppText';
import { UtensilsCrossed } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';

export default function ProfileRecipeEmptyState() {
  const router = useRouter();
  const { isDark } = useTheme();

  return (
    <View className="items-center justify-center py-12 px-6 mx-4 mt-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800">
      <View className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900/40 items-center justify-center mb-4">
        <UtensilsCrossed size={32} color={isDark ? '#818cf8' : '#6366f1'} />
      </View>
      <AppText variant="heading" weight="bold" className="text-xl text-slate-900 dark:text-white mb-2 text-center">
        Chưa có công thức nào
      </AppText>
      <AppText variant="body" weight="regular" className="text-sm text-slate-500 dark:text-slate-400 text-center mb-6 max-w-[240px] leading-5">
        Tạo công thức đầu tiên để lưu vào kho món ăn của bạn.
      </AppText>
      
      <TouchableOpacity 
        onPress={() => router.push('/create')}
        className="bg-[#5146E8] px-6 py-3 rounded-full flex-row items-center justify-center"
      >
        <AppText weight="bold" className="text-white text-sm">
          Tạo công thức
        </AppText>
      </TouchableOpacity>
    </View>
  );
}
