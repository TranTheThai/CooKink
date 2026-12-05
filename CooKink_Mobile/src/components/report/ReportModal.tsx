import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, TouchableWithoutFeedback, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { X, CheckCircle2 } from 'lucide-react-native';
import { ReportReason, ReportTargetType, createReport } from '../../services/reports';

interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (isDuplicate?: boolean) => void;
  token: string;
  targetId: string;
  targetType: ReportTargetType;
}

const REASONS: { label: string; value: ReportReason }[] = [
  { label: 'Spam/lừa đảo', value: 'spam' },
  { label: 'Nội dung nhạy cảm', value: 'sensitive_content' },
  { label: 'Ngôn từ xúc phạm/quấy rối', value: 'harassment' },
  { label: 'Bạo lực hoặc thù ghét', value: 'violence_or_hate' },
  { label: 'Thông tin sai lệch', value: 'false_information' },
  { label: 'Thông tin món ăn nguy hiểm', value: 'dangerous_food_info' },
  { label: 'Vi phạm bản quyền', value: 'intellectual_property' },
  { label: 'Khác', value: 'other' },
];

export default function ReportModal({ visible, onClose, onSuccess, token, targetId, targetType }: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isNoteRequired = selectedReason === 'other';
  const isSubmitDisabled = !selectedReason || loading || (isNoteRequired && note.trim().length < 5);

  const handleClose = () => {
    if (!loading) {
      setSelectedReason(null);
      setNote('');
      setError('');
      onClose();
    }
  };

  const handleSubmit = async () => {
    if (isSubmitDisabled) return;
    
    setLoading(true);
    setError('');

    const res = await createReport(token, {
      reportTargetType: targetType,
      reportTargetId: targetId,
      reportReason: selectedReason,
      note: note.trim(),
    });

    setLoading(false);

    if (res.success || res.isDuplicate) {
      setSelectedReason(null);
      setNote('');
      onSuccess(res.isDuplicate);
    } else {
      setError(res.message || 'Không thể gửi báo cáo. Vui lòng thử lại.');
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View className="flex-1 bg-black/60 justify-center items-center px-4">
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl overflow-hidden max-h-[80%]"
            >
              {/* Header */}
              <View className="flex-row items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <Text className="text-lg font-bold text-slate-900 dark:text-white">Báo cáo nội dung</Text>
                <TouchableOpacity onPress={handleClose} className="p-1" disabled={loading}>
                  <X size={24} className="text-slate-500 dark:text-slate-400" />
                </TouchableOpacity>
              </View>

              <ScrollView className="px-5 py-4" showsVerticalScrollIndicator={false}>
                <Text className="text-sm text-slate-500 dark:text-slate-400 mb-4 leading-5">
                  Báo cáo của bạn sẽ được ẩn danh và gửi đến ban quản trị để xem xét.
                </Text>

                <View className="gap-y-3 mb-4">
                  {REASONS.map((item) => {
                    const isSelected = selectedReason === item.value;
                    return (
                      <TouchableOpacity
                        key={item.value}
                        onPress={() => {
                          setSelectedReason(item.value);
                          setError('');
                        }}
                        className={`flex-row items-center px-4 py-3 rounded-2xl border ${
                          isSelected 
                            ? 'bg-[#8670ff]/10 border-[#8670ff] dark:bg-[#8670ff]/20' 
                            : 'bg-slate-50 border-slate-100 dark:bg-slate-800 dark:border-slate-700'
                        }`}
                        disabled={loading}
                      >
                        <View className={`w-5 h-5 rounded-full border-2 items-center justify-center mr-3 ${
                          isSelected ? 'border-[#8670ff]' : 'border-slate-300 dark:border-slate-500'
                        }`}>
                          {isSelected && <View className="w-2.5 h-2.5 rounded-full bg-[#8670ff]" />}
                        </View>
                        <Text className={`text-[15px] ${
                          isSelected ? 'font-bold text-[#8670ff] dark:text-[#a594ff]' : 'text-slate-700 dark:text-slate-200'
                        }`}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Description Input */}
                {selectedReason && (
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Chi tiết bổ sung {isNoteRequired && <Text className="text-red-500">*</Text>}
                    </Text>
                    <TextInput
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-slate-900 dark:text-white min-h-[80px]"
                      placeholder={isNoteRequired ? "Vui lòng mô tả chi tiết (ít nhất 5 ký tự)..." : "Mô tả thêm (không bắt buộc)..."}
                      placeholderTextColor="#94A3B8"
                      multiline
                      textAlignVertical="top"
                      value={note}
                      onChangeText={(text) => {
                        setNote(text);
                        setError('');
                      }}
                      editable={!loading}
                    />
                  </View>
                )}

                {error ? (
                  <Text className="text-red-500 text-sm mb-4 font-medium text-center">{error}</Text>
                ) : null}

                <View className="h-6" />
              </ScrollView>

              {/* Footer Actions */}
              <View className="flex-row px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 gap-x-3">
                <TouchableOpacity 
                  onPress={handleClose} 
                  className="flex-1 py-3.5 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center"
                  disabled={loading}
                >
                  <Text className="font-bold text-slate-700 dark:text-slate-300">Huỷ</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={handleSubmit} 
                  className={`flex-1 py-3.5 rounded-full items-center justify-center flex-row ${
                    isSubmitDisabled ? 'bg-slate-300 dark:bg-slate-700' : 'bg-[#8670ff]'
                  }`}
                  disabled={isSubmitDisabled}
                >
                  {loading ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text className={`font-bold ${isSubmitDisabled ? 'text-slate-500 dark:text-slate-400' : 'text-white'}`}>
                      Gửi báo cáo
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
