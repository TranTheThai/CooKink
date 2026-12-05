import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { listActiveCategories, type CategoryItem } from '../../services/recipes';

export default function HomeCategorySection() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const data = await listActiveCategories();
        if (isMounted) {
          setCategories(data || []);
          setError(false);
        }
      } catch (err) {
        console.warn('Failed to fetch categories:', err);
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <View className="mb-6 pt-2">
        <View className="flex-row items-center justify-between px-4 mb-3">
          <Text className="text-lg font-bold text-slate-900 dark:text-slate-100">Danh mục</Text>
        </View>
        <View className="flex-row px-4 gap-x-3 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className="w-[140px] h-[80px] rounded-[16px] bg-slate-200 dark:bg-slate-800" />
          ))}
        </View>
      </View>
    );
  }

  if (error || categories.length === 0) {
    return null;
  }

  const renderCategory = ({ item }: { item: CategoryItem }) => {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          router.push({
            pathname: '/search',
            params: {
              categoryId: item._id || item.id,
              categoryName: item.name,
            },
          });
        }}
        className="w-[140px] h-[80px] rounded-[16px] bg-slate-200 dark:bg-slate-800 overflow-hidden shadow-sm relative"
      >
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            className="absolute inset-0 w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <View className="absolute inset-0 w-full h-full bg-indigo-200 dark:bg-indigo-900" />
        )}
        {/* Dark overlay */}
        <View className="absolute inset-0 bg-black/40" />
        
        {/* Text container */}
        <View className="absolute bottom-0 left-0 right-0 p-2">
          <Text
            className="text-[13px] font-bold text-white leading-tight"
            numberOfLines={2}
          >
            {item.name}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View className="mb-6 pt-2">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text className="text-lg font-bold text-slate-900 dark:text-slate-100">Danh mục</Text>
        <TouchableOpacity
          onPress={() => {
            // Future feature: Xem tất cả danh mục
            router.push('/search');
          }}
        >
          <Text className="text-sm font-semibold text-[#8670ff]">Xem tất cả</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        data={categories}
        keyExtractor={(item) => item._id || item.id || item.name}
        renderItem={renderCategory}
      />
    </View>
  );
}
