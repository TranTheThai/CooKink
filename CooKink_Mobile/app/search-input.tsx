import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, X, Clock, ChevronLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';

export default function SearchInputScreen() {
  const [query, setQuery] = useState('');
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();
  
  // Safely extract search history from backend response if available
  const searchHistory = (user as any)?.searchHistory || [];

  const handleSearch = (searchQuery: string) => {
    const q = searchQuery.trim();
    if (!q) return;
    Keyboard.dismiss();
    router.push(`/search?query=${encodeURIComponent(q)}`);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white dark:bg-slate-950">
      <View className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex-row items-center gap-x-3">
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color={isDark ? "#e2e8f0" : "#374151"} />
        </TouchableOpacity>
        <View className="flex-1 flex-row items-center bg-gray-100 dark:bg-slate-800 rounded-full px-4 h-11 border border-gray-200 dark:border-slate-700">
          <Search size={18} color={isDark ? "#94a3b8" : "#6B7280"} />
          <TextInput
            className="flex-1 ml-3 text-base text-gray-900 dark:text-slate-100 pb-1"
            placeholder="Bạn muốn nấu món gì?"
            placeholderTextColor={isDark ? "#64748b" : "#9CA3AF"}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => handleSearch(query)}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} className="p-1">
              <X size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        {searchHistory.length > 0 ? (
          <View className="py-2">
            <View className="px-5 py-3">
              <Text className="text-gray-900 dark:text-slate-100 font-bold text-lg">Tìm kiếm gần đây</Text>
            </View>
            {searchHistory.map((item: any, index: number) => (
              <TouchableOpacity 
                key={index}
                className="flex-row items-center px-5 py-3 border-b border-gray-50 dark:border-slate-800 active:bg-gray-50 dark:active:bg-slate-800/50"
                onPress={() => handleSearch(item.keyword)}
              >
                <Clock size={18} color={isDark ? "#64748b" : "#9CA3AF"} />
                <Text className="flex-1 ml-3 text-gray-700 dark:text-slate-300 text-base">{item.keyword}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View className="py-10 px-6 items-center">
            <Text className="text-gray-500 dark:text-slate-400 text-center">Chưa có lịch sử tìm kiếm từ hệ thống</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
