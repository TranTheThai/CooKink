import React from 'react';
import { View, Text, TouchableOpacity, Modal, TouchableWithoutFeedback, ScrollView } from 'react-native';
import { X, CheckCircle2 } from 'lucide-react-native';

export interface RescheduleDayOption {
  dateKey: string;
  label: string;
  isCurrent: boolean;
}

interface RescheduleDayModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectDay: (dateKey: string) => void;
  options: RescheduleDayOption[];
  recipeTitle?: string;
  isDark: boolean;
}

export default function RescheduleDayModal({ visible, onClose, onSelectDay, options, recipeTitle, isDark }: RescheduleDayModalProps) {
  const iconColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/40 dark:bg-black/60 justify-end">
          <TouchableWithoutFeedback>
            <View className="bg-white dark:bg-slate-900 rounded-t-3xl pt-4 pb-8 max-h-[80%] shadow-xl">
              <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-4" />
              
              <View className="px-4 mb-4">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xl font-bold text-gray-800 dark:text-slate-100 flex-1 mr-4">
                    Chọn ngày chuyển
                  </Text>
                  <TouchableOpacity onPress={onClose} className="p-2 bg-gray-100 dark:bg-slate-800 rounded-full">
                    <X size={20} color={iconColor} />
                  </TouchableOpacity>
                </View>
                <Text className="text-sm text-gray-500 dark:text-slate-400" numberOfLines={1}>
                  Món: <Text className="font-semibold text-gray-700 dark:text-slate-300">{recipeTitle || 'Công thức'}</Text>
                </Text>
              </View>

              <ScrollView className="px-4">
                {options.map((opt) => (
                  <TouchableOpacity
                    key={opt.dateKey}
                    onPress={() => !opt.isCurrent && onSelectDay(opt.dateKey)}
                    disabled={opt.isCurrent}
                    className={`flex-row items-center justify-between p-4 mb-3 rounded-2xl border ${
                      opt.isCurrent 
                        ? 'border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/50 dark:bg-indigo-900/10' 
                        : 'border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <Text className={`text-base font-medium ${
                      opt.isCurrent 
                        ? 'text-indigo-400 dark:text-indigo-500/70' 
                        : 'text-gray-800 dark:text-slate-200'
                    }`}>
                      {opt.label}
                    </Text>
                    
                    {opt.isCurrent && (
                      <View className="flex-row items-center">
                        <Text className="text-xs font-bold text-indigo-500 dark:text-indigo-400 mr-2">HIỆN TẠI</Text>
                        <CheckCircle2 size={18} color="#6366F1" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
