import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableWithoutFeedback, TouchableOpacity, ScrollView, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { X, Check } from 'lucide-react-native';
import { AppTextInput } from '../ui/AppTextInput';
import { AppButton } from '../ui/Button';
import {
  COLLECTION_ICONS,
  COLLECTION_COLORS,
  getCollectionIcon,
  getCollectionColorOption,
} from '../../constants/collectionAppearance';
import type { Collection } from '../../services/collections';

type Props = {
  visible: boolean;
  onClose: () => void;
  collection: Collection | any | null;
  onSave: (collectionId: string, payload: any) => Promise<void>;
};

export default function ProfileCollectionEditModal({
  visible,
  onClose,
  collection,
  onSave,
}: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconKey, setIconKey] = useState(COLLECTION_ICONS[0].key);
  const [colorKey, setColorKey] = useState(COLLECTION_COLORS[0].key);
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && collection) {
      setName(collection.name || '');
      setDescription(collection.description || '');
      setIconKey(getCollectionIcon(collection.iconKey).key);
      setColorKey(getCollectionColorOption(collection.colorKey).key);
      setIsPublic(Boolean(collection.isPublic));
    }
  }, [visible, collection]);

  const handleSave = async () => {
    if (!name.trim() || !collection) return;
    setLoading(true);
    try {
      await onSave(collection._id || collection.id!, {
        name: name.trim(),
        description: description.trim(),
        iconKey,
        colorKey,
        isPublic,
      });
      onClose();
    } catch (e) {
      // Error is handled by parent usually
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  const selectedColor = getCollectionColorOption(colorKey);
  const SelectedIcon = getCollectionIcon(iconKey).icon;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/40 justify-end"
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View className="absolute inset-0" />
        </TouchableWithoutFeedback>

        <View className="bg-white dark:bg-slate-900 rounded-t-3xl pt-2 pb-8 px-4 h-[85%]">
          <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-4" />
          
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-xl font-bold text-gray-900 dark:text-slate-100">
              Chỉnh sửa bộ sưu tập
            </Text>
            <TouchableOpacity onPress={onClose} disabled={loading} className="w-8 h-8 items-center justify-center rounded-full bg-gray-100 dark:bg-slate-800">
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="flex-1" keyboardShouldPersistTaps="handled">
            <View className="mb-6 items-center">
              <View className={`w-20 h-20 rounded-2xl items-center justify-center mb-2 ${selectedColor.classes.iconBox}`}>
                <SelectedIcon size={40} />
              </View>
            </View>

            <View className="mb-4">
              <Text className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Tên bộ sưu tập</Text>
              <AppTextInput
                value={name}
                onChangeText={setName}
                placeholder="Nhập tên..."
                editable={!loading}
              />
            </View>

            <View className="mb-4">
              <Text className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Mô tả (không bắt buộc)</Text>
              <AppTextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Nhập mô tả..."
                multiline
                numberOfLines={3}
                style={{ height: 80, textAlignVertical: 'top' }}
                editable={!loading}
              />
            </View>

            <View className="mb-4">
              <Text className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Màu sắc</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {COLLECTION_COLORS.map(color => {
                  const isSelected = color.key === colorKey;
                  return (
                    <TouchableOpacity
                      key={color.key}
                      onPress={() => setColorKey(color.key)}
                      className="items-center mr-4"
                    >
                      <View 
                        className={`w-10 h-10 rounded-full items-center justify-center mb-1 border-2 ${isSelected ? color.classes.ring : 'border-transparent'}`}
                        style={{ backgroundColor: color.hex }}
                      >
                        {isSelected && <Check size={16} color="#FFF" />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View className="mb-6">
              <Text className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Biểu tượng</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {COLLECTION_ICONS.map(icon => {
                  const IconComp = icon.icon;
                  const isSelected = icon.key === iconKey;
                  return (
                    <TouchableOpacity
                      key={icon.key}
                      onPress={() => setIconKey(icon.key)}
                      className={`w-12 h-12 rounded-xl items-center justify-center mr-3 border ${
                        isSelected ? selectedColor.classes.iconBox + ' border-transparent' : 'bg-gray-50 border-gray-200 dark:bg-slate-800 dark:border-slate-700'
                      }`}
                    >
                      <IconComp size={24} color={isSelected ? selectedColor.hex : '#9CA3AF'} />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View className="flex-row items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-2xl mb-6">
              <View>
                <Text className="text-base font-bold text-gray-900 dark:text-slate-100">Công khai</Text>
                <Text className="text-xs text-gray-500 dark:text-slate-400 mt-1">Cho phép mọi người xem bộ sưu tập này</Text>
              </View>
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: '#cbd5e1', true: '#8B5CF6' }}
                disabled={loading}
              />
            </View>
          </ScrollView>

          <View className="mt-4">
            <AppButton
              variant="primary"
              title="Lưu thay đổi"
              loading={loading}
              disabled={loading || !name.trim()}
              onPress={handleSave}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
