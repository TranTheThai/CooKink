import { AppText } from '../ui/AppText';
import React from 'react';
import { View, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { Clock, Star, Heart, MoreVertical } from 'lucide-react-native';
import { type RecipeItem } from '../../services/recipes';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { getCookTimeText, getRatingText, getRecipeAuthor, getRecipeImage } from '../../utils/recipeFormat';
import UserAvatar from '../ui/UserAvatar';
import RecipeImage from './RecipeImage';

export type RecipeCardVariant = 'sm' | 'md' | 'lg' | 'auto';

type RecipeCardProps = {
  recipe: RecipeItem;
  variant?: RecipeCardVariant;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  className?: string;
  showOwnerMenu?: boolean;
  onMenuPress?: () => void;
};

export default function RecipeCard({
  recipe,
  variant = 'md',
  onPress,
  style,
  className = '',
  showOwnerMenu = false,
  onMenuPress,
}: RecipeCardProps) {
  const title = recipe.title || recipe.name || 'Công thức';
  const description = (recipe.description || '').trim();
  const image = getRecipeImage(recipe);
  const cookTime = getCookTimeText(recipe);
  const rating = getRatingText(recipe);
  const likeCount = recipe.saveCount || 0;
  
  const author = getRecipeAuthor(recipe);
  const authorName = author?.name || author?.displayName || author?.username || 'Đầu bếp CooKink';
  const authorAvatar = author?.avatar || author?.avatarUrl || '';
  const authorIsPremium = author?.premium?.isActive;

  const renderImage = (aspectClass: string) => (
    <View className={`${aspectClass} bg-gray-100 dark:bg-slate-800 relative w-full`}>
      <RecipeImage
        sourceUri={image}
        transform={cloudinaryPresets.card}
        className="w-full h-full absolute inset-0"
        resizeMode="cover"
      />
    </View>
  );

  if (variant === 'sm') {
    return (
      <TouchableOpacity 
        activeOpacity={0.8} 
        onPress={onPress}
        className={`bg-white dark:bg-slate-900 rounded-2xl overflow-hidden relative shadow-sm ${className}`}
        style={style}
      >
        <View className="aspect-square bg-gray-100 dark:bg-slate-800 relative w-full">
          <RecipeImage
            sourceUri={image}
            transform={cloudinaryPresets.card}
            className="w-full h-full absolute inset-0"
            resizeMode="cover"
          />
        </View>
        <View className="absolute inset-0 bg-black/30" />
        <View className="absolute bottom-0 left-0 right-0 p-3">
          <AppText weight="bold" className="text-white text-xs text-center leading-tight" numberOfLines={2}>
            {title}
          </AppText>
        </View>
      </TouchableOpacity>
    );
  }

  if (variant === 'md') {
    return (
      <TouchableOpacity 
        activeOpacity={0.8} 
        onPress={onPress}
        className={`bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800 shadow-sm ${className}`}
        style={style}
      >
        <View className="relative">
          {renderImage('aspect-[4/3]')}
          {showOwnerMenu && (
            <TouchableOpacity
              onPress={onMenuPress}
              activeOpacity={0.7}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/40 items-center justify-center backdrop-blur-sm"
            >
              <MoreVertical size={14} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
        
        <View className="p-3 gap-y-2">
          <AppText weight="bold" className="text-sm text-gray-800 dark:text-slate-100 leading-tight" numberOfLines={2}>
            {title}
          </AppText>

          <View className="flex-row items-center gap-x-2 pt-1 border-t border-gray-100 dark:border-slate-800 mt-1">
            <UserAvatar
              src={authorAvatar}
              name={authorName}
              size={28}
              isPremium={authorIsPremium}
              showCrown={false}
            />
            <AppText className="text-xs text-gray-500 dark:text-slate-400 flex-1 leading-tight" numberOfLines={1}>
              {authorName}
            </AppText>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  const isLg = variant === 'lg';
  const hasRating = Boolean(rating);
  const hasCookTime = Boolean(cookTime);
  const hasLikeCount = likeCount > 0 && isLg;
  const hasMeta = hasRating || hasCookTime || hasLikeCount;
  
  return (
    <TouchableOpacity 
      activeOpacity={0.8} 
      onPress={onPress}
      className={`bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800 shadow-sm ${className}`}
      style={style}
    >
      <View className="relative">
        {renderImage('aspect-[4/3]')}
        {showOwnerMenu && (
          <TouchableOpacity
            onPress={onMenuPress}
            activeOpacity={0.7}
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/40 items-center justify-center backdrop-blur-sm"
          >
            <MoreVertical size={16} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
      
      <View className="p-3 gap-y-2">
        <AppText weight="bold" className="text-base text-gray-800 dark:text-slate-100 leading-tight" numberOfLines={1}>
          {title}
        </AppText>
        
        {description ? (
          <AppText className="text-xs text-gray-500 dark:text-slate-400 leading-snug" numberOfLines={2}>
            {description}
          </AppText>
        ) : null}
        
        {hasMeta ? (
          <View className="flex-row items-center gap-x-2 flex-wrap">
            {hasRating ? (
              <View className="flex-row items-center gap-x-1.5 bg-gray-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-md">
                <Star size={14} color="#8670ff" fill="#8670ff" />
                <AppText weight="medium" className="text-xs text-gray-600 dark:text-slate-300">{rating}</AppText>
              </View>
            ) : null}
            
            {hasCookTime ? (
              <View className="flex-row items-center gap-x-1.5 bg-gray-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-md">
                <Clock size={14} color="#6B7280" />
                <AppText weight="medium" className="text-xs text-gray-600 dark:text-slate-300">{cookTime}</AppText>
              </View>
            ) : null}

            {hasLikeCount ? (
              <View className="flex-row items-center gap-x-1.5 bg-gray-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-md">
                <Heart size={14} color="#6B7280" />
                <AppText weight="medium" className="text-xs text-gray-600 dark:text-slate-300">{likeCount}</AppText>
              </View>
            ) : null}
          </View>
        ) : null}

        <View className="flex-row items-center gap-x-2 pt-2 border-t border-gray-100 dark:border-slate-800 mt-1">
          <UserAvatar
            src={authorAvatar}
            name={authorName}
            size={32}
            isPremium={authorIsPremium}
            showCrown={false}
          />
          <AppText weight="medium" className="text-sm text-gray-700 dark:text-slate-200 flex-1 leading-tight" numberOfLines={1}>
            {authorName}
          </AppText>
        </View>
      </View>
    </TouchableOpacity>
  );
}
