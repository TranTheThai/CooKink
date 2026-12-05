import React from 'react';
import { View, Text, TouchableOpacity, Modal, TouchableWithoutFeedback, Alert } from 'react-native';
import { Edit2, Trash2 } from 'lucide-react-native';
import type { Collection } from '../../services/collections';

type Props = {
  visible: boolean;
  onClose: () => void;
  collection: Collection | any | null;
  onEdit: (collection: any) => void;
  onDelete: (collection: any) => void;
};

export default function ProfileCollectionMenuModal({
  visible,
  onClose,
  collection,
  onEdit,
  onDelete,
}: Props) {
  if (!visible || !collection) return null;

  const handleDelete = () => {
    Alert.alert(
      'Xóa bộ sưu tập',
      `Bạn có chắc chắn muốn xóa bộ sưu tập "${collection.name}" không?`,
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Xóa', 
          style: 'destructive', 
          onPress: () => {
            onDelete(collection);
            onClose();
          } 
        }
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/40 justify-end">
          <TouchableWithoutFeedback>
            <View className="bg-white dark:bg-slate-900 rounded-t-3xl pt-2 pb-8 px-4">
              <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-6" />
              
              <Text className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2 px-2" numberOfLines={1}>
                {collection.name}
              </Text>
              <Text className="text-sm text-gray-500 dark:text-slate-400 mb-6 px-2">
                Tùy chọn bộ sưu tập
              </Text>
              
              <TouchableOpacity
                onPress={() => {
                  onEdit(collection);
                }}
                className="flex-row items-center p-4 rounded-2xl mb-2 bg-gray-50 dark:bg-slate-800"
              >
                <Edit2 size={20} color="#4B5563" />
                <Text className="text-base font-medium text-gray-700 dark:text-slate-200 ml-3">
                  Chỉnh sửa
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDelete}
                className="flex-row items-center p-4 rounded-2xl mb-2 bg-red-50 dark:bg-red-900/20"
              >
                <Trash2 size={20} color="#EF4444" />
                <Text className="text-base font-medium text-red-500 dark:text-red-400 ml-3">
                  Xóa bộ sưu tập
                </Text>
              </TouchableOpacity>

            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
