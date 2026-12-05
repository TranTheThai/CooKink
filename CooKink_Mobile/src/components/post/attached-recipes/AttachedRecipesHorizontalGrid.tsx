import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { type AttachedRecipesLayoutProps } from './types';
import { getRecipeImage } from '../../../utils/recipeFormat';
import { cloudinaryPresets } from '../../../utils/cloudinary';
import { getAttachedRecipeId } from './utils';
import RecipeImage from '../../recipe/RecipeImage';

export default function AttachedRecipesHorizontalGrid({ recipes, postId }: AttachedRecipesLayoutProps) {
  const router = useRouter();

  if (!recipes || recipes.length === 0) return null;

  return (
    <View className="gap-y-3">
      {recipes.slice(0, 4).map((recipe, index) => {
        const id = getAttachedRecipeId(recipe);
        const title = recipe.title || recipe.name || 'Công thức';
        const description = (recipe.description || '').trim();
        const image = getRecipeImage(recipe);

        const isLastItem = index === 3;
        const remainingCount = recipes.length - 4;
        const showOverlay = isLastItem && remainingCount > 0;

        return (
          <TouchableOpacity
            key={id || index.toString()}
            activeOpacity={showOverlay ? 0.9 : 0.8}
            onPress={() => {
              if (!id) return;
              if (postId) {
                router.push(`/(main)/posts/${postId}?focusRecipeId=${id}`);
              } else {
                router.push(`/recipe/${id}`);
              }
            }}
            className="flex-row bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-gray-100 dark:border-slate-800 shadow-sm relative"
          >
            {/* Left: Image */}
            <View className="w-[100px] h-[100px] bg-gray-100 dark:bg-slate-800 relative">
              <RecipeImage
                sourceUri={image}
                transform={cloudinaryPresets.card}
                className="w-full h-full"
                resizeMode="cover"
              />
            </View>

            {/* Right: Info */}
            <View className="flex-1 p-3 justify-center">
              <Text 
                className="text-sm font-bold text-gray-800 dark:text-slate-100 leading-tight mb-1" 
                numberOfLines={2}
              >
                {title}
              </Text>
              {description ? (
                <Text 
                  className="text-xs text-gray-500 dark:text-slate-400 leading-snug" 
                  numberOfLines={2}
                >
                  {description}
                </Text>
              ) : null}
            </View>

            {/* Overlay */}
            {showOverlay && (
              <View className="absolute inset-0 bg-slate-900/60 dark:bg-black/70 flex-row items-center justify-center z-10">
                <Text className="text-white font-bold text-lg">
                  +{remainingCount} công thức khác
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
