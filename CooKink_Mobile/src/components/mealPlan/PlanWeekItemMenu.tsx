import React from 'react';
import { View, Text, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { CalendarDays, BookOpen, X, Trash2 } from 'lucide-react-native';

interface PlanWeekItemMenuProps {
  visible: boolean;
  onClose: () => void;
  onReschedule: () => void;
  onViewRecipe: () => void;
  onRemove: () => void;
  recipeTitle?: string;
  isDark: boolean;
}

export default function PlanWeekItemMenu({ visible, onClose, onReschedule, onViewRecipe, recipeTitle, isDark, onRemove }: PlanWeekItemMenuProps) {
  const iconColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/40 dark:bg-black/60 justify-end">
          <TouchableWithoutFeedback>
            <View className="bg-white dark:bg-slate-900 rounded-t-3xl pb-8 pt-4 px-4 shadow-xl">
              <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-6" />
              
              <View className="flex-row items-center justify-between mb-4 px-2">
                <Text className="text-lg font-bold text-gray-800 dark:text-slate-100 flex-1 mr-4" numberOfLines={1}>
                  {recipeTitle || 'Tùy chọn'}
                </Text>
                <TouchableOpacity onPress={onClose} className="p-2 bg-gray-100 dark:bg-slate-800 rounded-full">
                  <X size={20} color={iconColor} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onReschedule();
                }}
                className="flex-row items-center p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl mb-3"
              >
                <View className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-full items-center justify-center mr-4">
                  <CalendarDays size={20} color="#6366F1" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-gray-800 dark:text-slate-200">Chuyển ngày</Text>
                  <Text className="text-xs text-gray-500 dark:text-slate-400">Đổi ngày nấu món này</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onViewRecipe();
                }}
                className="flex-row items-center p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl"
              >
                <View className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-full items-center justify-center mr-4">
                  <BookOpen size={20} color="#10B981" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-gray-800 dark:text-slate-200">Xem công thức</Text>
                  <Text className="text-xs text-gray-500 dark:text-slate-400">Mở chi tiết món ăn</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onRemove();
                }}
                className="flex-row items-center p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl mt-3"
              >
                <View className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-full items-center justify-center mr-4">
                  <Trash2 size={20} color="#EF4444" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-red-500">Gỡ khỏi kế hoạch</Text>
                  <Text className="text-xs text-gray-500 dark:text-slate-400">Xoá món này khỏi lịch nấu</Text>
                </View>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
