import React, { useMemo } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { PaginatedList, type PaginatedListProps } from '../common/PaginatedList';
import {
  getRecipeId,
  type RecipeItem,
} from '../../services/recipes';
import {
  getCookTimeText,
  getRatingText,
} from '../../utils/recipeFormat';
import RecipeCard, { type RecipeCardVariant } from './RecipeCard';

type MasonryEntry<ItemT> = {
  item: ItemT;
  recipe: RecipeItem;
  key: string;
};

type MasonryColumns<ItemT> = MasonryEntry<ItemT>[][];

type RecipeMasonryListProps<ItemT> = Omit<
  PaginatedListProps<MasonryColumns<ItemT>>,
  'data' | 'renderItem' | 'keyExtractor' | 'numColumns' | 'columnWrapperStyle'
> & {
  data: ItemT[];
  variant?: RecipeCardVariant;
  getRecipe?: (item: ItemT) => RecipeItem | null | undefined;
  getItemKey?: (item: ItemT, index: number) => string | null | undefined;
  onPressRecipe?: (recipe: RecipeItem, item: ItemT) => void;
  renderOverlay?: (item: ItemT, recipe: RecipeItem) => React.ReactNode;
  gridStyle?: StyleProp<ViewStyle>;
  columnGap?: number;
  rowGap?: number;
  showOwnerMenu?: boolean;
  onPressRecipeOwnerMenu?: (recipe: RecipeItem, item: ItemT) => void;
};

const estimateCardWeight = (recipe: RecipeItem, variant: RecipeCardVariant) => {
  if (variant === 'sm' || variant === 'md') return 1;

  let weight = 1;
  const title = recipe.title || recipe.name || '';
  const description = (recipe.description || '').trim();
  const hasMeta = Boolean(
    getRatingText(recipe) ||
    getCookTimeText(recipe) ||
    (variant === 'lg' && recipe.saveCount)
  );

  if (title.length > 24) weight += 0.12;
  if (description) weight += description.length > 55 ? 0.34 : 0.2;
  if (hasMeta) weight += 0.16;

  return weight;
};

export default function RecipeMasonryList<ItemT>({
  data,
  variant = 'auto',
  getRecipe = (item) => item as unknown as RecipeItem,
  getItemKey,
  onPressRecipe,
  renderOverlay,
  gridStyle,
  columnGap = 12,
  rowGap = 12,
  showOwnerMenu,
  onPressRecipeOwnerMenu,
  ...listProps
}: RecipeMasonryListProps<ItemT>) {
  const columns = useMemo<MasonryColumns<ItemT>>(() => {
    const nextColumns: MasonryColumns<ItemT> = [[], []];
    const columnWeights = [0, 0];

    data.forEach((item, index) => {
      const recipe = getRecipe(item);
      if (!recipe) return;

      const key = getItemKey?.(item, index) || getRecipeId(recipe) || String(index);
      const targetColumn = columnWeights[0] <= columnWeights[1] ? 0 : 1;

      nextColumns[targetColumn].push({ item, recipe, key });
      columnWeights[targetColumn] += estimateCardWeight(recipe, variant);
    });

    return nextColumns;
  }, [data, getItemKey, getRecipe, variant]);

  const hasItems = columns.some((column) => column.length > 0);
  const listData = hasItems ? [columns] : [];

  return (
    <PaginatedList
      data={listData}
      keyExtractor={() => 'recipe-masonry-grid'}
      renderItem={({ item: itemColumns }) => (
        <View style={[styles.grid, { gap: columnGap }, gridStyle]}>
          {itemColumns.map((column, columnIndex) => (
            <View key={columnIndex} style={[styles.column, { gap: rowGap }]}>
              {column.map(({ item, recipe, key }) => (
                <View key={key} style={styles.cardSlot}>
                  <RecipeCard
                    recipe={recipe}
                    variant={variant}
                    showOwnerMenu={showOwnerMenu}
                    onMenuPress={
                      onPressRecipeOwnerMenu
                        ? () => onPressRecipeOwnerMenu(recipe, item)
                        : undefined
                    }
                    onPress={
                      onPressRecipe
                        ? () => onPressRecipe(recipe, item)
                        : undefined
                    }
                  />
                  {renderOverlay ? renderOverlay(item, recipe) : null}
                </View>
              ))}
            </View>
          ))}
        </View>
      )}
      {...listProps}
    />
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
  },
  column: {
    flex: 1,
  },
  cardSlot: {
    position: 'relative',
  },
});
