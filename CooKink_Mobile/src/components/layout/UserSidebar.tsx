import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Animated, Dimensions, TouchableWithoutFeedback, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import UserAvatar from '../ui/UserAvatar';
import { 
  X, User, BookOpen, Heart, Bell, MessageCircle, 
  Folder, Settings, HelpCircle, LogOut, Moon, Sun 
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../src/context/ThemeContext';
import { useUnreadCount } from '../../../src/hooks/useUnreadCount';
import { useMessageUnreadCount } from '../../../src/hooks/useMessageUnreadCount';

interface UserSidebarProps {
  visible: boolean;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

export default function UserSidebar({ visible, onClose }: UserSidebarProps) {
  const { unreadCount } = useUnreadCount();
  const { user, logout } = useAuth();
  const { isDark, themeMode, setThemeMode } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { count: messageUnreadCount } = useMessageUnreadCount();
  
  const [showModal, setShowModal] = useState(visible);
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const slideAnim = useRef(new Animated.Value(width)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setShowModal(true);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: width,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        })
      ]).start(() => {
        setShowModal(false);
      });
    }
  }, [visible, slideAnim, fadeAnim]);

  const handleClose = () => {
    onClose();
  };

  const handleNav = (path: string, isAlert = false, alertMsg = '') => {
    handleClose();
    setTimeout(() => {
      if (isAlert) {
        Alert.alert('Thông báo', alertMsg);
      } else {
        router.push(path as any);
      }
    }, 250);
  };

  const handleLogout = () => {
    handleClose();
    setTimeout(() => {
      logout();
    }, 250);
  };

  if (!showModal) return null;

  return (
    <Modal
      transparent
      visible={showModal}
      animationType="none"
      onRequestClose={handleClose}
    >
      <View className="flex-1 flex-row">
        {/* Dim backdrop */}
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View 
            style={{ opacity: fadeAnim }} 
            className="absolute inset-0 bg-black/50" 
          />
        </TouchableWithoutFeedback>

        {/* Sidebar Panel */}
        <Animated.View 
          style={{ transform: [{ translateX: slideAnim }] }}
          className="absolute right-0 top-0 bottom-0 w-4/5 max-w-[320px] bg-white dark:bg-slate-900 shadow-xl"
        >
          <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-5 pb-6 border-b border-gray-100 dark:border-slate-700 flex-row justify-between items-start bg-indigo-50/50 dark:bg-slate-800">
            <View className="flex-1 flex-row items-center">
              <UserAvatar 
                src={user?.avatar || user?.avatarUrl} 
                name={user?.name || user?.displayName} 
                size={56} 
                isPremium={user?.premium?.isActive}
              />
              <View className="ml-3 flex-1">
                <Text className="text-lg font-bold text-gray-800 dark:text-slate-100" numberOfLines={1}>
                  {user?.name || user?.displayName || 'Người dùng'}
                </Text>
                <Text className="text-sm text-gray-500 dark:text-slate-400" numberOfLines={1}>
                  @{user?.username || user?.id?.substring(0, 8) || 'user'}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleClose} className="p-2 -mr-2 bg-white dark:bg-slate-800 rounded-full border border-gray-100 dark:border-slate-700">
              <X size={20} color={isDark ? "#94A3B8" : "#6B7280"} />
            </TouchableOpacity>
          </View>

          <View className="flex-1 py-4">
            <NavItem 
              icon={<User size={22} color="#4B5563" />} 
              label="Trang hồ sơ" 
              onPress={() => handleNav('/(tabs)/profile')} 
            />
            <NavItem 
              icon={<BookOpen size={22} color="#4B5563" />} 
              label="Công thức của tôi" 
              onPress={() => handleNav('/profile/my-recipes')} 
            />
            <NavItem 
              icon={<Heart size={22} color={isDark ? "#94A3B8" : "#4B5563"} />} 
              label="Đã lưu & yêu thích" 
              onPress={() => handleNav('/profile/saved')} 
            />
            <View className="h-[1px] bg-gray-100 dark:bg-slate-800 my-2 mx-5" />
            <NavItem 
              icon={<Bell size={22} color={isDark ? "#94A3B8" : "#4B5563"} />} 
              label="Thông báo" 
              onPress={() => handleNav('/(main)/notifications')} 
              badgeCount={unreadCount}
            />
            <NavItem 
              icon={<MessageCircle size={22} color="#4B5563" />} 
              label="Tin nhắn" 
              onPress={() => handleNav('/(main)/messages')} 
              badgeCount={messageUnreadCount}
            />
            <NavItem 
              icon={<Folder size={22} color={isDark ? "#94A3B8" : "#4B5563"} />} 
              label="Bộ sưu tập" 
              onPress={() => handleNav('/profile/saved')} 
            />
            <View className="h-[1px] bg-gray-100 dark:bg-slate-800 my-2 mx-5" />
            <NavItem 
              icon={<Settings size={22} color={isDark ? "#94A3B8" : "#4B5563"} />} 
              label="Cài đặt" 
              onPress={() => handleNav('/(main)/settings')} 
            />
            <NavItem 
              icon={isDark ? <Moon size={22} color="#8B5CF6" /> : <Sun size={22} color="#4B5563" />} 
              label={`Giao diện: ${themeMode === 'light' ? 'Sáng' : themeMode === 'dark' ? 'Tối' : 'Theo thiết bị'}`} 
              onPress={() => setShowThemeSheet(true)} 
            />
            <NavItem 
              icon={<HelpCircle size={22} color={isDark ? "#94A3B8" : "#4B5563"} />} 
              label="Trợ giúp" 
              onPress={() => handleNav('', true, 'Tính năng trợ giúp sẽ ra mắt sau.')} 
            />
          </View>

          {/* Logout Button */}
          <View className="px-5 mb-8" style={{ paddingBottom: Math.max(insets.bottom, 20) }}>
            <TouchableOpacity 
              className="flex-row items-center py-3 px-4 bg-red-50 dark:bg-red-950/40 rounded-xl"
              onPress={handleLogout}
            >
              <LogOut size={22} color="#EF4444" />
              <Text className="ml-3 font-medium text-red-500 dark:text-red-400 text-base">Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Theme Bottom Sheet Overlay (renders over sidebar inside the same Modal) */}
        {showThemeSheet && (
          <View className="absolute inset-0 z-50 justify-end">
            <TouchableWithoutFeedback onPress={() => setShowThemeSheet(false)}>
              <View className="absolute inset-0 bg-black/40" />
            </TouchableWithoutFeedback>
            <View className="bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-8 shadow-lg">
              <Text className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4 text-center">Giao diện</Text>
              
              <TouchableOpacity 
                onPress={() => { setShowThemeSheet(false); setThemeMode('light'); }}
                className="flex-row items-center py-4 border-b border-gray-100 dark:border-slate-800"
              >
                <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium flex-1">Sáng</Text>
                {themeMode === 'light' && <Text className="text-primary font-bold">✓</Text>}
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => { setShowThemeSheet(false); setThemeMode('dark'); }}
                className="flex-row items-center py-4 border-b border-gray-100 dark:border-slate-800"
              >
                <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium flex-1">Tối</Text>
                {themeMode === 'dark' && <Text className="text-primary font-bold">✓</Text>}
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => { setShowThemeSheet(false); setThemeMode('system'); }}
                className="flex-row items-center py-4"
              >
                <Text className="text-base text-gray-800 dark:text-slate-200 ml-3 font-medium flex-1">Theo thiết bị</Text>
                {themeMode === 'system' && <Text className="text-primary font-bold">✓</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

function NavItem({ icon, label, onPress, badgeCount }: { icon: React.ReactNode; label: string; onPress: () => void; badgeCount?: number }) {
  return (
    <TouchableOpacity 
      className="flex-row items-center px-5 py-3.5 mb-1"
      onPress={onPress}
    >
      <View className="w-8 items-center">{icon}</View>
      <Text className="ml-3 text-[16px] font-medium text-gray-700 dark:text-slate-300 flex-1">{label}</Text>
      {badgeCount !== undefined && badgeCount > 0 && (
        <View className="bg-red-500 rounded-full min-w-[20px] h-[20px] items-center justify-center px-1">
          <Text className="text-white text-[11px] font-bold">
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
