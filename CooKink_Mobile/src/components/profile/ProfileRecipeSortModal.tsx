import React from 'react';
import { View, Text, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { Check } from 'lucide-react-native';
import type { ProfileRecipeSort } from './ProfileRecipeLibraryToolbar';

type Props = {
  visible: boolean;
  onClose: () => void;
  activeSort: ProfileRecipeSort;
  onSelectSort: (sort: ProfileRecipeSort) => void;
};

const SORT_OPTIONS: { id: ProfileRecipeSort; label: string }[] = [
  { id: 'latest', label: 'Mới nhất' },
  { id: 'oldest', label: 'Cũ nhất' },
  { id: 'rating', label: 'Đánh giá cao' },
  { id: 'views', label: 'Xem nhiều' },
  { id: 'saves', label: 'Lưu nhiều' },
];

export default function ProfileRecipeSortModal({
  visible,
  onClose,
  activeSort,
  onSelectSort,
}: Props) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/40 justify-end">
          <TouchableWithoutFeedback>
            <View className="bg-white dark:bg-slate-900 rounded-t-3xl pt-2 pb-8 px-4">
              <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-6" />
              
              <Text className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4 px-2">
                Sắp xếp theo
              </Text>
              
              {SORT_OPTIONS.map((option) => {
                const isActive = activeSort === option.id;
                return (
                  <TouchableOpacity
                    key={option.id}
                    onPress={() => {
                      onSelectSort(option.id);
                      onClose();
                    }}
                    className={`flex-row items-center justify-between p-4 rounded-2xl mb-2 ${
                      isActive ? 'bg-indigo-50 dark:bg-indigo-900/20' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-base font-medium ${
                        isActive ? 'text-[#8670ff]' : 'text-gray-700 dark:text-slate-200'
                      }`}
                    >
                      {option.label}
                    </Text>
                    {isActive && <Check size={20} color="#8670ff" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
