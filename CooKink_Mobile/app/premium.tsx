import React from 'react';
import { View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Crown, Check, ArrowLeft, Image as ImageIcon, Sparkles, FolderLock } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../src/context/ThemeContext';
import { AppText } from '../src/components/ui/AppText';

export default function PremiumPlanPage() {
  const router = useRouter();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const handleUpgrade = () => {
    Alert.alert('Thông báo', 'Thanh toán Premium sẽ được tích hợp sau.');
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingTop: insets.top, paddingBottom: 10, paddingHorizontal: 16, backgroundColor: isDark ? '#1e1b4b' : '#eef2ff' }} className="flex-row items-center border-b border-[#ddd6fe]/30 dark:border-[#4c1d95]/40">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 items-center justify-center mr-2 bg-white/50 dark:bg-black/20 rounded-full">
          <ArrowLeft size={20} color={isDark ? '#f8fafc' : '#11103A'} />
        </TouchableOpacity>
        <View className="flex-row items-center flex-1">
          <AppText variant="brand" weight="bold" className="text-xl text-[#11103A] dark:text-slate-100" style={{ lineHeight: 28, paddingTop: 2 }}>CooKink</AppText>
          <AppText variant="heading" weight="bold" className="text-xl text-[#11103A] dark:text-slate-100 ml-1.5">Premium</AppText>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Hero Section */}
        <LinearGradient
          colors={isDark ? ['#1e1b4b', '#0f172a', '#172554'] : ['#eef2ff', '#f8fafc', '#dbeafe']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="px-6 pt-8 pb-10 shadow-sm mb-6 border-b border-[#ddd6fe]/80 dark:border-[#4c1d95]/40"
          style={{ alignItems: 'center' }}
        >
          <View className="items-center w-full mt-6">
            <View className="w-20 h-20 rounded-full bg-white/80 dark:bg-[#2e1065]/60 border border-[#c4b5fd]/70 dark:border-[#7c3aed]/50 items-center justify-center mb-5 mt-6 shadow-sm">
              <Crown size={40} color="#8B5CF6" />
            </View>
            <View className="flex-row flex-wrap items-baseline justify-center mb-3">
              <AppText variant="heading" weight="black" className="text-3xl text-center text-[#11103A] dark:text-white tracking-tight">Nấu ăn thông minh hơn với </AppText>
              <AppText variant="brand" weight="bold" className="text-[34px]" style={{ lineHeight: 40, paddingTop: 4 }}>CooKink</AppText>
              <AppText variant="heading" weight="black" className="text-3xl text-[#11103A] dark:text-white ml-2 tracking-tight">Premium</AppText>
            </View>
            <AppText className="text-center text-slate-600 dark:text-slate-300 leading-6 px-2 text-[15px]">
              Mở khóa toàn bộ tính năng nâng cao, trải nghiệm nấu ăn cá nhân hóa và không giới hạn.
            </AppText>
            
            <View className="flex-row flex-wrap justify-center gap-2 mt-6 mb-10">
              <View className="flex-row items-center gap-1.5 rounded-full border border-[#ddd6fe] bg-[#f5f3ff] px-3.5 py-2 dark:border-[#5b21b6]/50 dark:bg-[#4c1d95]/30">
                <Sparkles size={14} color={isDark ? "#c4b5fd" : "#5b21b6"} />
                <AppText weight="semiBold" className="text-[12px] text-[#5b21b6] dark:text-[#c4b5fd]">Trợ lý AI</AppText>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-2 dark:border-[#1d4ed8]/50 dark:bg-[#1e3a8a]/30">
                <FolderLock size={14} color={isDark ? "#93c5fd" : "#1d4ed8"} />
                <AppText weight="semiBold" className="text-[12px] text-[#1d4ed8] dark:text-[#93c5fd]">Quản lý công thức</AppText>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full border border-[#c7d2fe] bg-white/80 px-3.5 py-2 dark:border-[#4f46e5]/50 dark:bg-[#312e81]/40">
                <Check size={14} color={isDark ? "#c7d2fe" : "#0f172a"} />
                <AppText weight="semiBold" className="text-[12px] text-[#0f172a] dark:text-[#c7d2fe]">Trải nghiệm cao cấp</AppText>
              </View>
            </View>
          </View>
        </LinearGradient>

        <View className="px-5 gap-y-6">
          {/* Free Plan */}
          <View className="bg-white/95 dark:bg-[#1e153b]/95 rounded-[31px] p-6 border border-[#ddd6fe] dark:border-[#4c1d95]/40 shadow-sm">
            <AppText variant="heading" weight="bold" className="text-slate-500 dark:text-slate-400 text-[14px] mb-1">Cơ bản</AppText>
            <View className="flex-row items-end mb-4">
              <AppText variant="heading" weight="extraBold" className="text-[36px] text-[#11103A] dark:text-white">0đ</AppText>
              <AppText variant="body" weight="medium" className="text-slate-500 dark:text-slate-400 mb-1.5 ml-1 text-[15px]">/tháng</AppText>
            </View>

            <View className="h-[1px] bg-slate-200/80 dark:bg-slate-700/80 mb-5 w-full" />

            <View className="gap-y-4 mb-2">
              <View className="flex-row items-start gap-3">
                <View className="bg-[#f5f3ff] dark:bg-[#4c1d95]/30 border border-[#ddd6fe] dark:border-[#5b21b6]/50 w-5 h-5 rounded-full items-center justify-center mt-0.5">
                  <Check size={13} color={isDark ? '#a855f7' : '#7c3aed'} strokeWidth={3} />
                </View>
                <View className="flex-1">
                  <AppText className="text-slate-700 dark:text-slate-300 text-[14px]">Hình ảnh món ăn: Giới hạn</AppText>
                </View>
              </View>
              <View className="flex-row items-start gap-3">
                <View className="bg-[#f5f3ff] dark:bg-[#4c1d95]/30 border border-[#ddd6fe] dark:border-[#5b21b6]/50 w-5 h-5 rounded-full items-center justify-center mt-0.5">
                  <Check size={13} color={isDark ? '#a855f7' : '#7c3aed'} strokeWidth={3} />
                </View>
                <View className="flex-1">
                  <AppText className="text-slate-700 dark:text-slate-300 text-[14px]">AI nấu ăn: Giới hạn</AppText>
                </View>
              </View>
              <View className="flex-row items-start gap-3">
                <View className="bg-[#f5f3ff] dark:bg-[#4c1d95]/30 border border-[#ddd6fe] dark:border-[#5b21b6]/50 w-5 h-5 rounded-full items-center justify-center mt-0.5">
                  <Check size={13} color={isDark ? '#a855f7' : '#7c3aed'} strokeWidth={3} />
                </View>
                <View className="flex-1">
                  <AppText className="text-slate-700 dark:text-slate-300 text-[14px]">Quản lý công thức: Cơ bản</AppText>
                </View>
              </View>
            </View>
          </View>

          {/* Premium Plan */}
          <View className="relative mt-2" style={{ shadowColor: isDark ? '#000' : '#4F46E5', shadowOpacity: isDark ? 0.5 : 0.2, shadowRadius: 28, shadowOffset: { width: 0, height: 28 } }}>
            <View className="absolute left-6 -top-3.5 z-20 shadow-sm" style={{ elevation: 5 }}>
              <LinearGradient
                colors={['#7c3aed', '#4f46e5', '#2563eb']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 }}
              >
                <AppText weight="bold" className="text-white text-[13px]">Phổ biến nhất</AppText>
              </LinearGradient>
            </View>

            <LinearGradient
              colors={['#7c3aed', '#4f46e5', '#2563eb']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: 32, padding: 1.5 }}
            >
              <LinearGradient
                colors={isDark ? ['#1e153b', '#120b29'] : ['#ffffff', '#faf9ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{ borderRadius: 31, padding: 24, paddingBottom: 28 }}
              >

                <AppText variant="heading" weight="black" className="text-[#11103A] dark:text-white text-[23px] leading-tight mt-3">Premium</AppText>
                <AppText variant="body" weight="medium" className="mt-1 text-[14px] text-slate-500 dark:text-slate-400 mb-4">Trải nghiệm CooKink không giới hạn</AppText>
                
                <View className="flex-row items-end mb-5">
                  <AppText variant="heading" weight="extraBold" className="text-[40px] bg-clip-text text-transparent" style={{ color: isDark ? '#a855f7' : '#6d59e8' }}>49.000đ</AppText>
                  <AppText variant="body" weight="medium" className="text-slate-500 dark:text-slate-400 mb-2.5 ml-1 text-[15px]">/tháng</AppText>
                </View>

                <View className="h-[1px] bg-slate-200/80 dark:bg-slate-700/80 mb-5 w-full" />

                <View className="gap-y-4 mb-8">
                  <View className="flex-row items-start gap-3">
                    <LinearGradient
                      colors={isDark ? ['#7c3aed', '#4f46e5'] : ['#6d59e8', '#cd8cff']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="w-5 h-5 rounded-full items-center justify-center mt-0.5"
                    >
                      <Check size={13} color="#ffffff" strokeWidth={4} />
                    </LinearGradient>
                    <View className="flex-1">
                      <AppText weight="medium" className="text-slate-900 dark:text-white text-[14px]">Hình ảnh món ăn: Nhiều hơn</AppText>
                    </View>
                  </View>
                  <View className="flex-row items-start gap-3">
                    <LinearGradient
                      colors={isDark ? ['#7c3aed', '#4f46e5'] : ['#6d59e8', '#cd8cff']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="w-5 h-5 rounded-full items-center justify-center mt-0.5"
                    >
                      <Check size={13} color="#ffffff" strokeWidth={4} />
                    </LinearGradient>
                    <View className="flex-1">
                      <AppText weight="medium" className="text-slate-900 dark:text-white text-[14px]">AI nấu ăn: Nâng cao</AppText>
                    </View>
                  </View>
                  <View className="flex-row items-start gap-3">
                    <LinearGradient
                      colors={isDark ? ['#7c3aed', '#4f46e5'] : ['#6d59e8', '#cd8cff']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="w-5 h-5 rounded-full items-center justify-center mt-0.5"
                    >
                      <Check size={13} color="#ffffff" strokeWidth={4} />
                    </LinearGradient>
                    <View className="flex-1">
                      <AppText weight="medium" className="text-slate-900 dark:text-white text-[14px]">Quản lý công thức: Chuyên sâu</AppText>
                    </View>
                  </View>
                  <View className="flex-row items-start gap-3">
                    <LinearGradient
                      colors={isDark ? ['#7c3aed', '#4f46e5'] : ['#6d59e8', '#cd8cff']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="w-5 h-5 rounded-full items-center justify-center mt-0.5"
                    >
                      <Check size={13} color="#ffffff" strokeWidth={4} />
                    </LinearGradient>
                    <View className="flex-1 flex-row items-center">
                      <AppText weight="medium" className="text-slate-900 dark:text-white text-[14px] mr-2">Ưu tiên tính năng mới</AppText>
                      <View className="bg-gradient-to-r from-[#6d59e8]/10 to-[#cd8cff]/10 dark:from-[#7c3aed]/20 dark:to-[#4f46e5]/20 px-2 py-0.5 rounded-full">
                        <AppText weight="bold" className="text-[#6d59e8] dark:text-[#c7d2fe] text-[10px] uppercase">Mới</AppText>
                      </View>
                    </View>
                  </View>
                </View>

                <TouchableOpacity activeOpacity={0.8} onPress={handleUpgrade}>
                  <LinearGradient
                    colors={['#7c3aed', '#4f46e5', '#2563eb']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
                  >
                    <AppText weight="bold" className="text-white text-[14px]">Nâng cấp ngay</AppText>
                  </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
            </LinearGradient>
          </View>

          {/* FAQ */}
          <View className="mt-8 mb-6">
            <AppText variant="heading" weight="bold" className="text-xl text-slate-900 dark:text-white mb-4 ml-1">Câu hỏi thường gặp</AppText>
            <View className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 gap-y-4">
              <View>
                <AppText variant="body" weight="semiBold" className="text-slate-800 dark:text-slate-200 mb-1">Tôi có thể hủy gói Premium bất kỳ lúc nào không?</AppText>
                <AppText variant="body" weight="regular" className="text-slate-600 dark:text-slate-400 text-sm leading-5">Có, bạn có thể quản lý và hủy gói đăng ký bất cứ lúc nào trong mục Cài đặt.</AppText>
              </View>
              <View className="h-[1px] bg-slate-100 dark:bg-slate-800" />
              <View>
                <AppText variant="body" weight="semiBold" className="text-slate-800 dark:text-slate-200 mb-1">Premium có áp dụng cho cả Web và Mobile không?</AppText>
                <AppText variant="body" weight="regular" className="text-slate-600 dark:text-slate-400 text-sm leading-5">Đúng vậy! Tài khoản Premium của bạn sẽ đồng bộ trên mọi nền tảng thiết bị.</AppText>
              </View>
              <View className="h-[1px] bg-slate-100 dark:bg-slate-800" />
              <View>
                <AppText variant="body" weight="semiBold" className="text-slate-800 dark:text-slate-200 mb-1">Thanh toán được xử lý như thế nào?</AppText>
                <AppText variant="body" weight="regular" className="text-slate-600 dark:text-slate-400 text-sm leading-5">Thanh toán được xử lý an toàn qua cổng thanh toán tích hợp, hỗ trợ nhiều phương thức phổ biến.</AppText>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
