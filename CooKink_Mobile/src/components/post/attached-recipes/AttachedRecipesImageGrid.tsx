import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { type AttachedRecipesLayoutProps } from './types';
import RecipeCard from '../../recipe/RecipeCard';
import { getAttachedRecipeId } from './utils';

export default function AttachedRecipesImageGrid({ recipes, postId }: AttachedRecipesLayoutProps) {
  const router = useRouter();

  if (!recipes || recipes.length === 0) return null;

  return (
    <View className="flex-row flex-wrap justify-between gap-y-3">
      {recipes.map((recipe, index) => {
        const id = getAttachedRecipeId(recipe);
        
        return (
          <View key={id || index.toString()} style={{ width: '48.5%' }}>
            <RecipeCard 
              recipe={recipe} 
              variant="sm" 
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
      })}
    </View>
  );
}
