import React from 'react';
import { View, FlatList, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { type AttachedRecipesLayoutProps } from './types';
import RecipeCard from '../../recipe/RecipeCard';
import { getAttachedRecipeId } from './utils';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.75; // 75% of screen width
const SPACING = 12;
const SNAP_INTERVAL = CARD_WIDTH + SPACING;

export default function AttachedRecipesStack({ recipes, postId }: AttachedRecipesLayoutProps) {
  const router = useRouter();

  if (!recipes || recipes.length === 0) return null;

  return (
    <View className="-mx-4">
      <FlatList
        horizontal
        data={recipes}
        keyExtractor={(item, index) => {
          const id = getAttachedRecipeId(item);
          return id || index.toString();
        }}
        showsHorizontalScrollIndicator={false}
        snapToInterval={SNAP_INTERVAL}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 16, gap: SPACING }}
        renderItem={({ item }) => {
          const id = getAttachedRecipeId(item);
          return (
            <View style={{ width: CARD_WIDTH }}>
              <RecipeCard 
                recipe={item} 
                variant="md" 
                onPress={() => {
                  if (!id) return;
                  if (postId) {
                    router.push(`/(main)/posts/${postId}?focusRecipeId=${id}`);
                  } else {
                    router.push(`/recipe/${id}`);
                  }
                }}
              />
            </View>
          );
        }}
      />
    </View>
  );
}
