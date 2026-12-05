import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, Text, Modal, TouchableOpacity, TouchableWithoutFeedback, 
  ActivityIndicator, FlatList, KeyboardAvoidingView, Platform
} from 'react-native';
import { X, CheckCircle2, Circle } from 'lucide-react-native';
import { listRecipes, RecipeItem, getRecipeId } from '../../services/recipes';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { getRecipeImage } from '../../utils/recipeFormat';
import RecipeImage from '../recipe/RecipeImage';

interface RecipePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (selectedIds: string[], selectedRecipes: RecipeItem[]) => void;
  initialSelectedIds?: string[];
  maxSelect?: number;
}

export default function RecipePickerModal({ 
  visible, 
  onClose, 
  onSelect, 
  initialSelectedIds = [],
  maxSelect = 3
}: RecipePickerModalProps) {
  const { token } = useAuth();
  const { isDark } = useTheme();
  
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [selectedRecipesMap, setSelectedRecipesMap] = useState<Record<string, RecipeItem>>({});

  const fetchMyRecipes = useCallback(async (pageNum: number, isRefresh = false) => {
    if (!token) return;
    try {
      const res = await listRecipes({ owner: 'me', page: pageNum, limit: 15 }, token);
      
      let newItems: RecipeItem[] = [];
      let nextHasMore = false;
      
      if (Array.isArray(res)) {
        newItems = res;
        nextHasMore = false;
      } else if (res?.data) {
        newItems = res.data;
        nextHasMore = !!res.pagination?.hasMore || (pageNum < (res.pagination?.totalPages || 1));
      }
      
      if (isRefresh) {
        setRecipes(newItems);
      } else {
        setRecipes(prev => [...prev, ...newItems]);
      }
      
      setHasMore(nextHasMore);
    } catch (e) {
      console.error(e);
    }
  }, [token]);

  useEffect(() => {
    if (visible) {
      setSelectedIds(initialSelectedIds);
      setLoading(true);
      fetchMyRecipes(1, true).finally(() => setLoading(false));
    } else {
      setRecipes([]);
      setPage(1);
      setHasMore(true);
    }
  }, [visible, fetchMyRecipes]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || loading) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchMyRecipes(nextPage, false);
    setLoadingMore(false);
  };

  const toggleSelect = (recipe: RecipeItem) => {
    const rId = getRecipeId(recipe);
    if (!rId) return;
    
    setSelectedIds(prev => {
      const isSelected = prev.includes(rId);
      if (isSelected) {
        return prev.filter(id => id !== rId);
      } else {
        if (prev.length >= maxSelect) {
          // Reached limit, replace the last one or just ignore. We'll ignore for better UX
          return prev;
        }
        return [...prev, rId];
      }
    });
    
    setSelectedRecipesMap(prev => {
      const newMap = { ...prev };
      newMap[rId] = recipe;
      return newMap;
    });
  };

  const handleConfirm = () => {
    const selectedList = selectedIds.map(id => selectedRecipesMap[id] || recipes.find(r => getRecipeId(r) === id)).filter(Boolean) as RecipeItem[];
    onSelect(selectedIds, selectedList);
    onClose();
  };

  const renderItem = ({ item }: { item: RecipeItem }) => {
    const rId = getRecipeId(item);
    if (!rId) return null;
    const isSelected = selectedIds.includes(rId);
    
    return (
      <TouchableOpacity 
        activeOpacity={0.7}
        onPress={() => toggleSelect(item)}
        className={`flex-row items-center px-5 py-3 border-b border-slate-100 dark:border-slate-800 ${isSelected ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''}`}
      >
        <RecipeImage
          sourceUri={getRecipeImage(item)}
          transform={cloudinaryPresets.thumb}
          className="w-16 h-16 rounded-xl bg-slate-200 dark:bg-slate-800"
          resizeMode="cover"
        />
        <View className="flex-1 ml-3 justify-center">
          <Text className="text-[15px] font-bold text-slate-900 dark:text-slate-100 mb-1" numberOfLines={2}>
            {item.title || 'Công thức chưa có tên'}
          </Text>
          <View className="flex-row items-center">
            <View className={`px-2 py-0.5 rounded text-[10px] ${item.isPublic ? 'bg-green-100 dark:bg-green-900' : 'bg-slate-200 dark:bg-slate-700'}`}>
              <Text className={`text-[10px] font-medium ${item.isPublic ? 'text-green-700 dark:text-green-300' : 'text-slate-600 dark:text-slate-300'}`}>
                {item.isPublic ? 'Công khai' : 'Nháp/Riêng tư'}
              </Text>
            </View>
          </View>
        </View>
        <View className="ml-3">
          {isSelected ? (
            <CheckCircle2 size={24} color="#8670ff" fill="#e0e7ff" />
          ) : (
            <Circle size={24} color={isDark ? "#475569" : "#cbd5e1"} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <TouchableWithoutFeedback onPress={onClose}>
          <View className="flex-1" />
        </TouchableWithoutFeedback>
        
        <View className="bg-white dark:bg-[#020617] rounded-t-3xl h-[85%] overflow-hidden flex-col">
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <TouchableOpacity onPress={onClose} className="p-1">
              <X size={24} color={isDark ? "#cbd5e1" : "#475569"} />
            </TouchableOpacity>
            <Text className="text-[17px] font-bold text-slate-900 dark:text-white">
              Chọn công thức ({selectedIds.length}/{maxSelect})
            </Text>
            <TouchableOpacity 
              onPress={handleConfirm}
              className="p-1"
            >
              <Text className="font-bold text-[#8670ff] text-[16px]">Xong</Text>
            </TouchableOpacity>
          </View>

          {/* List */}
          {loading ? (
            <View className="flex-1 justify-center items-center">
              <ActivityIndicator size="large" color="#8670ff" />
            </View>
          ) : (
            <FlatList
              data={recipes}
              keyExtractor={(item, idx) => getRecipeId(item) || idx.toString()}
              renderItem={renderItem}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.5}
              showsVerticalScrollIndicator={false}
              ListFooterComponent={
                loadingMore ? (
                  <View className="py-4 items-center">
                    <ActivityIndicator size="small" color="#8670ff" />
                  </View>
                ) : null
              }
              ListEmptyComponent={
                <View className="flex-1 justify-center items-center px-6 py-20 mt-10">
                  <Text className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">Chưa có công thức</Text>
                  <Text className="text-slate-500 dark:text-slate-400 text-center">
                    Bạn chưa có công thức nào để đính kèm. Hãy tạo một công thức mới!
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
}
