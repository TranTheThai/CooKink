import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Eye, EyeOff, Lock, CheckCircle2 } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { changePassword } from '../../../src/services/auth';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const { isDark } = useTheme();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Vui lòng điền đầy đủ các trường.');
      return false;
    }

    if (newPassword === currentPassword) {
      setError('Mật khẩu mới không được trùng mật khẩu hiện tại.');
      return false;
    }

    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ cái và số.');
      return false;
    }

    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu không khớp.');
      return false;
    }

    setError(null);
    return true;
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!validate()) return;
    if (!token) return;

    setIsLoading(true);
    try {
      await changePassword({ currentPassword, newPassword, confirmPassword }, token);
      
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      Alert.alert(
        'Thành công',
        'Mật khẩu của bạn đã được thay đổi thành công.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (err: any) {
      const msg = err?.data?.message || err?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-slate-950" edges={['bottom']}>
      <Stack.Screen 
        options={{
          title: 'Đổi mật khẩu',
          headerShown: true,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: isDark ? '#020617' : '#ffffff' },
          headerTintColor: isDark ? '#ffffff' : '#0f172a',
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <ChevronLeft size={24} color={isDark ? '#ffffff' : '#0f172a'} />
            </TouchableOpacity>
          ),
        }} 
      />

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
        keyboardVerticalOffset={100}
      >
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
        >
          <View className="items-center mb-8">
            <View className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-900/30 items-center justify-center mb-4">
              <Lock size={32} color="#8670ff" />
            </View>
            <Text className="text-xl font-bold text-slate-800 dark:text-slate-100 text-center">
              Bảo mật tài khoản
            </Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400 text-center mt-2">
              Thay đổi mật khẩu thường xuyên giúp bảo vệ tài khoản của bạn an toàn hơn.
            </Text>
          </View>

          {error && (
            <View className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl mb-6 border border-red-100 dark:border-red-900/30">
              <Text className="text-sm text-red-600 dark:text-red-400">{error}</Text>
            </View>
          )}

          {/* Current Password */}
          <View className="mb-5">
            <Text className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Mật khẩu hiện tại
            </Text>
            <View className="flex-row items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 h-12">
              <Lock size={18} color={isDark ? '#64748b' : '#94a3b8'} />
              <TextInput
                className="flex-1 ml-3 text-base text-slate-800 dark:text-slate-100 h-full"
                placeholder="Nhập mật khẩu hiện tại"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                secureTextEntry={!showCurrentPassword}
                value={currentPassword}
                onChangeText={(text) => {
                  setCurrentPassword(text);
                  if (error) setError(null);
                }}
              />
              <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                {showCurrentPassword ? (
                  <EyeOff size={20} color={isDark ? '#64748b' : '#94a3b8'} />
                ) : (
                  <Eye size={20} color={isDark ? '#64748b' : '#94a3b8'} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* New Password */}
          <View className="mb-5">
            <Text className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Mật khẩu mới
            </Text>
            <View className="flex-row items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 h-12">
              <Lock size={18} color={isDark ? '#64748b' : '#94a3b8'} />
              <TextInput
                className="flex-1 ml-3 text-base text-slate-800 dark:text-slate-100 h-full"
                placeholder="Nhập mật khẩu mới"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={(text) => {
                  setNewPassword(text);
                  if (error) setError(null);
                }}
              />
              <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                {showNewPassword ? (
                  <EyeOff size={20} color={isDark ? '#64748b' : '#94a3b8'} />
                ) : (
                  <Eye size={20} color={isDark ? '#64748b' : '#94a3b8'} />
                )}
              </TouchableOpacity>
            </View>
            <View className="mt-2 ml-1">
              <View className="flex-row items-center mb-1">
                <CheckCircle2 size={12} color={newPassword.length >= 8 ? '#10b981' : '#94a3b8'} />
                <Text className={`text-xs ml-1.5 ${newPassword.length >= 8 ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`}>
                  Ít nhất 8 ký tự
                </Text>
              </View>
              <View className="flex-row items-center">
                <CheckCircle2 size={12} color={/[A-Za-z]/.test(newPassword) && /\d/.test(newPassword) ? '#10b981' : '#94a3b8'} />
                <Text className={`text-xs ml-1.5 ${/[A-Za-z]/.test(newPassword) && /\d/.test(newPassword) ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`}>
                  Bao gồm cả chữ và số
                </Text>
              </View>
            </View>
          </View>

          {/* Confirm New Password */}
          <View className="mb-8">
            <Text className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Xác nhận mật khẩu mới
            </Text>
            <View className="flex-row items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 h-12">
              <Lock size={18} color={isDark ? '#64748b' : '#94a3b8'} />
              <TextInput
                className="flex-1 ml-3 text-base text-slate-800 dark:text-slate-100 h-full"
                placeholder="Nhập lại mật khẩu mới"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (error) setError(null);
                }}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                {showConfirmPassword ? (
                  <EyeOff size={20} color={isDark ? '#64748b' : '#94a3b8'} />
                ) : (
                  <Eye size={20} color={isDark ? '#64748b' : '#94a3b8'} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            className={`w-full h-12 rounded-xl items-center justify-center ${
              isLoading || !currentPassword || !newPassword || !confirmPassword
                ? 'bg-indigo-300 dark:bg-indigo-900/50'
                : 'bg-[#8670ff]'
            }`}
            disabled={isLoading || !currentPassword || !newPassword || !confirmPassword}
            onPress={handleSubmit}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white font-bold text-base">Cập nhật mật khẩu</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
