import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../../../src/context/ThemeContext';

export interface GradientHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export default function GradientHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  icon,
  rightElement,
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isDark } = useTheme();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  return (
    <LinearGradient
      colors={isDark ? ['#312e81', '#4c1d95', '#1e3a8a'] : ['#FFB3EF', '#C4B0FA', '#9ED0FF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        shadowColor: '#8B5CF6',
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        zIndex: 10,
      }}
    >
      {/* Spacer for status bar */}
      <View style={{ height: Math.max(insets.top, 12) }} />
      
      {/* Header Content */}
      <View className="flex-row items-center px-4 pb-4">
        {showBack ? (
          <TouchableOpacity
            onPress={handleBack}
            className="w-10 h-10 items-center justify-center -ml-2 mr-1 rounded-full active:bg-white/20 dark:active:bg-slate-800"
          >
            <ArrowLeft size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
        ) : (
          <View className="w-2" /> /* Small left padding if no back button */
        )}

        <View className="flex-1 items-start justify-center">
          <View className="flex-row items-center">
            <Text className="text-xl font-bold text-[#3b3146] dark:text-white mr-2">
              {title}
            </Text>
            {icon}
          </View>
          {subtitle ? (
            <Text className="text-xs text-[#524462] dark:text-slate-300">
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightElement && (
          <View className="items-end justify-center ml-2">
            {rightElement}
          </View>
        )}
      </View>
    </LinearGradient>
  );
}
