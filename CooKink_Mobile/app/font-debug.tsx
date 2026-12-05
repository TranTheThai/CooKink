import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { AppText } from '../src/components/ui/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function FontDebugScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 40, paddingHorizontal: 16 }}>
      <AppText variant="heading" weight="bold" className="text-2xl mb-6">Font Debugger</AppText>
      
      <View className="mb-6 p-4 bg-slate-100 rounded-xl">
        <AppText weight="bold" className="text-lg mb-2 text-slate-500">1. AppText Component</AppText>
        
        <View className="mb-4">
          <AppText className="text-xs text-slate-400">body regular</AppText>
          <AppText variant="body" weight="regular" className="text-lg">CooKink món ngon ẩm thực Việt 123</AppText>
          <AppText variant="body" weight="regular" className="text-lg">abcdef ghijklm nopqrst uvwxyz</AppText>
          <AppText variant="body" weight="regular" className="text-lg">Đăng nhập Đăng ký Công thức</AppText>
        </View>

        <View className="mb-4">
          <AppText className="text-xs text-slate-400">body semiBold</AppText>
          <AppText variant="body" weight="semiBold" className="text-lg">CooKink món ngon ẩm thực Việt 123</AppText>
          <AppText variant="body" weight="semiBold" className="text-lg">abcdef ghijklm nopqrst uvwxyz</AppText>
          <AppText variant="body" weight="semiBold" className="text-lg">Đăng nhập Đăng ký Công thức</AppText>
        </View>

        <View className="mb-4">
          <AppText className="text-xs text-slate-400">body bold</AppText>
          <AppText variant="body" weight="bold" className="text-lg">CooKink món ngon ẩm thực Việt 123</AppText>
          <AppText variant="body" weight="bold" className="text-lg">abcdef ghijklm nopqrst uvwxyz</AppText>
          <AppText variant="body" weight="bold" className="text-lg">Đăng nhập Đăng ký Công thức</AppText>
        </View>
        
        <View className="mb-4">
          <AppText className="text-xs text-slate-400">brand bold</AppText>
          <AppText variant="brand" weight="bold" className="text-2xl">CooKink món ngon ẩm thực Việt 123</AppText>
        </View>
      </View>

      <View className="mb-6 p-4 bg-slate-200 rounded-xl">
        <AppText weight="bold" className="text-lg mb-2 text-slate-500">2. Direct Text Component</AppText>
        
        <View className="mb-4">
          <Text style={{ fontSize: 12, color: '#94a3b8' }}>style={`{{`} fontFamily: 'NunitoSans_400Regular' {`}}`}</Text>
          <Text style={{ fontFamily: 'NunitoSans_400Regular', fontSize: 18 }}>CooKink món ngon ẩm thực Việt 123</Text>
          <Text style={{ fontFamily: 'NunitoSans_400Regular', fontSize: 18 }}>abcdef ghijklm nopqrst uvwxyz</Text>
          <Text style={{ fontFamily: 'NunitoSans_400Regular', fontSize: 18 }}>Đăng nhập Đăng ký Công thức</Text>
        </View>

        <View className="mb-4">
          <Text style={{ fontSize: 12, color: '#94a3b8' }}>style={`{{`} fontFamily: 'NunitoSans_700Bold' {`}}`}</Text>
          <Text style={{ fontFamily: 'NunitoSans_700Bold', fontSize: 18 }}>CooKink món ngon ẩm thực Việt 123</Text>
          <Text style={{ fontFamily: 'NunitoSans_700Bold', fontSize: 18 }}>abcdef ghijklm nopqrst uvwxyz</Text>
          <Text style={{ fontFamily: 'NunitoSans_700Bold', fontSize: 18 }}>Đăng nhập Đăng ký Công thức</Text>
        </View>

        <View className="mb-4">
          <Text style={{ fontSize: 12, color: '#94a3b8' }}>style={`{{`} fontFamily: 'DancingScript_700Bold' {`}}`}</Text>
          <Text style={{ fontFamily: 'DancingScript_700Bold', fontSize: 24 }}>CooKink món ngon ẩm thực Việt 123</Text>
        </View>
      </View>

    </ScrollView>
  );
}
