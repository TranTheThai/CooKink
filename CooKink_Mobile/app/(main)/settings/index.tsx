import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Image, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, User, Bell, Lock, 
  HelpCircle, LogOut, Moon, Sun, Edit3, UserX, Info, CheckCircle2 } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import * as Notifications from 'expo-notifications';
import { registerForPushNotificationsAsync, registerPushTokenOnBackend } from '../../../src/services/pushNotifications';
import { getMySettings, updateMySettings, UserSettings } from '../../../src/services/settings';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();
  const { isDark, themeMode, setThemeMode } = useTheme();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pushStatus, setPushStatus] = useState<string>('Đang kiểm tra...');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Notifications.getPermissionsAsync().then(({ status }) => {
      if (status === 'granted') setPushStatus('Đã cấp quyền OS');
      else if (status === 'denied') setPushStatus('Đã từ chối cấp quyền OS');
      else setPushStatus('Chưa cấu hình OS');
    });

    if (token) {
      getMySettings(token).then(data => {
        if (data) {
          setSettings(data);
        } else {
          // Defaults if fetch fails or none exists
          setSettings({
            notificationSettings: {
              pushEnabled: true,
              inAppEnabled: true,
              messageEnabled: true,
              socialEnabled: true,
            },
            privacySettings: {
              profileVisibility: 'public',
              allowMessagesFrom: 'everyone',
              showActivityStatus: true,
            }
          });
        }
        setLoading(false);
      });
    }
  }, [token]);

  const updateSettingField = async (section: 'notificationSettings' | 'privacySettings', field: string, value: any) => {
    if (!token || !settings) return;

    // Optimistic update
    const previousSettings = { ...settings };
    setSettings(prev => ({
      ...prev!,
      [section]: {
        ...prev![section],
        [field]: value
      }
    }));

    try {
      const result = await updateMySettings({
        [section]: { [field]: value }
      }, token);
      
      if (!result) {
        throw new Error('Failed to save');
      }
    } catch (err) {
      // Rollback
      setSettings(previousSettings);
      Alert.alert('Lỗi', 'Không thể lưu cài đặt, vui lòng thử lại.');
    }
  };

  // Kick out guests immediately
  if (!token) {
    return (
      <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center">
        <Stack.Screen options={{ title: 'Cài đặt' }} />
        <Text className="text-slate-500 mb-4">Vui lòng đăng nhập để xem cài đặt</Text>
        <TouchableOpacity 
          className="bg-[#8670ff] px-6 py-2 rounded-full"
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text className="text-white font-bold">Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleLogout = () => {
    Alert.alert(
      'Đăng xuất?',
      'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này?',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Đăng xuất', 
          style: 'destructive',
          onPress: async () => {
            setIsLoggingOut(true);
            try {
              await logout();
              router.replace('/');
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert('Lỗi', 'Không thể đăng xuất. Vui lòng thử lại.');
              setIsLoggingOut(false);
            }
          }
        }
      ]
    );
  };

  const handlePlaceholder = (title: string) => {
    Alert.alert('Tính năng đang phát triển', `${title} sẽ được cập nhật trong phiên bản tới!`);
  };

  const handleNotificationSettings = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') {
      Alert.alert('Thông báo', 'Bạn đã bật thông báo cho ứng dụng này.');
    } else {
      Alert.alert(
        'Bật thông báo',
        'Bạn có muốn nhận thông báo khi có lượt tương tác mới không?',
        [
          { text: 'Hủy', style: 'cancel' },
          { 
            text: 'Bật', 
            onPress: async () => {
              const pushToken = await registerForPushNotificationsAsync();
              if (pushToken && token) {
                await registerPushTokenOnBackend(pushToken, token);
                setPushStatus('Đã bật');
                Alert.alert('Thành công', 'Đã bật thông báo!');
              } else {
                Alert.alert('Lỗi', 'Vui lòng cấp quyền thông báo trong Cài đặt hệ thống.');
                setPushStatus('Đã tắt');
              }
            } 
          }
        ]
      );
    }
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50 dark:bg-slate-950">
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Custom Header */}
      <View className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex-row items-center">
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <ChevronLeft size={24} color={isDark ? "#ffffff" : "#0f172a"} />
        </TouchableOpacity>
        <Text className="text-[18px] font-bold text-slate-900 dark:text-white flex-1">
          Cài đặt
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Profile Card */}
        <View className="mt-4 mx-4 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
          <View className="flex-row items-center">
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800" />
            ) : (
              <View className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center">
                <User size={32} color={isDark ? "#94a3b8" : "#64748b"} />
              </View>
            )}
            <View className="ml-4 flex-1">
              <Text className="text-lg font-bold text-slate-900 dark:text-white" numberOfLines={1}>
                {user?.name || 'Người dùng CooKink'}
              </Text>
              <Text className="text-sm text-slate-500 dark:text-slate-400 mt-1" numberOfLines={1}>
                {user?.email || (user?.username ? `@${user.username}` : 'Chưa có thông tin email')}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity 
            className="mt-4 flex-row items-center justify-center bg-indigo-50 dark:bg-indigo-900/30 py-2.5 rounded-xl border border-indigo-100 dark:border-indigo-800/50"
            onPress={() => router.push('/(main)/settings/edit-profile')}
          >
            <Edit3 size={16} color="#8670ff" />
            <Text className="ml-2 font-semibold text-[#8670ff]">Chỉnh sửa hồ sơ</Text>
          </TouchableOpacity>
        </View>

        <View className="mt-6">
          <Text className="px-6 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Bảo mật
          </Text>
          <View className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
            <TouchableOpacity 
              className="flex-row items-center px-6 py-4"
              onPress={() => router.push('/(main)/settings/change-password')}
            >
              <View className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mr-3">
                <Lock size={18} color={isDark ? '#cbd5e1' : '#64748b'} />
              </View>
              <Text className="flex-1 text-base text-slate-700 dark:text-slate-300">Đổi mật khẩu</Text>
              <ChevronRight size={20} color={isDark ? '#475569' : '#cbd5e1'} />
            </TouchableOpacity>
          </View>
        </View>

        <View className="mt-6">
          <Text className="px-6 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Tuỳ chỉnh
          </Text>
          <View className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
            {/* Theme Toggle */}
            <TouchableOpacity 
              className="flex-row items-center px-6 py-4"
              onPress={() => {
                Alert.alert('Giao diện', 'Chọn chế độ hiển thị', [
                  { text: 'Sáng', onPress: () => setThemeMode('light') },
                  { text: 'Tối', onPress: () => setThemeMode('dark') },
                  { text: 'Theo thiết bị', onPress: () => setThemeMode('system') },
                  { text: 'Hủy', style: 'cancel' }
                ]);
              }}
            >
              <View className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-slate-800 items-center justify-center mr-3">
                {isDark ? (
                  <Moon size={18} color="#8670ff" />
                ) : (
                  <Sun size={18} color="#8670ff" />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-base text-slate-900 dark:text-slate-100">Giao diện</Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {themeMode === 'light' ? 'Sáng' : themeMode === 'dark' ? 'Tối' : 'Theo thiết bị'}
                </Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#475569" : "#cbd5e1"} />
            </TouchableOpacity>
          </View>
        </View>

        <View className="mt-6">
          <Text className="px-6 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Thông báo
          </Text>
          <View className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
            <TouchableOpacity 
              className="flex-row items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800"
              onPress={handleNotificationSettings}
            >
              <View className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-900/20 items-center justify-center mr-3">
                <Bell size={18} color="#f43f5e" />
              </View>
              <View className="flex-1">
                <Text className="text-base text-slate-900 dark:text-slate-100">Cấp quyền từ hệ thống</Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pushStatus}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#475569" : "#cbd5e1"} />
            </TouchableOpacity>

            <View className="flex-row items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Thông báo đẩy (Push)</Text>
              <Switch
                value={settings?.notificationSettings?.pushEnabled ?? true}
                onValueChange={(val) => updateSettingField('notificationSettings', 'pushEnabled', val)}
                trackColor={{ false: '#e2e8f0', true: '#8670ff' }}
                thumbColor={'#ffffff'}
              />
            </View>

            <View className="flex-row items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Thông báo trong ứng dụng</Text>
              <Switch
                value={settings?.notificationSettings?.inAppEnabled ?? true}
                onValueChange={(val) => updateSettingField('notificationSettings', 'inAppEnabled', val)}
                trackColor={{ false: '#e2e8f0', true: '#8670ff' }}
                thumbColor={'#ffffff'}
              />
            </View>

            <View className="flex-row items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Tin nhắn mới</Text>
              <Switch
                value={settings?.notificationSettings?.messageEnabled ?? true}
                onValueChange={(val) => updateSettingField('notificationSettings', 'messageEnabled', val)}
                trackColor={{ false: '#e2e8f0', true: '#8670ff' }}
                thumbColor={'#ffffff'}
              />
            </View>

            <View className="flex-row items-center px-6 py-4">
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Tương tác xã hội</Text>
              <Switch
                value={settings?.notificationSettings?.socialEnabled ?? true}
                onValueChange={(val) => updateSettingField('notificationSettings', 'socialEnabled', val)}
                trackColor={{ false: '#e2e8f0', true: '#8670ff' }}
                thumbColor={'#ffffff'}
              />
            </View>
          </View>
        </View>

        <View className="mt-6">
          <View className="px-6 mb-2">
            <Text className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Quyền riêng tư
            </Text>
            <Text className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              Một số thay đổi có thể ảnh hưởng ngay đến hồ sơ và tin nhắn.
            </Text>
          </View>
          <View className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
            <TouchableOpacity 
              className="flex-row items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800"
              onPress={() => {
                Alert.alert('Nhận tin nhắn từ', '', [
                  { text: 'Mọi người', onPress: () => updateSettingField('privacySettings', 'allowMessagesFrom', 'everyone') },
                  { text: 'Chỉ người theo dõi', onPress: () => updateSettingField('privacySettings', 'allowMessagesFrom', 'following') },
                  { text: 'Không ai', onPress: () => updateSettingField('privacySettings', 'allowMessagesFrom', 'none') },
                  { text: 'Hủy', style: 'cancel' }
                ])
              }}
            >
              <View className="flex-1">
                <Text className="text-base text-slate-900 dark:text-slate-100">Ai có thể nhắn tin cho tôi</Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {settings?.privacySettings?.allowMessagesFrom === 'everyone' ? 'Mọi người' : 
                   settings?.privacySettings?.allowMessagesFrom === 'following' ? 'Chỉ người theo dõi' : 'Không ai'}
                </Text>
              </View>
            </TouchableOpacity>

            <View className="flex-row items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Trang cá nhân Riêng tư</Text>
              <Switch
                value={settings?.privacySettings?.profileVisibility === 'private'}
                onValueChange={(val) => updateSettingField('privacySettings', 'profileVisibility', val ? 'private' : 'public')}
                trackColor={{ false: '#e2e8f0', true: '#8670ff' }}
                thumbColor={'#ffffff'}
              />
            </View>

            <View className="flex-row items-center px-6 py-4">
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Trạng thái hoạt động</Text>
              <Switch
                value={settings?.privacySettings?.showActivityStatus ?? true}
                onValueChange={(val) => updateSettingField('privacySettings', 'showActivityStatus', val)}
                trackColor={{ false: '#e2e8f0', true: '#8670ff' }}
                thumbColor={'#ffffff'}
              />
            </View>
          </View>
        </View>

        <View className="mt-6">
          <Text className="px-6 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Khác
          </Text>
          <View className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
            <TouchableOpacity 
              className="flex-row items-center px-6 py-4"
              onPress={() => handlePlaceholder('Trợ giúp')}
            >
              <View className="w-8 h-8 rounded-full bg-sky-50 dark:bg-sky-900/20 items-center justify-center mr-3">
                <HelpCircle size={18} color="#0ea5e9" />
              </View>
              <Text className="flex-1 text-base text-slate-900 dark:text-slate-100">Trợ giúp & Hỗ trợ</Text>
              <ChevronRight size={20} color={isDark ? "#475569" : "#cbd5e1"} />
            </TouchableOpacity>
          </View>
        </View>

        <View className="mt-6 mb-12">
          <View className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
            <TouchableOpacity 
              className="flex-row items-center px-6 py-4"
              onPress={handleLogout}
              disabled={isLoggingOut}
            >
              <View className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-900/20 items-center justify-center mr-3">
                <LogOut size={18} color="#ef4444" />
              </View>
              <Text className="flex-1 text-base font-medium text-red-500">
                {isLoggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text className="text-center text-xs text-slate-400 mt-4">
            CooKink Mobile v1.0.0
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
