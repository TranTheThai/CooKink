import React from 'react';
import { View, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { Crown, Check, X, Sparkles, Image as ImageIcon } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../ui/AppText';

interface CreateRecipePaywallModalProps {
  visible: boolean;
  onClose: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function CreateRecipePaywallModal({ visible, onClose }: CreateRecipePaywallModalProps) {
  const router = useRouter();
  const { isDark } = useTheme();

  const handleUpgrade = () => {
    onClose();
    router.push('/premium');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <TouchableOpacity className="flex-1" activeOpacity={1} onPress={onClose} />
        
        <View 
          className="bg-white dark:bg-slate-900 rounded-t-[32px] overflow-hidden"
          style={{ maxHeight: SCREEN_HEIGHT * 0.8 }}
        >
          {/* Drag Handle */}
          <View className="items-center pt-3 pb-2">
            <View className="w-12 h-1.5 rounded-full bg-gray-200 dark:bg-slate-700" />
          </View>

          <View className="px-6 pb-8">
            <View className="items-center mb-6 mt-2">
              <View className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-900/30 items-center justify-center mb-4">
                <Crown size={32} color="#8B5CF6" />
              </View>
              <AppText variant="heading" weight="bold" className="text-2xl text-center text-gray-900 dark:text-white mb-2">
                Bạn đã đạt giới hạn ảnh của gói Free
              </AppText>
              <AppText className="text-center text-gray-500 dark:text-slate-400 leading-5">
                Gói Free giới hạn số lượng ảnh có thể thêm vào công thức. Nâng cấp Premium để thêm nhiều ảnh hơn cho ảnh bìa, từng bước nấu và toàn bộ công thức.
              </AppText>
            </View>

            {/* Comparison */}
            <View className="flex-row gap-3 mb-8">
              {/* Free Plan */}
              <View className="flex-1 bg-gray-50 dark:bg-slate-800 rounded-2xl p-4 border border-gray-100 dark:border-slate-700">
                <AppText variant="heading" weight="bold" className="text-gray-500 dark:text-slate-400 mb-3 text-center">Gói Free</AppText>
                <View className="gap-y-3">
                  <View className="flex-row items-start gap-2">
                    <View className="mt-1"><X size={14} color="#9CA3AF" /></View>
                    <AppText className="text-sm text-gray-600 dark:text-slate-300 leading-tight flex-1">Ảnh công thức giới hạn</AppText>
                  </View>
                  <View className="flex-row items-start gap-2">
                    <View className="mt-1"><X size={14} color="#9CA3AF" /></View>
                    <AppText className="text-sm text-gray-600 dark:text-slate-300 leading-tight flex-1">AI giới hạn</AppText>
                  </View>
                </View>
              </View>

              {/* Premium Plan */}
              <View className="flex-1 bg-purple-50 dark:bg-purple-900/20 rounded-2xl p-4 border border-purple-200 dark:border-purple-500/30">
                <View className="flex-row justify-center items-center gap-1 mb-3">
                  <Crown size={14} color="#8B5CF6" />
                  <AppText variant="heading" weight="bold" className="text-purple-700 dark:text-purple-300 text-center">Premium</AppText>
                </View>
                <View className="gap-y-3">
                  <View className="flex-row items-start gap-2">
                    <View className="mt-1"><Check size={14} color="#8B5CF6" /></View>
                    <AppText weight="bold" className="text-sm text-purple-900 dark:text-purple-100 leading-tight flex-1">Thêm nhiều ảnh hơn</AppText>
                  </View>
                  <View className="flex-row items-start gap-2">
                    <View className="mt-1"><Sparkles size={14} color="#8B5CF6" /></View>
                    <AppText weight="bold" className="text-sm text-purple-900 dark:text-purple-100 leading-tight flex-1">AI hỗ trợ nâng cao</AppText>
                  </View>
                  <View className="flex-row items-start gap-2">
                    <View className="mt-1"><Check size={14} color="#8B5CF6" /></View>
                    <AppText weight="bold" className="text-sm text-purple-900 dark:text-purple-100 leading-tight flex-1">Quản lý chuyên sâu</AppText>
                  </View>
                </View>
              </View>
            </View>

            {/* Actions */}
            <TouchableOpacity activeOpacity={0.8} onPress={handleUpgrade} className="mb-3">
              <LinearGradient
                colors={['#FF7AE8', '#8B5CF6', '#3BA4FF']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{
                  borderRadius: 999,
                  paddingVertical: 16,
                  alignItems: 'center',
                }}
              >
                <AppText weight="bold" className="text-white text-lg">Nâng cấp Premium</AppText>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={onClose} className="py-4 items-center">
              <AppText weight="semiBold" className="text-gray-500 dark:text-slate-400 text-[15px]">Để sau</AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
