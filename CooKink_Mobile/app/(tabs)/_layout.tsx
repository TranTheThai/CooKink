import { AppText } from '../../src/components/ui/AppText';
import React from 'react';
import { Tabs } from 'expo-router';
import { Bell } from 'lucide-react-native';
import FloatingLiquidGlassTabBar from '../../src/components/navigation/FloatingLiquidGlassTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingLiquidGlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen 
        name="notifications" 
        options={{
          title: 'Notifications',
          tabBarIcon: ({ color, size }) => <Bell size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
