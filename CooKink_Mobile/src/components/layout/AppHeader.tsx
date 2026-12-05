import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, Modal, Alert, TouchableWithoutFeedback } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { useMessageUnreadCount } from '../../../src/hooks/useMessageUnreadCount';
import UserAvatar from '../ui/UserAvatar';
import { MessageCircle, Search as SearchIcon, MoreVertical } from 'lucide-react-native';
import UserSidebar from './UserSidebar';
import { AppText } from '../ui/AppText';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { useTheme } from '../../../src/context/ThemeContext';

export type HomeTab = 'explore' | 'delicious';

export type AppHeaderMenuItem = {
  key: string;
  label: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  onPress: () => void;
};

interface AppHeaderProps {
  onOpenSidebar?: () => void;
  variant?: 'homeHero' | 'compact' | 'tabTitle';
  title?: string;
  activeTab?: HomeTab;
  onTabChange?: (tab: HomeTab) => void;
  menuItems?: AppHeaderMenuItem[];
}

export default function AppHeader({ 
  onOpenSidebar, 
  variant = 'compact',
  title = '',
  activeTab = 'explore',
  onTabChange,
  menuItems
}: AppHeaderProps) {
  const { isAuthenticated, user, isLoading, token } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { count: messageUnreadCount } = useMessageUnreadCount(token);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const { isDark } = useTheme();

  const handleOpenSidebar = () => {
    if (onOpenSidebar) {
      onOpenSidebar();
    } else {
      setSidebarVisible(true);
    }
  };

  const renderTopRow = (isHero: boolean) => (
    <View className={`px-5 flex-row items-center justify-between ${isHero ? 'mb-6' : ''}`}>
      {/* Left: Logo & Brand */}
      <View className="flex-row items-center">
        <Image 
          source={require('../../../assets/images/logoCooKink.png')} 
          style={{ width: isHero ? 44 : 34, height: isHero ? 44 : 34, marginRight: isHero ? 12 : 8 }}
          resizeMode="contain"
        />
        <View className="flex-row items-center">
          <AppText 
            variant="brand" weight="bold"
            className={`${isHero ? 'text-[30px]' : 'text-[26px]'} tracking-tight text-[#3b3146] dark:text-slate-100`}
            style={{ lineHeight: isHero ? 40 : 34, paddingTop: 4 }}
          >
            CooK
          </AppText>
          <MaskedView
            style={{ flexDirection: 'row' }}
            maskElement={
              <AppText 
                variant="brand" weight="bold"
                className={`${isHero ? 'text-[30px]' : 'text-[26px]'} tracking-tight text-black`}
                style={{ lineHeight: isHero ? 40 : 34, paddingTop: 4 }}
              >
                ink
              </AppText>
            }
          >
            <LinearGradient
              colors={['#6d59e8', '#cd8cff', '#9fd4ff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
            />
            <AppText 
              variant="brand" weight="bold"
              className={`${isHero ? 'text-[30px]' : 'text-[26px]'} tracking-tight opacity-0`}
              style={{ lineHeight: isHero ? 40 : 34, paddingTop: 4 }}
            >
              ink
            </AppText>
          </MaskedView>
        </View>
      </View>

      {/* Right: Actions */}
      <View className="flex-row items-center justify-end">
        {isLoading ? (
          <View className={`${isHero ? 'w-11 h-11' : 'w-9 h-9'} rounded-full bg-indigo-100/50`} />
        ) : !isAuthenticated ? (
          <TouchableOpacity onPress={() => router.push('/(auth)/login')} activeOpacity={0.8}>
            <LinearGradient
              colors={isHero ? (isDark ? ['#312e81', '#1e1b4b'] : ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.7)']) : ['#FF7AE8', '#8B5CF6', '#3BA4FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 24, 
                paddingHorizontal: isHero ? 20 : 16, 
                paddingVertical: isHero ? 10 : 8,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.8)',
                shadowColor: '#8B5CF6', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }
              }}
            >
              <AppText weight="bold" className={`${isHero && isDark ? 'text-indigo-200' : 'text-indigo-800'} text-[14px]`}>Đăng nhập</AppText>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <View className="flex-row items-center gap-x-3">
            {!isHero && (
              <TouchableOpacity 
                className="w-9 h-9 rounded-full bg-gray-50 dark:bg-slate-800 items-center justify-center border border-gray-100 dark:border-slate-700"
                onPress={() => router.push('/search-input')}
              >
                <SearchIcon size={20} color={isDark ? "#818cf8" : "#6366F1"} />
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              className={`${isHero ? 'w-11 h-11 bg-white/60 dark:bg-slate-800/80 border-white dark:border-slate-700' : 'w-9 h-9 bg-indigo-50 border-indigo-100 dark:bg-slate-800 dark:border-slate-700'} rounded-full items-center justify-center border`}
              onPress={() => router.push('/(main)/messages')}
            >
              <MessageCircle size={isHero ? 22 : 20} color={isDark && !isHero ? "#818cf8" : "#6366F1"} />
              {messageUnreadCount > 0 && (
                <View className="absolute -top-1.5 -right-1.5 bg-red-500 rounded-full min-w-[18px] h-[18px] items-center justify-center px-1 border-2 border-white dark:border-slate-800 z-10" style={{ elevation: 2 }}>
                  <AppText weight="bold" className="text-white text-[10px]" style={{ lineHeight: 12 }}>
                    {messageUnreadCount > 99 ? '99+' : messageUnreadCount}
                  </AppText>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleOpenSidebar}>
              <UserAvatar 
                src={user?.avatar || user?.avatarUrl} 
                name={user?.name || user?.displayName} 
                size={isHero ? 44 : 36} 
                isPremium={user?.premium?.isActive}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  const renderHomeNav = () => (
    <View className="px-5 flex-row items-center justify-between">
      <View className="flex-row items-center bg-white/60 dark:bg-slate-800/60 rounded-full p-2 border border-white dark:border-slate-700 shadow-sm" style={{ shadowColor: '#6366F1', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }}>
        <TouchableOpacity 
          onPress={() => onTabChange?.('explore')}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={activeTab === 'explore' ? ['#FF7AE8', '#8B5CF6', '#3BA4FF'] : ['transparent', 'transparent', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ paddingHorizontal: 20, paddingVertical: 14, borderRadius: 9999 }}
          >
            <AppText weight="bold" className={`text-[15px] ${activeTab === 'explore' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-indigo-800/70')}`}>Khám phá</AppText>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => onTabChange?.('delicious')}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={activeTab === 'delicious' ? ['#FF7AE8', '#8B5CF6', '#3BA4FF'] : ['transparent', 'transparent', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ paddingHorizontal: 20, paddingVertical: 14, borderRadius: 9999 }}
          >
            <AppText weight="bold" className={`text-[15px] ${activeTab === 'delicious' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-indigo-800/70')}`}>Món ngon</AppText>
          </LinearGradient>
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity 
        className="w-16 h-16 rounded-full bg-white/80 dark:bg-slate-800 items-center justify-center border border-white dark:border-slate-700"
        style={{ shadowColor: '#6366F1', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}
        onPress={() => router.push('/search-input')}
      >
        <SearchIcon size={28} color={isDark ? "#818cf8" : "#6366F1"} />
      </TouchableOpacity>
    </View>
  );

  const renderTabTitleRow = () => (
    <View className="px-5 flex-row items-center justify-between">
      <View className="w-10" />
      <AppText variant="heading" weight="bold" className="text-xl text-gray-900 dark:text-slate-100">{title}</AppText>
      <TouchableOpacity 
        className="w-10 h-10 items-end justify-center"
        onPress={() => setMenuVisible(true)}
      >
        <MoreVertical size={24} color={isDark ? '#e2e8f0' : '#1f2937'} />
      </TouchableOpacity>
    </View>
  );

  return (
    <>
      {variant === 'homeHero' && (
        <LinearGradient
          colors={isDark ? ['#312e81', '#4c1d95', '#1e3a8a'] : ['#FFB3EF', '#C4B0FA', '#9ED0FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ 
            paddingTop: Math.max(insets.top, 20), 
            paddingBottom: 24,
            borderBottomLeftRadius: 36,
            borderBottomRightRadius: 36,
            marginBottom: 16,
            shadowColor: '#8B5CF6', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }
          }}
        >
          {renderTopRow(true)}
          {renderHomeNav()}
        </LinearGradient>
      )}

      {variant === 'compact' && (
        <View 
          className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800"
          style={{ paddingTop: Math.max(insets.top, 12), paddingBottom: 12 }}
        >
          {renderTopRow(false)}
        </View>
      )}

      {variant === 'tabTitle' && (
        <View 
          className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800"
          style={{ paddingTop: Math.max(insets.top, 12), paddingBottom: 12 }}
        >
          {renderTabTitleRow()}
        </View>
      )}

      {/* Internal Sidebar fallback if not managed by parent. Only for headers with avatar. */}
      {variant !== 'tabTitle' && !onOpenSidebar && (
        <UserSidebar 
          visible={sidebarVisible} 
          onClose={() => setSidebarVisible(false)} 
        />
      )}

      {/* Dropdown Menu for TabTitle */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity className="flex-1" activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View 
            className="absolute right-4 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 min-w-[160px] overflow-hidden"
            style={{ top: Math.max(insets.top, 12) + 40, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 }}
          >
            {menuItems ? (
              menuItems.map((item) => (
                <TouchableOpacity 
                  key={item.key}
                  className="px-4 py-3 flex-row items-center active:bg-gray-50 dark:active:bg-slate-700"
                  onPress={() => {
                    setMenuVisible(false);
                    setTimeout(() => item.onPress(), 300);
                  }}
                >
                  {item.icon && <View className="mr-3">{item.icon}</View>}
                  <AppText className={`text-[15px] ${item.destructive ? 'text-red-500' : 'text-gray-800 dark:text-slate-200'}`}>
                    {item.label}
                  </AppText>
                </TouchableOpacity>
              ))
            ) : (
              <TouchableOpacity 
                className="px-4 py-3 active:bg-gray-50 dark:active:bg-slate-700"
                onPress={() => {
                  setMenuVisible(false);
                  setTimeout(() => {
                    Alert.alert('Thông báo', 'Thông tin về CooKink sẽ được cập nhật sau.');
                  }, 300);
                }}
              >
                <AppText className="text-gray-800 dark:text-slate-200 text-[15px]">Về chúng tôi</AppText>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}
