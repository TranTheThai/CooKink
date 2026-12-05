import React, { useEffect, useRef } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, Animated, Dimensions, TouchableWithoutFeedback } from 'react-native';
import { useRouter } from 'expo-router';
import { ChefHat, PenSquare, Sparkles } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform } from 'react-native';

interface CreateOptionsBottomSheetProps {
  visible: boolean;
  onClose: () => void;
}

const { height } = Dimensions.get('window');

const canUseLiquidGlass = () => {
  if (Platform.OS !== 'ios') return false;
  try {
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
};

export default function CreateOptionsBottomSheet({ visible, onClose }: CreateOptionsBottomSheetProps) {
  const router = useRouter();
  const { isDark } = useTheme();
  const translateY = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 0,
          speed: 12,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: height,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [visible]);

  const handlePress = (route: string) => {
    onClose();
    setTimeout(() => {
      router.push(route as any);
    }, 300);
  };

  const ContentWrapper = ({ children, style }: any) => {
    if (canUseLiquidGlass()) {
      return (
        <GlassView
          isInteractive
          tintColor={isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.85)'}
          glassEffectStyle="regular"
          style={style}
        >
          {children}
        </GlassView>
      );
    }
    return (
      <View style={style} className="bg-white dark:bg-slate-900">
        {children}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.sheetContainer,
          { transform: [{ translateY }] }
        ]}
      >
        <ContentWrapper style={styles.sheetContent}>
          <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-6" />
          
          <Text className="text-xl font-bold text-center mb-6 text-gray-900 dark:text-white">
            Bạn muốn tạo gì hôm nay?
          </Text>

          <View className="gap-4 px-4 pb-10">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handlePress('/create')}
              className="flex-row items-center p-4 bg-purple-50 dark:bg-purple-500/10 rounded-2xl"
            >
              <View className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-500/20 items-center justify-center mr-4">
                <ChefHat size={24} color="#7C5CFF" />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">Tạo công thức</Text>
                <Text className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">Chia sẻ bí quyết nấu ăn của bạn</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handlePress('/(main)/posts/create')}
              className="flex-row items-center p-4 bg-blue-50 dark:bg-blue-500/10 rounded-2xl"
            >
              <View className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-500/20 items-center justify-center mr-4">
                <PenSquare size={24} color="#3B82F6" />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">Tạo bài viết</Text>
                <Text className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">Viết bài, hỏi đáp, chia sẻ mẹo</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handlePress('/ai' as any)}
              className="flex-row items-center p-4 bg-orange-50 dark:bg-orange-500/10 rounded-2xl"
            >
              <View className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-500/20 items-center justify-center mr-4">
                <Sparkles size={24} color="#F97316" />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">Trợ lý AI</Text>
                <Text className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">Trò chuyện với AI về ẩm thực</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ContentWrapper>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
  },
  sheetContent: {
    paddingTop: 16,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  }
});
