import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Sparkles, X } from 'lucide-react-native';
import { AppText } from '../ui/AppText';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { AuthUser } from '../../types/auth';
import { getIsPremiumUser } from '../../utils/premium';
import { useTheme } from '../../context/ThemeContext';

interface AIAssistantPremiumCardProps {
  user: AuthUser | null;
}

export default function AIAssistantPremiumCard({ user }: AIAssistantPremiumCardProps) {
  const router = useRouter();
  const { isDark } = useTheme();
  const isPremium = getIsPremiumUser(user);
  const [isVisible, setIsVisible] = useState(true);

  if (isPremium || !isVisible) {
    return null;
  }

  return (
    <View className="px-5 py-4 w-full">
      <LinearGradient
        colors={isDark ? ['#1e1b4b', '#0f172a', '#172554'] : ['#eef2ff', '#f8fafc', '#dbeafe']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 24,
          padding: 1,
          shadowColor: '#4f46e5',
          shadowOpacity: 0.1,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        <LinearGradient
          colors={['#7c3aed', '#4f46e5', '#2563eb']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 24, padding: 1.5 }}
        >
          <View className="bg-white dark:bg-slate-900 rounded-[22px] p-5 relative overflow-hidden">
            {/* Background Decoration */}
            <View className="absolute -right-6 -top-6 opacity-10 dark:opacity-20">
              <Sparkles size={120} color="#8B5CF6" />
            </View>

            <TouchableOpacity 
              className="absolute top-4 right-4 z-10 w-8 h-8 items-center justify-center rounded-full bg-gray-50 dark:bg-slate-800"
              onPress={() => setIsVisible(false)}
            >
              <X size={16} color={isDark ? '#94a3b8' : '#64748b'} />
            </TouchableOpacity>

            <View className="flex-row items-center mb-3">
              <AppText variant="heading" weight="bold" className="text-lg text-[#11103A] dark:text-white">Mở khóa AI Premium</AppText>
            </View>

            <AppText className="text-gray-600 dark:text-slate-300 text-sm mb-4 leading-5 pr-8">
              Trải nghiệm AI nấu ăn thông minh không giới hạn.
            </AppText>

            <View className="gap-y-2 mb-5">
              <View className="flex-row items-center gap-2">
                <Sparkles size={14} color="#8B5CF6" />
                <AppText className="text-gray-700 dark:text-slate-200 text-sm">Tạo công thức nhanh hơn</AppText>
              </View>
              <View className="flex-row items-center gap-2">
                <Sparkles size={14} color="#8B5CF6" />
                <AppText className="text-gray-700 dark:text-slate-200 text-sm">Gợi ý cá nhân hóa theo khẩu vị của bạn</AppText>
              </View>
              <View className="flex-row items-center gap-2">
                <Sparkles size={14} color="#8B5CF6" />
                <AppText className="text-gray-700 dark:text-slate-200 text-sm">Hoàn thiện công thức bằng AI</AppText>
              </View>
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity 
                activeOpacity={0.8} 
                onPress={() => router.push('/premium')}
                className="flex-1"
              >
                <LinearGradient
                  colors={['#7c3aed', '#4f46e5', '#2563eb']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={{ borderRadius: 999, paddingVertical: 12, alignItems: 'center' }}
                >
                  <AppText weight="bold" className="text-white text-[13px]">Dùng Premium</AppText>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setIsVisible(false)}
                className="flex-1 bg-white dark:bg-slate-800 rounded-full py-3 items-center justify-center border border-[#ddd6fe] dark:border-slate-700 shadow-sm"
              >
                <AppText weight="bold" className="text-slate-700 dark:text-slate-300 text-[13px]">Tiếp tục Free</AppText>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  );
}
