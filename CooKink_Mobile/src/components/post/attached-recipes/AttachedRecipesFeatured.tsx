import React from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { type AttachedRecipesLayoutProps } from './types';
import RecipeCard from '../../recipe/RecipeCard';
import { getAttachedRecipeId } from './utils';

export default function AttachedRecipesFeatured({ recipes, postId }: AttachedRecipesLayoutProps) {
  const router = useRouter();

  if (!recipes || recipes.length === 0) return null;

  const firstRecipe = recipes[0];
  const remainingRecipes = recipes.slice(1);
  const firstId = getAttachedRecipeId(firstRecipe);

  return (
    <View className="gap-y-3">
      {/* Hero Card */}
      <RecipeCard 
        recipe={firstRecipe} 
        variant="lg" 
        onPress={() => {
          if (!firstId) return;
          if (postId) {
            router.push(`/(main)/posts/${postId}?focusRecipeId=${firstId}`);
          } else {
            router.push(`/recipe/${firstId}`);
          }
        }}
      />

      {/* Mini horizontal list for remaining */}
      {remainingRecipes.length > 0 && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          className="-mx-4 px-4"
          contentContainerStyle={{ gap: 12, paddingRight: 32 }}
        >
          {remainingRecipes.map((recipe, index) => {
            const id = getAttachedRecipeId(recipe);
            return (
              <View key={id || index.toString()} className="w-[140px]">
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
        </ScrollView>
      )}
    </View>
  );
}
