import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { TouchableOpacity, Platform } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

export default function MainLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const router = useRouter();
  
  return (
    <Stack 
      screenOptions={{ 
        headerStyle: { backgroundColor: isDark ? '#0f172a' : '#ffffff' },
        headerTintColor: isDark ? '#f1f5f9' : '#111827',
        headerShadowVisible: false,
        headerBackTitle: 'Trở lại',
      }}
    >
      <Stack.Screen 
        name="plan/index" 
        options={{ 
          title: 'Kế hoạch',
          headerLeft: () => (
            <TouchableOpacity 
              onPress={() => router.back()} 
              style={{ 
                flexDirection: 'row', 
                alignItems: 'center', 
                marginLeft: Platform.OS === 'ios' ? -8 : 0,
                marginRight: 16,
              }}
            >
              <ChevronLeft size={28} color={isDark ? '#f1f5f9' : '#111827'} />
            </TouchableOpacity>
          )
        }} 
      />
      <Stack.Screen name="messages/index" options={{ headerShown: false }} />
      <Stack.Screen name="messages/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="profile/my-recipes" options={{ title: 'Công thức của tôi' }} />
      <Stack.Screen name="profile/saved/index" options={{ title: 'Đã lưu' }} />
      <Stack.Screen name="profile/collections/[id]" options={{ title: 'Bộ sưu tập' }} />
    </Stack>
  );
}
