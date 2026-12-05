import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import UserAvatar from '../ui/UserAvatar';
import { ChefHat } from 'lucide-react-native';

export default function CreatePostHeader() {
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();

  const handlePressText = () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    router.push('/(main)/posts/create');
  };

  const handlePressRecipe = () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    router.push({ pathname: '/(main)/posts/create', params: { openRecipePicker: 'true' } });
  };

  return (
    <View className="bg-white dark:bg-[#020617] mb-2 border-b-[6px] border-slate-100 dark:border-slate-900/50">
      <View className="flex-row items-center px-4 py-3">
        {/* Avatar */}
        <TouchableOpacity onPress={handlePressText}>
          <UserAvatar
            src={user?.avatarUrl || user?.avatar}
            name={user?.displayName || user?.username}
            size={40}
            isPremium={user?.premium?.isActive}
          />
        </TouchableOpacity>

        {/* Input Field */}
        <TouchableOpacity
          onPress={handlePressText}
          className="flex-1 ml-3"
        >
          <Text className="text-slate-500 dark:text-slate-300 text-base">Chia sẻ câu chuyện nấu ăn của bạn...</Text>
        </TouchableOpacity>

        {/* Attach Recipe Icon */}
        <TouchableOpacity onPress={handlePressRecipe} className="ml-3 p-1">
          <ChefHat size={24} color={isDark ? "#9CA3AF" : "#6B7280"} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
