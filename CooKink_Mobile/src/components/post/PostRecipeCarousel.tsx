import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Dimensions, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Clock, Star, Eye, Bookmark } from 'lucide-react-native';
import { type RecipeItem } from '../../services/recipes';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { getCookTimeText, getRatingText, getRecipeImage } from '../../utils/recipeFormat';
import RecipeImage from '../recipe/RecipeImage';

const { width: screenWidth } = Dimensions.get('window');
const cardWidth = screenWidth * 0.82;
const cardSpacing = 16;
const snapToInterval = cardWidth + cardSpacing;
const paddingHorizontal = (screenWidth - cardWidth) / 2;

type PostRecipeCarouselProps = {
  recipes: RecipeItem[];
  onPressRecipe?: (recipe: RecipeItem) => void;
  focusRecipeId?: string;
};

export default function PostRecipeCarousel({ recipes, onPressRecipe, focusRecipeId }: PostRecipeCarouselProps) {
  const initialIndex = React.useMemo(() => {
    if (!focusRecipeId || !recipes) return 0;
    const index = recipes.findIndex(r => (r._id || r.id) === focusRecipeId);
    return index !== -1 ? index : 0;
  }, [focusRecipeId, recipes]);

  const [activeIndex, setActiveIndex] = useState(initialIndex);

  if (!recipes || recipes.length === 0) {
    return null;
  }

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / snapToInterval);
    if (index !== activeIndex && index >= 0 && index < recipes.length) {
      setActiveIndex(index);
    }
  };

  const renderItem = ({ item, index }: { item: RecipeItem; index: number }) => {
    const title = item.title || item.name || 'Công thức';
    const image = getRecipeImage(item);
    const cookTime = getCookTimeText(item);
    const rating = getRatingText(item);
    const viewCount = item.viewCount || item.views || 0;
    
    let ingredientsInfo = '';
    if (item.ingredientItems && item.ingredientItems.length > 0) {
      const count = item.ingredientItems.filter(i => i.type !== 'section').length;
      ingredientsInfo = `${count} nguyên liệu`;
    } else if (item.ingredients && item.ingredients.length > 0) {
      ingredientsInfo = `${item.ingredients.length} nguyên liệu`;
    }

    const isActive = index === activeIndex;

    return (
      <View 
        style={{ 
          width: cardWidth, 
          marginRight: index === recipes.length - 1 ? 0 : cardSpacing,
          opacity: isActive ? 1 : 0.75,
          transform: [{ scale: isActive ? 1 : 0.96 }]
        }}
        className="transition-all duration-200"
      >
        <TouchableOpacity 
          activeOpacity={0.85} 
          onPress={() => onPressRecipe?.(item)}
          className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm"
        >
          <View className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 relative w-full">
            <RecipeImage
              sourceUri={image}
              transform={cloudinaryPresets.card}
              className="w-full h-full absolute inset-0"
              resizeMode="cover"
            />
          </View>
          
          <View className="p-3 gap-y-2">
            <Text className="text-base font-bold text-slate-800 dark:text-slate-100 leading-tight" numberOfLines={1}>
              {title}
            </Text>
            
            <View className="flex-row items-center gap-x-2 flex-wrap gap-y-2">
              {Boolean(rating) && (
                <View className="flex-row items-center gap-x-1 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md">
                  <Star size={12} color="#8670ff" fill="#8670ff" />
                  <Text className="text-xs text-slate-600 dark:text-slate-300 font-medium">{rating}</Text>
                </View>
              )}
              
              {Boolean(cookTime) && (
                <View className="flex-row items-center gap-x-1 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md">
                  <Clock size={12} color="#64748b" />
                  <Text className="text-xs text-slate-600 dark:text-slate-300 font-medium">{cookTime}</Text>
                </View>
              )}

              {viewCount > 0 && (
                <View className="flex-row items-center gap-x-1 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md">
                  <Eye size={12} color="#64748b" />
                  <Text className="text-xs text-slate-600 dark:text-slate-300 font-medium">{viewCount}</Text>
                </View>
              )}

              {Boolean(ingredientsInfo) && (
                <View className="flex-row items-center gap-x-1 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md">
                  <Bookmark size={12} color="#64748b" />
                  <Text className="text-xs text-slate-600 dark:text-slate-300 font-medium">{ingredientsInfo}</Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View className="my-4">
      <FlatList
        horizontal
        data={recipes}
        keyExtractor={(item, index) => item._id || item.id || `recipe-${index}`}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal }}
        snapToInterval={snapToInterval}
        decelerationRate="fast"
        onMomentumScrollEnd={handleScroll}
        disableIntervalMomentum={true}
        initialScrollIndex={initialIndex}
        getItemLayout={(data, index) => ({
          length: snapToInterval,
          offset: snapToInterval * index,
          index,
        })}
      />
      
      {recipes.length > 1 && (
        <View className="flex-row justify-center items-center mt-3 gap-x-1.5">
          {recipes.map((_, index) => (
            <View 
              key={`dot-${index}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === activeIndex 
                  ? 'w-4 bg-[#8670ff]' 
                  : 'w-1.5 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </View>
      )}
    </View>
  );
}
