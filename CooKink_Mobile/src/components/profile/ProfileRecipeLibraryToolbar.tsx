import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Search, Sliders, X, ChevronDown } from 'lucide-react-native';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

export type ProfileRecipeFilter = 'all' | 'published' | 'draft';
export type ProfileRecipeSort = 'latest' | 'oldest' | 'rating' | 'views' | 'saves';

type Props = {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFilter: ProfileRecipeFilter;
  onFilterChange: (filter: ProfileRecipeFilter) => void;
  draftCount: number;
  totalCount: number;
  activeSort: ProfileRecipeSort;
  onSortPress: () => void;
  onFilterPress?: () => void;
  hideFilters?: boolean;
};

const SORT_LABELS: Record<ProfileRecipeSort, string> = {
  latest: 'Mới nhất',
  oldest: 'Cũ nhất',
  rating: 'Đánh giá cao',
  views: 'Xem nhiều',
  saves: 'Lưu nhiều',
};

export default function ProfileRecipeLibraryToolbar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  draftCount,
  totalCount,
  activeSort,
  onSortPress,
  onFilterPress,
  hideFilters = false,
}: Props) {
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (isSearchExpanded) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    } else {
      if (searchQuery) {
        onSearchChange('');
      }
    }
  }, [isSearchExpanded]);

  const toggleSearch = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsSearchExpanded(!isSearchExpanded);
  };

  const renderChip = (id: ProfileRecipeFilter, label: string, badgeCount?: number) => {
    const isActive = activeFilter === id;
    return (
      <TouchableOpacity
        key={id}
        onPress={() => onFilterChange(id)}
        className={`flex-row items-center px-4 py-2 rounded-full border mr-2 ${
          isActive 
            ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800' 
            : 'bg-white border-gray-200 dark:bg-slate-900 dark:border-slate-800'
        }`}
      >
        <Text
          className={`font-medium text-sm ${
            isActive 
              ? 'text-[#8670ff] dark:text-indigo-400' 
              : 'text-gray-600 dark:text-slate-400'
          }`}
        >
          {label}
        </Text>
        {badgeCount !== undefined && badgeCount > 0 && (
          <View className={`ml-1.5 px-1.5 py-0.5 rounded-full ${
            isActive ? 'bg-[#8670ff]' : 'bg-gray-200 dark:bg-slate-700'
          }`}>
            <Text className={`text-[10px] font-bold ${
              isActive ? 'text-white' : 'text-gray-600 dark:text-slate-300'
            }`}>
              {badgeCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View className="px-4 py-4 bg-white dark:bg-slate-950 border-b border-gray-100 dark:border-slate-800">


      {/* Expanded Search Bar Row */}
      {(isSearchExpanded || hideFilters) && (
        <View className="flex-row items-center mb-4">
          <View className="flex-1 flex-row items-center bg-gray-100 dark:bg-slate-900 rounded-2xl px-4 h-12 border border-transparent dark:border-slate-800 focus:border-indigo-200 dark:focus:border-indigo-800/50">
            <Search size={20} color="#9CA3AF" />
            <TextInput
              ref={inputRef}
              className="flex-1 ml-2 h-full text-base text-gray-900 dark:text-slate-100 font-medium"
              placeholder="Tìm món, nguyên liệu, hashtag..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={onSearchChange}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => onSearchChange('')} className="p-1">
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Chips & Search Icons Row */}
      {!hideFilters && (
        <View className="flex-row items-center mb-4">
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            className="flex-1 mr-2"
            contentContainerStyle={{ paddingRight: 16 }}
          >
            {renderChip('all', 'Tất cả')}
            {renderChip('published', 'Đã đăng')}
            {renderChip('draft', 'Bản nháp')}
          </ScrollView>

          <View className="flex-row items-center">
            <TouchableOpacity 
              onPress={toggleSearch} 
              className={`w-11 h-11 rounded-full items-center justify-center border ${
                isSearchExpanded 
                  ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800' 
                  : 'bg-gray-100 border-transparent dark:bg-slate-900 dark:border-slate-800'
              }`}
            >
              <Search size={22} color={isSearchExpanded ? "#8670ff" : "#4B5563"} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Sort Row */}
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-medium text-gray-500 dark:text-slate-400">
          {totalCount} công thức
        </Text>
        <TouchableOpacity 
          onPress={onSortPress}
          className="flex-row items-center"
        >
          <Text className="text-sm font-semibold text-gray-700 dark:text-slate-200 mr-1">
            {SORT_LABELS[activeSort]}
          </Text>
          <ChevronDown size={16} color="#4B5563" />
        </TouchableOpacity>
      </View>
    </View>
  );
}
