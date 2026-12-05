import React from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { AppText } from './../ui/AppText';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { router } from 'expo-router';
import { CalendarDays, Home, Bell, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../src/context/ThemeContext';
import { useUnreadCount } from '../../../src/hooks/useUnreadCount';
import CreateOptionsBottomSheet from './CreateOptionsBottomSheet';

type IconProps = {
  color?: string;
  size?: number;
  strokeWidth?: number;
};

type TabRoute = BottomTabBarProps['state']['routes'][number];
type VisibleTabName = 'index' | 'notifications' | 'plan' | 'profile';

const VISIBLE_TABS: VisibleTabName[] = ['index', 'notifications', 'plan', 'profile'];
const CENTER_BUTTON_IMAGES: ImageSourcePropType[] = [
  require('../../../assets/ai/circleChatbot.png'),
  require('../../../assets/circleLogoCooKink.png'),
];
const CENTER_BUTTON_ROTATION_MS = 4000;
const CENTER_BUTTON_FADE_MS = 450;

const TAB_CONFIG: Record<VisibleTabName, { label: string; Icon: React.ComponentType<IconProps> }> =
{
  plan: { label: 'Kế hoạch', Icon: CalendarDays },
  index: { label: 'Trang chủ', Icon: Home },
  notifications: { label: 'Thông báo', Icon: Bell },
  profile: { label: 'Cá nhân', Icon: User },
};

const isVisibleTab = (name: string): name is VisibleTabName =>
  VISIBLE_TABS.includes(name as VisibleTabName);

const isOrderedVisibleRoute = (route: TabRoute | undefined): route is TabRoute => {
  if (!route) return false;
  return isVisibleTab(route.name);
};

const canUseLiquidGlass = () => {
  if (Platform.OS !== 'ios') return false;
  try {
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
};

function GlassSurface({
  children,
  style,
  tintColor = 'rgba(255, 255, 255, 1)',
  isDark = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tintColor?: string;
  isDark?: boolean;
}) {
  if (canUseLiquidGlass()) {
    return (
      <GlassView
        isInteractive
        tintColor={isDark ? 'rgba(0,0,0,0.6)' : tintColor}
        glassEffectStyle="regular"
        style={style}
      >
        {children}
      </GlassView>
    );
  }
  return (
    <View style={style} className="bg-white/85 dark:bg-slate-900/85">
      {children}
    </View>
  );
}

export function FloatingLiquidGlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { unreadCount } = useUnreadCount();
  const { isDark } = useTheme();
  const bottomOffset = Math.max(insets.bottom - 18, 4);
  const centerButtonOpacity = React.useRef(new Animated.Value(1)).current;
  const isImageTransitioningRef = React.useRef(false);
  const [centerButtonImageIndex, setCenterButtonImageIndex] = React.useState(0);
  const [isCreateSheetVisible, setCreateSheetVisible] = React.useState(false);
  const routesByName = new Map(state.routes.map((route) => [route.name, route]));
  const visibleRoutes = VISIBLE_TABS.map((name) => routesByName.get(name)).filter(
    isOrderedVisibleRoute,
  );

  const leftRoutes = visibleRoutes.slice(0, 2);
  const rightRoutes = visibleRoutes.slice(2);
  const activeRouteKey = state.routes[state.index]?.key;

  React.useEffect(() => {
    let isMounted = true;

    const transitionCenterButtonImage = () => {
      if (isImageTransitioningRef.current) return;
      isImageTransitioningRef.current = true;

      Animated.timing(centerButtonOpacity, {
        toValue: 0,
        duration: CENTER_BUTTON_FADE_MS,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!isMounted) return;
        if (!finished) {
          isImageTransitioningRef.current = false;
          centerButtonOpacity.setValue(1);
          return;
        }

        setCenterButtonImageIndex((prevIndex) => (prevIndex + 1) % CENTER_BUTTON_IMAGES.length);

        Animated.timing(centerButtonOpacity, {
          toValue: 1,
          duration: CENTER_BUTTON_FADE_MS,
          useNativeDriver: true,
        }).start(() => {
          if (!isMounted) return;
          isImageTransitioningRef.current = false;
        });
      });
    };

    const interval = setInterval(transitionCenterButtonImage, CENTER_BUTTON_ROTATION_MS);

    return () => {
      isMounted = false;
      clearInterval(interval);
      centerButtonOpacity.stopAnimation();
    };
  }, [centerButtonOpacity]);

  const renderTab = (route: TabRoute) => {
    const config = TAB_CONFIG[route.name as VisibleTabName];
    const options = descriptors[route.key]?.options;
    const isFocused = activeRouteKey === route.key;
    const color = isFocused ? (isDark ? '#818cf8' : '#7C5CFF') : isDark ? '#94A3B8' : '#4B5563';
    const Icon = config.Icon;

    const onPress = () => {
      if (route.name === 'plan') {
        router.push('/(main)/plan');
        return;
      }
      if (route.name === 'notifications') {
        router.push('/(main)/notifications');
        return;
      }

      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name, route.params);
      }
    };

    const onLongPress = () => {
      navigation.emit({ type: 'tabLongPress', target: route.key });
    };

    return (
      <Pressable
        key={route.key}
        accessibilityLabel={options?.tabBarAccessibilityLabel}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : undefined}
        onLongPress={onLongPress}
        onPress={onPress}
        className={`flex-1 h-[60px] rounded-full items-center justify-center gap-[3px] active:scale-95`}
      >
        <View>
          <Icon color={color} size={25} strokeWidth={isFocused ? 2.55 : 2.1} />
          {route.name === 'notifications' && unreadCount > 0 && (
            <View
              className="absolute -top-1.5 -right-1.5 bg-red-500 rounded-full min-w-[18px] h-[18px] items-center justify-center px-1 border-2 border-white dark:border-slate-800 z-10"
              style={{ elevation: 2 }}
            >
              <AppText weight="bold" className="text-white text-[10px]" style={{ lineHeight: 12 }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </AppText>
            </View>
          )}
        </View>
        <AppText
          numberOfLines={1}
          weight={isFocused ? 'bold' : 'regular'}
          style={{ color }}
          className={`max-w-full text-[12px] tracking-tight`}
        >
          {config.label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      className="absolute right-0 bottom-0 left-0 z-20 px-[14px]"
      style={{ paddingBottom: bottomOffset }}
    >
      <View className="h-[88px] justify-center">
        <View style={[styles.pillShadow, isDark && { shadowColor: '#000', shadowOpacity: 0.3 }]}>
          <GlassSurface
            style={[styles.pillGlass, isDark && { borderColor: 'rgba(255, 255, 255, 0.1)' }]}
            isDark={isDark}
          >
            <View className="flex-1 flex-row items-center px-[7px]">
              <View className="flex-1 flex-row items-center gap-[3px] min-w-0">
                {leftRoutes.map(renderTab)}
              </View>
              <View pointerEvents="none" className="w-[80px]" />
              <View className="flex-1 flex-row items-center gap-[3px] min-w-0">
                {rightRoutes.map(renderTab)}
              </View>
            </View>
          </GlassSurface>
        </View>

        <Pressable
          accessibilityLabel="Tạo nội dung"
          accessibilityRole="button"
          onPress={() => setCreateSheetVisible(true)}
          style={[
            styles.createButtonShadow,
            isDark && { shadowColor: '#818cf8', shadowOpacity: 0.3 },
          ]}
          className="absolute top-0 left-1/2 w-[76px] h-[76px] -ml-[38px] rounded-full active:scale-95"
        >
          <GlassSurface
            style={[
              styles.createButtonGlass,
              isDark && { borderColor: 'rgba(255, 255, 255, 0.1)' },
            ]}
            tintColor="rgba(255, 255, 255, 0.62)"
            isDark={isDark}
          >
            <View className="w-full h-full rounded-full overflow-hidden">
              <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFillObject, { opacity: centerButtonOpacity }]}
              >
                <Image
                  source={CENTER_BUTTON_IMAGES[centerButtonImageIndex]}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </Animated.View>
            </View>
          </GlassSurface>
        </Pressable>
      </View>
      <CreateOptionsBottomSheet 
        visible={isCreateSheetVisible} 
        onClose={() => setCreateSheetVisible(false)} 
      />
    </View>
  );
}

export default FloatingLiquidGlassTabBar;

const styles = StyleSheet.create({
  pillShadow: {
    height: 74,
    borderRadius: 37,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.13,
    shadowRadius: 22,
    elevation: 9,
  },
  pillGlass: {
    flex: 1,
    borderRadius: 37,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.78)',
  },
  createButtonShadow: {
    shadowColor: '#7C5CFF',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 12,
  },
  createButtonGlass: {
    flex: 1,
    borderRadius: 38,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.82)',
  },
});
