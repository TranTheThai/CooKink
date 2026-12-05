import React, { useState, useMemo } from 'react';
import { View, Text, Modal, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { X, Calendar } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { addRecipeToPlan, getLocalYYYYMMDD } from '../../services/mealPlan';
import { Button } from '../ui/Button';

interface AddToPlanModalProps {
  visible: boolean;
  onClose: () => void;
  recipeId: string;
  recipeTitle: string;
  onSuccess: () => void;
}

export default function AddToPlanModal({ visible, onClose, recipeId, recipeTitle, onSuccess }: AddToPlanModalProps) {
  const { isDark } = useTheme();
  const { token } = useAuth();
  
  const [selectedDate, setSelectedDate] = useState<string>(getLocalYYYYMMDD());
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Generate quick dates (Today, Tomorrow, + 5 days)
  const quickDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dateStr = getLocalYYYYMMDD(d);
      
      let label = '';
      if (i === 0) label = 'Hôm nay';
      else if (i === 1) label = 'Ngày mai';
      else {
        const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const dayName = days[d.getDay()];
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        label = `${dayName}, ${dd}/${mm}`;
      }
      
      dates.push({ date: dateStr, label });
    }
    return dates;
  }, []);

  const handleConfirm = async () => {
    if (!token) return;
    
    setIsSubmitting(true);
    try {
      await addRecipeToPlan(recipeId, selectedDate, token);
      Alert.alert('Thành công', 'Đã thêm món ăn vào kế hoạch!', [{ text: 'Đóng', onPress: () => {
        onSuccess();
        onClose();
      }}]);
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể thêm vào kế hoạch. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <TouchableOpacity className="flex-1" onPress={onClose} disabled={isSubmitting} />
        
        <View className="bg-white dark:bg-slate-900 rounded-t-3xl pt-6 pb-8 px-5">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-xl font-bold text-gray-900 dark:text-slate-100 flex-1 mr-4">Thêm vào kế hoạch</Text>
            <TouchableOpacity onPress={onClose} disabled={isSubmitting} className="p-2 -mr-2 bg-gray-100 dark:bg-slate-800 rounded-full">
              <X size={20} color={isDark ? "#cbd5e1" : "#4B5563"} />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-2xl mb-5">
            <View className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 items-center justify-center mr-3">
              <Calendar size={20} color={isDark ? "#a78bfa" : "#7c3aed"} />
            </View>
            <View className="flex-1">
              <Text className="text-gray-500 dark:text-slate-400 text-sm">Công thức</Text>
              <Text className="font-semibold text-gray-900 dark:text-slate-100" numberOfLines={1}>{recipeTitle}</Text>
            </View>
          </View>

          <Text className="text-base font-bold text-gray-800 dark:text-slate-200 mb-3">Chọn ngày</Text>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6 flex-row overflow-visible">
            {quickDates.map((item) => {
              const isSelected = selectedDate === item.date;
              return (
                <TouchableOpacity
                  key={item.date}
                  onPress={() => setSelectedDate(item.date)}
                  disabled={isSubmitting}
                  className={`px-4 py-2.5 rounded-full mr-3 border-2 ${isSelected ? 'bg-violet-50 dark:bg-violet-900/20 border-violet-500' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700'}`}
                >
                  <Text className={`font-medium ${isSelected ? 'text-violet-700 dark:text-violet-300' : 'text-gray-600 dark:text-slate-400'}`}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleConfirm}
            loading={isSubmitting}
            title="Xác nhận"
          />
        </View>
      </View>
    </Modal>
  );
}
