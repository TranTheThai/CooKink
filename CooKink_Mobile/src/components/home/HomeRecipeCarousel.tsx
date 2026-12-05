import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { getRecipeId, getRecipeUrlId, listRecipes, type RecipeItem } from '../../services/recipes';
import RecipeCard from '../recipe/RecipeCard';
import { useAuth } from '../../context/AuthContext';

interface HomeRecipeCarouselProps {
  title: string;
  sort?: 'latest' | 'recommended' | string;
  data?: RecipeItem[];
  loading?: boolean;
  onPressViewAll?: () => void;
}

export default function HomeRecipeCarousel({ title, sort, data, loading: externalLoading, onPressViewAll }: HomeRecipeCarouselProps) {
  const router = useRouter();
  const { token } = useAuth();
  
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    if (data) {
      setItems(data);
      setLoading(externalLoading ?? false);
      return;
    }

    if (!sort) return;

    const fetchItems = async () => {
      try {
        setLoading(true);
        const res = await listRecipes({ sort, limit: 10 }, token);
        if (isMounted) {
          setItems(Array.isArray(res) ? res : res.data || []);
        }
      } catch (err) {
        console.warn(`Failed to fetch recipes for ${sort}:`, err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchItems();

    return () => {
      isMounted = false;
    };
  }, [sort, data, externalLoading, token]);

  if (loading && items.length === 0) {
    return (
      <View className="mb-6 pt-2">
        <View className="flex-row items-center justify-between px-4 mb-3">
          <Text className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</Text>
        </View>
        <View className="flex-row px-4 gap-x-4 overflow-hidden">
          {[1, 2, 3].map((i) => (
            <View key={i} className="w-[160px] h-[220px] rounded-[16px] bg-slate-200 dark:bg-slate-800" />
          ))}
        </View>
      </View>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <View className="mb-6 pt-2">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</Text>
        {onPressViewAll && (
          <TouchableOpacity onPress={onPressViewAll}>
            <Text className="text-sm font-semibold text-[#8670ff]">Xem tất cả</Text>
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        data={items}
        keyExtractor={(item) => getRecipeId(item) || Math.random().toString()}
        renderItem={({ item }) => (
          <View style={{ width: 160 }}>
            <RecipeCard
              recipe={item}
              variant="sm"
              onPress={() => {
                const id = getRecipeUrlId(item);
                if (id) router.push(`/recipe/${id}`);
              }}
            />
          </View>
        )}
      />
    </View>
  );
}
