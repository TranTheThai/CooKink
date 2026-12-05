import 'react-native-gesture-handler';
import { Stack, useRouter, useSegments, useGlobalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Text, TextInput } from 'react-native';
import { useFonts } from 'expo-font';
import { NunitoSans_400Regular, NunitoSans_500Medium, NunitoSans_600SemiBold, NunitoSans_700Bold, NunitoSans_800ExtraBold, NunitoSans_900Black } from '@expo-google-fonts/nunito-sans';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { DancingScript_400Regular, DancingScript_600SemiBold, DancingScript_700Bold } from '@expo-google-fonts/dancing-script';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import * as SplashScreen from 'expo-splash-screen';
import '../global.css';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { AiChatProvider } from '../src/context/AiChatContext';
import * as Notifications from 'expo-notifications';

SplashScreen.preventAutoHideAsync();



// Set up foreground notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments() as string[];
  const router = useRouter();
  const { redirectTo } = useGlobalSearchParams<{ redirectTo?: string }>();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    
    // Protected routes configuration
    const isProtectedTab = segments[0] === '(tabs)' && (segments[1] === 'plan' || segments[1] === 'profile' || segments[1] === 'notifications');
    const isCreateRoute = segments[0] === 'create';
    const isProtected = isProtectedTab || isCreateRoute;

    if (!isAuthenticated && isProtected) {
      // Redirect to login when a guest tries to access a protected route
      const currentPath = `/${segments.join('/')}`;
      router.replace({
        pathname: '/(auth)/login',
        params: { redirectTo: currentPath }
      });
    } else if (isAuthenticated && inAuthGroup) {
      // Authenticated users shouldn't see auth screens
      if (typeof redirectTo === 'string' && redirectTo.startsWith('/') && !redirectTo.startsWith('//') && !redirectTo.includes('://')) {
        router.replace(redirectTo as any);
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [isAuthenticated, isLoading, segments, router, redirectTo]);

  useEffect(() => {
    // Handle notification tap when background/killed
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data) {
        const { targetType, targetId } = data;
        if (targetType === 'recipe' && targetId) {
          router.push(`/recipe/${targetId}`);
        } else if (targetType === 'post' && targetId) {
          router.push(`/(main)/posts/${targetId}`);
        } else if (targetType === 'user' && targetId) {
          router.push(`/(main)/users/${targetId}`);
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [router]);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(main)" options={{ headerShown: false }} />
      <Stack.Screen name="create" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="search-input" options={{ headerShown: false }} />
      <Stack.Screen name="search" options={{ headerShown: false }} />
      <Stack.Screen name="recipe/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="recipe/[id]/ratings" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    NunitoSans_400Regular,
    NunitoSans_500Medium,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    NunitoSans_900Black,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    DancingScript_400Regular,
    DancingScript_600SemiBold,
    DancingScript_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AiChatProvider>
              <RootLayoutNav />
            </AiChatProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
