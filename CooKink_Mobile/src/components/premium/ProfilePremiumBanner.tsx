import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Crown } from 'lucide-react-native';
import { AppText } from '../ui/AppText';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { AuthUser } from '../../types/auth';
import { getIsPremiumUser } from '../../utils/premium';
import { useTheme } from '../../context/ThemeContext';

interface ProfilePremiumBannerProps {
  user: AuthUser | null;
}

export default function ProfilePremiumBanner({ user }: ProfilePremiumBannerProps) {
  const router = useRouter();
  const { isDark } = useTheme();
  const isPremium = getIsPremiumUser(user);

  if (isPremium) {
    return null;
  }

  return (
    <TouchableOpacity 
      activeOpacity={0.9} 
      onPress={() => router.push('/premium')}
      className="px-5 mb-4"
    >
      <LinearGradient
        colors={isDark ? ['#1e1b4b', '#0f172a', '#172554'] : ['#eef2ff', '#f8fafc', '#dbeafe']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 24,
          padding: 16,
          minHeight: 104,
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: isDark ? '#4c1d95' : '#ddd6fe',
        }}
      >
        <View className="w-12 h-12 rounded-full bg-white/80 dark:bg-[#2e1065]/60 border border-[#c4b5fd]/70 dark:border-[#7c3aed]/50 items-center justify-center mr-4 shadow-sm">
          <Crown size={24} color="#8B5CF6" />
        </View>
        <View className="flex-1 mr-2 justify-center">
          <AppText variant="heading" weight="bold" className="text-[17px] text-[#11103A] dark:text-white mb-0.5">Nâng cấp Premium</AppText>
          <AppText variant="body" weight="regular" className="text-slate-600 dark:text-slate-300 text-[13px] leading-5">
            Mở khóa nhiều ảnh hơn, AI nâng cao và quản lý công thức tốt hơn
          </AppText>
        </View>
        <View className="bg-white dark:bg-[#4f46e5] px-4 py-2.5 rounded-full shadow-sm border border-[#ddd6fe] dark:border-transparent">
          <AppText weight="bold" className="text-[#5b21b6] dark:text-white text-[13px]">Khám phá</AppText>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}
