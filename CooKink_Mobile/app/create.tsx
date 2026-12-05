import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  BackHandler,
  Image,
} from 'react-native';
import { Stack, useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Plus,
  GripVertical,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  Camera,
  Image as ImageIcon,
  MoreVertical,
  Sparkles,
} from 'lucide-react-native';
import CreateRecipePaywallModal from '../src/components/premium/CreateRecipePaywallModal';
import { getIsPremiumUser } from '../src/utils/premium';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../src/context/AuthContext';
import {
  createRecipe,
  updateRecipe,
  getRecipe,
  deleteRecipe,
  listActiveCategories,
  getRecipeId,
  getRecipeUrlId,
  CategoryItem,
  RecipeIngredientItem,
  RecipeStep,
} from '../src/services/recipes';
import { uploadImageToCloudinary } from '../src/services/upload';
import { CLOUDINARY_FOLDERS } from '../src/constants/upload';
import ImageCropperModal from '../src/components/media/ImageCropperModal';
// Removed PanResponder
import { useTheme } from '../src/context/ThemeContext';
import { Button } from '../src/components/ui/Button';
import { useAiChat } from '../src/context/AiChatContext';
import { mapAiDraftToIngredientItems, mapAiDraftToSteps } from '../src/utils/aiRecipeDraftMapper';
import RecipeImage from '../src/components/recipe/RecipeImage';
import RecipeSmartCompletionModal, { NormalizeSmartCompletionData } from '../src/components/create-recipe/RecipeSmartCompletionModal';

const ActionMenuModal = ({ visible, onClose, onAction, title, icon: Icon }: any) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        activeOpacity={1}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <View className="bg-white dark:bg-slate-900 rounded-t-3xl pb-8 pt-4 px-4 shadow-lg">
          <View className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full self-center mb-6" />
          <TouchableOpacity
            className="flex-row items-center p-4 bg-red-50 dark:bg-red-500/10 rounded-2xl active:bg-red-100 dark:active:bg-red-500/20"
            onPress={() => {
              onClose();
              setTimeout(onAction, 300);
            }}
          >
            {Icon && <Icon size={20} color="#EF4444" />}
            <Text className="ml-3 font-semibold text-red-500 dark:text-red-400 text-base">
              {title}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default function CreateScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{ id?: string; fromAi?: string }>();
  const editId = params.id;
  const isEditMode = !!editId;
  const { draftRecipe, clearDraft } = useAiChat();
  const [persistedRecipeId, setPersistedRecipeId] = useState<string | null>(null);

  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();
  const { isDark } = useTheme();
  const isPremium = getIsPremiumUser(user);
  const MAX_IMAGES = isPremium ? 3 : 1;
  const MAX_STEP_IMAGES = isPremium ? 3 : 1;
  const MAX_TOTAL_IMAGES = isPremium ? 40 : 15;

  // Basic fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servingsRawText, setServingsRawText] = useState('');
  const [cookTimeMinStr, setCookTimeMinStr] = useState('');
  const [isPublic, setIsPublic] = useState(false);

  // Ingredients
  const [ingredientItems, setIngredientItems] = useState<RecipeIngredientItem[]>(() => {
    return isEditMode
      ? []
      : [{ id: Date.now().toString(), rawText: '', type: 'ingredient', order: 1 }];
  });

  // Steps
  const [steps, setSteps] = useState<(RecipeStep & { id: string })[]>(() => {
    return isEditMode
      ? []
      : [{ id: Date.now().toString() + '_step', text: '', stepImages: [], order: 1 }];
  });

  // Categories
  const [availableCategories, setAvailableCategories] = useState<CategoryItem[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);

  // Images
  const [localImages, setLocalImages] = useState<{ uri: string; isCover: boolean }[]>([]);

  type CropperTarget = 'recipe' | { stepId: string } | null;
  const [cropperVisible, setCropperVisible] = useState(false);
  const [cropperImageUri, setCropperImageUri] = useState<string | null>(null);
  const [cropperTarget, setCropperTarget] = useState<CropperTarget>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingRecipe, setIsLoadingRecipe] = useState(isEditMode);
  const [isDirty, setIsDirty] = useState(false);
  const [activeIngredientMenu, setActiveIngredientMenu] = useState<string | null>(null);
  const [activeStepMenu, setActiveStepMenu] = useState<string | null>(null);
  const markDirty = () => setIsDirty(true);

  const navigation = useNavigation();

  // AI Smart Completion State
  const [isAiModalVisible, setIsAiModalVisible] = useState(false);

  const buildCurrentRecipeDraftData = () => ({
    title,
    description,
    servings: servingsRawText,
    cookTimeMin: cookTimeMinStr.trim() || undefined,
    ingredientItems: ingredientItems.map((item) => ({
      rawText: item.rawText,
      type: item.type,
      order: item.order,
    })),
    steps: steps.map((step) => ({
      text: step.text,
      order: step.order,
    })),
  });

  const handleAiApply = (data: NormalizeSmartCompletionData, mode: 'append' | 'replace' | 'smart') => {
    setIsAiModalVisible(false);
    
    // Wait for modal and alert to finish dismissing on iOS before updating states
    setTimeout(() => {
      markDirty();

      if (mode === 'replace') {
        if (data.title) setTitle(data.title);
        if (data.description) setDescription(data.description);
        if (data.servings) setServingsRawText(data.servings);
        if (data.cookTimeMin) setCookTimeMinStr(String(data.cookTimeMin));
      
      if (data.ingredientItems && data.ingredientItems.length > 0) {
        setIngredientItems(
          data.ingredientItems.map((item, index) => ({
            id: Date.now().toString() + '_' + index,
            rawText: item.rawText,
            type: item.type as any || 'ingredient',
            order: index + 1,
          }))
        );
      }
      
      if (data.steps && data.steps.length > 0) {
        setSteps(
          data.steps.map((step, index) => ({
            id: Date.now().toString() + '_step_' + index,
            text: step.text,
            stepImages: [],
            order: index + 1,
          }))
        );
      }
    } else if (mode === 'append' || mode === 'smart') {
      // For basic fields, always replace if empty. For append, append description. 
      if (data.title && (!title || mode === 'smart')) setTitle(data.title);
      if (data.servings && (!servingsRawText || mode === 'smart')) setServingsRawText(data.servings);
      if (data.cookTimeMin && (!cookTimeMinStr || mode === 'smart')) setCookTimeMinStr(String(data.cookTimeMin));
      
      if (data.description) {
        if (!description) setDescription(data.description);
        else if (mode === 'append') setDescription(description + '\n\n' + data.description);
        else setDescription(data.description); // smart replace
      }
      
      if (data.ingredientItems && data.ingredientItems.length > 0) {
        const hasExistingIngredients = ingredientItems.length > 1 || (ingredientItems[0] && (ingredientItems[0].rawText || '').trim() !== '');
        
        if (!hasExistingIngredients) {
          setIngredientItems(
            data.ingredientItems.map((item, index) => ({
              id: Date.now().toString() + '_' + index,
              rawText: item.rawText,
              type: item.type as any || 'ingredient',
              order: index + 1,
            }))
          );
        } else {
          setIngredientItems((prev) => [
            ...prev,
            ...data.ingredientItems!.map((item, index) => ({
              id: Date.now().toString() + '_app_' + index,
              rawText: item.rawText,
              type: item.type as any || 'ingredient',
              order: prev.length + index + 1,
            }))
          ]);
        }
      }
      
      if (data.steps && data.steps.length > 0) {
        const hasExistingSteps = steps.length > 1 || (steps[0] && (steps[0].text || '').trim() !== '');
        
        if (!hasExistingSteps) {
          setSteps(
            data.steps.map((step, index) => ({
              id: Date.now().toString() + '_step_' + index,
              text: step.text,
              stepImages: [],
              order: index + 1,
            }))
          );
        } else {
          setSteps((prev) => [
            ...prev,
            ...data.steps!.map((step, index) => ({
              id: Date.now().toString() + '_stepapp_' + index,
              text: step.text,
              stepImages: [],
              order: prev.length + index + 1,
            }))
          ]);
        }
      }
      }
    }, 400); // Wait for modal and alert to dismiss
  };

  // 1. Prevent Android Hardware Back Button
  useEffect(() => {
    const onBackPress = () => {
      if (isDirty && !isSubmitting) {
        Alert.alert(
          'Hủy thay đổi?',
          'Bạn có những thay đổi chưa lưu. Bạn có chắc chắn muốn rời đi?',
          [
            { text: 'Tiếp tục chỉnh sửa', style: 'cancel' },
            { text: 'Rời đi', style: 'destructive', onPress: () => router.back() },
          ],
        );
        return true; // prevent default behavior
      }
      return false; // allow default behavior
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isDirty, isSubmitting, router]);

  // Handle AI Prefill
  useEffect(() => {
    if (params.fromAi === 'true' && draftRecipe && !isEditMode) {
      if (draftRecipe.title) setTitle(draftRecipe.title);
      if (draftRecipe.description) setDescription(draftRecipe.description);
      if (draftRecipe.cookTimeMin) setCookTimeMinStr(String(draftRecipe.cookTimeMin));
      if (draftRecipe.servings) setServingsRawText(String(draftRecipe.servings));

      const mappedIngredients = mapAiDraftToIngredientItems(draftRecipe);
      if (mappedIngredients.length > 0) setIngredientItems(mappedIngredients);

      const mappedSteps = mapAiDraftToSteps(draftRecipe);
      if (mappedSteps.length > 0) setSteps(mappedSteps);

      setIsDirty(true);
      clearDraft();
    }
  }, [params.fromAi, draftRecipe, isEditMode]);

  // 2. Prevent iOS Native Modal Swipe Down natively
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !isDirty });
  }, [navigation, isDirty]);

  // --- REANIMATED DRAG LOGIC ---
  const [activeDragType, setActiveDragType] = useState<'ingredient' | 'step' | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number>(-1);
  const hoveredIndexRef = useRef<number>(-1);
  const rootContainerRef = useRef<View>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeData, setActiveData] = useState<any | null>(null);
  const [sourceIndex, setSourceIndex] = useState<number>(-1);
  const dragSessionRef = useRef<{
    type: 'ingredient' | 'step' | null;
    id: string | null;
    sourceIndex: number;
  }>({ type: null, id: null, sourceIndex: -1 });

  // Reanimated Shared Values
  const dragY = useSharedValue(0);
  const startY = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const isDraggingShared = useSharedValue(false);
  const rootPageY = useSharedValue(0);

  // Refs for measurement
  const ingredientRefs = useRef<{ [id: string]: View | null }>({});
  const stepRefs = useRef<{ [id: string]: View | null }>({});
  const rowBoundsRef = useRef<{ id: string; index: number; y: number; height: number }[]>([]);

  const itemsRef = useRef({ ingredients: ingredientItems, steps: steps });
  useEffect(() => {
    itemsRef.current = { ingredients: ingredientItems, steps: steps };
  }, [ingredientItems, steps]);

  const handleRootLayout = () => {
    if (rootContainerRef.current) {
      rootContainerRef.current.measureInWindow((x, y) => {
        if (typeof y === 'number' && !isNaN(y)) {
          rootPageY.value = y;
        }
      });
    }
  };

  const updateHoverTarget = useCallback((finalAbsoluteY: number) => {
    const { type, sourceIndex: sessionSourceIndex } = dragSessionRef.current;
    if (!type || sessionSourceIndex === -1) return;
    const bounds = rowBoundsRef.current;
    let targetIndex = sessionSourceIndex;
    let minDistance = Infinity;

    bounds.forEach((b) => {
      const rowCenterY = b.y + b.height / 2;
      const dist = Math.abs(finalAbsoluteY - rowCenterY);
      if (dist < minDistance) {
        minDistance = dist;
        targetIndex = b.index;
      }
    });

    if (targetIndex !== hoveredIndexRef.current) {
      hoveredIndexRef.current = targetIndex;
      setHoveredIndex(targetIndex);
    }
  }, []);

  const measureRows = useCallback((type: 'ingredient' | 'step') => {
    const refs = type === 'ingredient' ? ingredientRefs.current : stepRefs.current;
    const items = type === 'ingredient' ? itemsRef.current.ingredients : itemsRef.current.steps;

    const bounds: { id: string; index: number; y: number; height: number }[] = [];
    let pending = items.length;

    if (pending === 0) {
      rowBoundsRef.current = [];
      return;
    }

    items.forEach((item, index) => {
      const ref = refs[item.id!];
      if (ref) {
        ref.measureInWindow((x, y, width, height) => {
          if (typeof y === 'number' && !isNaN(y)) {
            bounds.push({ id: item.id!, index, y, height });
          }
          pending--;
          if (pending === 0) {
            rowBoundsRef.current = bounds.sort((a, b) => a.index - b.index);
          }
        });
      } else {
        pending--;
        if (pending === 0) {
          rowBoundsRef.current = bounds.sort((a, b) => a.index - b.index);
        }
      }
    });
  }, []);

  const startDrag = useCallback(
    (type: 'ingredient' | 'step', id: string, index: number) => {
      dragSessionRef.current = { type, id, sourceIndex: index };
      const items = type === 'ingredient' ? itemsRef.current.ingredients : itemsRef.current.steps;
      const data = items.find((i: any) => i.id === id);

      setActiveDragType(type);
      setActiveId(id);
      setSourceIndex(index);
      setActiveData(data);

      measureRows(type);
    },
    [measureRows],
  );

  const endDrag = useCallback((finalAbsoluteY: number) => {
    const {
      type: sessionType,
      id: sessionId,
      sourceIndex: sessionSourceIndex,
    } = dragSessionRef.current;
    if (!sessionId || !sessionType) {
      dragSessionRef.current = { type: null, id: null, sourceIndex: -1 };
      setActiveDragType(null);
      setActiveId(null);
      setSourceIndex(-1);
      setActiveData(null);
      setHoveredIndex(-1);
      hoveredIndexRef.current = -1;
      return;
    }

    const bounds = rowBoundsRef.current;

    let targetIndex = sessionSourceIndex;
    let minDistance = Infinity;

    bounds.forEach((b) => {
      const rowCenterY = b.y + b.height / 2;
      const dist = Math.abs(finalAbsoluteY - rowCenterY);
      if (dist < minDistance) {
        minDistance = dist;
        targetIndex = b.index;
      }
    });

    if (targetIndex !== sessionSourceIndex && targetIndex !== -1) {
      markDirty();
      if (sessionType === 'ingredient') {
        setIngredientItems((prev) => {
          const newItems = [...prev];
          const [moved] = newItems.splice(sessionSourceIndex, 1);
          newItems.splice(targetIndex, 0, moved);
          return newItems.map((item, idx) => ({ ...item, order: idx + 1 }));
        });
      } else {
        setSteps((prev) => {
          const newItems = [...prev];
          const [moved] = newItems.splice(sessionSourceIndex, 1);
          newItems.splice(targetIndex, 0, moved);
          return newItems.map((item, idx) => ({ ...item, order: idx + 1 }));
        });
      }
    }

    setActiveDragType(null);
    setActiveId(null);
    setSourceIndex(-1);
    setActiveData(null);
    setHoveredIndex(-1);
    hoveredIndexRef.current = -1;
  }, []);

  const createDragGesture = (type: 'ingredient' | 'step', id: string, index: number) => {
    return Gesture.Pan()
      .activateAfterLongPress(300)
      .onStart((e) => {
        'worklet';
        isDraggingShared.value = true;
        dragY.value = e.absoluteY;
        startY.value = e.absoluteY;
        offsetY.value = e.y; // Local touch offset relative to the handle

        runOnJS(startDrag)(type, id, index);
      })
      .onUpdate((e) => {
        'worklet';
        dragY.value = e.absoluteY;
        runOnJS(updateHoverTarget)(e.absoluteY);
      })
      .onEnd((e) => {
        'worklet';
        isDraggingShared.value = false;
        runOnJS(endDrag)(e.absoluteY);
      });
  };

  const overlayAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: isDraggingShared.value ? 0.95 : 0,
      transform: [
        { translateY: dragY.value - rootPageY.value - 30 }, // Center vertically around the finger
      ],
      elevation: isDraggingShared.value ? 9999 : 0,
      zIndex: isDraggingShared.value ? 9999 : 0,
    };
  });

  useEffect(() => {
    if (isEditMode && token && editId) {
      const fetchRecipe = async () => {
        try {
          const data = await getRecipe(editId, token);
          setPersistedRecipeId(getRecipeId(data) || editId);
          setTitle(data.title || '');
          setDescription(data.description || '');
          setServingsRawText(data.servings?.rawText || '');
          setCookTimeMinStr(data.cookTimeMin ? String(data.cookTimeMin) : '');
          setIsPublic(data.isPublic || false);

          setSelectedCategoryIds(
            data.categories?.map((c: any) => (typeof c === 'string' ? c : c._id || c.id)) || [],
          );
          setIngredientItems(
            (data.ingredientItems || []).map((i) => ({ ...i, id: Math.random().toString() })),
          );
          setSteps((data.steps || []).map((s) => ({ ...s, id: Math.random().toString() })));

          const loadedImages = [];
          if (data.coverImageUrl) {
            loadedImages.push({ uri: data.coverImageUrl, isCover: true });
          }
          if (data.images && data.images.length > 0) {
            data.images.forEach((uri) => {
              if (uri !== data.coverImageUrl) {
                loadedImages.push({ uri, isCover: false });
              }
            });
          }
          setLocalImages(loadedImages);
        } catch (error) {
          setPersistedRecipeId(null);
          Alert.alert('Lỗi', 'Không thể tải thông tin công thức.');
          router.back();
        } finally {
          setIsLoadingRecipe(false);
        }
      };
      fetchRecipe();
    } else {
      setPersistedRecipeId(null);
    }
  }, [editId, token, isEditMode]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        const data = await listActiveCategories(token);
        setAvailableCategories(data || []);
      } catch (error) {
        console.warn('Failed to load categories', error);
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, [token]);

  const toggleCategory = (categoryId: string) => {
    setSelectedCategoryIds((prev) => {
      if (prev.includes(categoryId)) {
        markDirty();
        return prev.filter((id) => id !== categoryId);
      }
      if (prev.length >= 5) {
        Alert.alert('Giới hạn', 'Bạn chỉ có thể chọn tối đa 5 phân loại.');
        return prev;
      }
      markDirty();
      return [...prev, categoryId];
    });
  };

  const handleAddIngredientRow = (type: 'ingredient' | 'section') => {
    markDirty();
    setIngredientItems((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substring(7),
        type,
        rawText: '',
      },
    ]);
  };

  const updateIngredientRow = (id: string, text: string) => {
    markDirty();
    setIngredientItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, rawText: text } : item)),
    );
  };

  const removeIngredientRow = (id: string) => {
    markDirty();
    setIngredientItems((prev) => prev.filter((item) => item.id !== id));
  };

  const confirmDeleteIngredient = (id: string) => {
    Alert.alert('Xoá nguyên liệu?', 'Nguyên liệu này sẽ bị xoá khỏi công thức.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => removeIngredientRow(id),
      },
    ]);
  };

  const moveIngredientRow = (index: number, direction: -1 | 1) => {
    markDirty();
    setIngredientItems((prev) => {
      const newItems = [...prev];
      if (index + direction >= 0 && index + direction < newItems.length) {
        const temp = newItems[index];
        newItems[index] = newItems[index + direction];
        newItems[index + direction] = temp;
      }
      return newItems;
    });
  };

  const handleAddStep = () => {
    markDirty();
    setSteps((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substring(7),
        text: '',
        stepImages: [],
      },
    ]);
  };

  const updateStepText = (id: string, text: string) => {
    markDirty();
    setSteps((prev) => prev.map((item) => (item.id === id ? { ...item, text } : item)));
  };

  const removeStepRow = (id: string) => {
    markDirty();
    setSteps((prev) => prev.filter((item) => item.id !== id));
  };

  const confirmDeleteStep = (id: string) => {
    Alert.alert('Xoá bước nấu?', 'Bước này và ảnh trong bước sẽ bị xoá khỏi công thức.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => removeStepRow(id),
      },
    ]);
  };

  const moveStepRow = (index: number, direction: -1 | 1) => {
    markDirty();
    setSteps((prev) => {
      const newItems = [...prev];
      if (index + direction >= 0 && index + direction < newItems.length) {
        const temp = newItems[index];
        newItems[index] = newItems[index + direction];
        newItems[index + direction] = temp;
      }
      return newItems;
    });
  };

  const handlePickImage = async (target: CropperTarget) => {
    // Check total images limit
    const totalImagesCount =
      localImages.length + steps.reduce((sum, step) => sum + (step.stepImages?.length || 0), 0);
    if (totalImagesCount >= MAX_TOTAL_IMAGES) {
      if (!isPremium) {
        setPaywallVisible(true);
      } else {
        Alert.alert(
          'Giới hạn tổng',
          `Bạn chỉ có thể tải lên tối đa ${MAX_TOTAL_IMAGES} ảnh cho toàn bộ công thức ở gói hiện tại.`,
        );
      }
      return;
    }

    if (target === 'recipe') {
      if (localImages.length >= MAX_IMAGES) {
        if (!isPremium) {
          setPaywallVisible(true);
        } else {
          Alert.alert(
            'Giới hạn',
            `Bạn chỉ có thể tải lên tối đa ${MAX_IMAGES} ảnh bìa/gallery ở gói hiện tại.`,
          );
        }
        return;
      }
    } else if (target && typeof target === 'object' && target.stepId) {
      const step = steps.find((s) => s.id === target.stepId);
      if (step && (step.stepImages?.length || 0) >= MAX_STEP_IMAGES) {
        if (!isPremium) {
          setPaywallVisible(true);
        } else {
          Alert.alert('Giới hạn bước', `Mỗi bước chỉ có thể có tối đa ${MAX_STEP_IMAGES} ảnh.`);
        }
        return;
      }
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Vui lòng cấp quyền truy cập thư viện ảnh để tải ảnh lên.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: Platform.OS === 'android',
      aspect: [4, 3],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setCropperImageUri(result.assets[0].uri);
      setCropperTarget(target);
      setCropperVisible(true);
    }
  };

  const handleCropped = (croppedUri: string) => {
    markDirty();
    setCropperVisible(false);
    setCropperImageUri(null);

    if (cropperTarget === 'recipe') {
      setLocalImages((prev) => [
        ...prev,
        {
          uri: croppedUri,
          isCover: prev.length === 0,
        },
      ]);
    } else if (cropperTarget && typeof cropperTarget === 'object' && cropperTarget.stepId) {
      setSteps((prev) =>
        prev.map((step) => {
          if (step.id === cropperTarget.stepId) {
            return { ...step, stepImages: [...(step.stepImages || []), croppedUri] };
          }
          return step;
        }),
      );
    }
    setCropperTarget(null);
  };

  const handleCropperCancel = () => {
    setCropperVisible(false);
    setCropperImageUri(null);
    setCropperTarget(null);
  };

  const removeImage = (uri: string) => {
    markDirty();
    setLocalImages((prev) => {
      const filtered = prev.filter((img) => img.uri !== uri);
      if (filtered.length > 0 && !filtered.some((img) => img.isCover)) {
        filtered[0].isCover = true;
      }
      return filtered;
    });
  };

  const setAsCover = (uri: string) => {
    markDirty();
    setLocalImages((prev) =>
      prev.map((img) => ({
        ...img,
        isCover: img.uri === uri,
      })),
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Xác nhận xoá',
      'Bạn có chắc chắn muốn xoá công thức này? Hành động này không thể hoàn tác.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSubmitting(true);
              await deleteRecipe((persistedRecipeId || editId)!, token!);
              Alert.alert('Thành công', 'Đã xoá công thức!', [
                { text: 'Đóng', onPress: () => router.back() },
              ]);
            } catch (error: any) {
              Alert.alert('Lỗi', error?.message || 'Không thể xoá công thức.');
              setIsSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const handleSave = async (publishing: boolean) => {
    if (!title.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên món ăn.');
      return;
    }

    if (publishing) {
      if (localImages.length === 0) {
        Alert.alert('Lỗi xuất bản', 'Vui lòng tải lên ít nhất một hình ảnh món ăn.');
        return;
      }

      const hasValidIngredient = ingredientItems.some(
        (i) => i.type === 'ingredient' && (i.rawText || '').trim(),
      );
      if (!hasValidIngredient) {
        Alert.alert('Lỗi xuất bản', 'Vui lòng thêm ít nhất một nguyên liệu.');
        return;
      }

      const hasValidStep = steps.some((s) => (s.text || '').trim());
      if (!hasValidStep) {
        Alert.alert('Lỗi xuất bản', 'Vui lòng thêm ít nhất một bước thực hiện.');
        return;
      }
    }

    if (!token) {
      router.push({ pathname: '/(auth)/login', params: { redirectTo: '/create' } });
      return;
    }

    try {
      setIsSubmitting(true);

      // Clean up ingredients before sending
      const cleanIngredients = ingredientItems
        .filter((item) => item.rawText?.trim())
        .map((item, index) => ({
          ...item,
          rawText: item.rawText?.trim(),
          order: index + 1,
        }));

      // Clean up steps before sending
      const cleanSteps = steps
        .filter((item) => item.text?.trim())
        .map((item, index) => ({
          text: item.text?.trim(),
          stepImages: [],
          order: index + 1,
        }));

      // Upload images
      let uploadedCoverUrl = '';
      const uploadedImagesUrls: string[] = [];

      for (const img of localImages) {
        let url = img.uri;
        if (!url.startsWith('http')) {
          url = await uploadImageToCloudinary(url, CLOUDINARY_FOLDERS.recipes, token);
        }

        if (img.isCover) {
          uploadedCoverUrl = url;
        } else {
          uploadedImagesUrls.push(url);
        }
      }

      // If no explicit cover but we have images, fallback
      if (!uploadedCoverUrl && uploadedImagesUrls.length > 0) {
        uploadedCoverUrl = uploadedImagesUrls.shift() as string;
      }

      // Upload step images
      const finalSteps = [];
      for (const step of cleanSteps) {
        const uploadedStepImages: string[] = [];
        for (const uri of step.stepImages || []) {
          let finalUri: string = uri;
          if (!finalUri.startsWith('http')) {
            finalUri = await uploadImageToCloudinary(
              finalUri,
              CLOUDINARY_FOLDERS.recipeStep,
              token,
            );
          }
          uploadedStepImages.push(finalUri);
        }
        finalSteps.push({
          text: step.text,
          order: step.order,
          stepImages: uploadedStepImages,
        });
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        coverImageUrl: uploadedCoverUrl || undefined,
        images: uploadedImagesUrls,
        servings: servingsRawText.trim() ? { rawText: servingsRawText.trim() } : undefined,
        cookTimeMin: cookTimeMinStr.trim() || undefined,
        isPublic: publishing ? true : isEditMode ? isPublic : false,
        ingredientItems: cleanIngredients,
        categories: selectedCategoryIds,
        steps: finalSteps,
      };

      if (isEditMode && editId) {
        const result = await updateRecipe(persistedRecipeId || editId, payload, token);
        setIsDirty(false);
        Alert.alert(
          'Thành công',
          publishing
            ? isPublic
              ? 'Đã cập nhật công thức thành công!'
              : 'Đã đăng công thức thành công!'
            : 'Đã lưu công thức thành công!',
          [
            {
              text: 'Đóng',
              onPress: () => {
                const recipeUrlId = getRecipeUrlId(result);
                if (publishing && recipeUrlId) {
                  router.replace(`/recipe/${recipeUrlId}`);
                } else {
                  router.back();
                }
              },
            },
          ],
        );
      } else {
        const result = await createRecipe(payload, token);
        setIsDirty(false);
        Alert.alert(
          'Thành công',
          publishing ? 'Đã đăng công thức thành công!' : 'Đã lưu bản nháp thành công!',
          [
            {
              text: 'Đóng',
              onPress: () => {
                const recipeUrlId = getRecipeUrlId(result);
                if (publishing && recipeUrlId) {
                  router.replace(`/recipe/${recipeUrlId}`);
                } else {
                  router.back();
                }
              },
            },
          ],
        );
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error?.message || 'Không thể lưu công thức.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isDirty) {
      Alert.alert(
        'Hủy thay đổi?',
        'Bạn có những thay đổi chưa lưu. Bạn có chắc chắn muốn rời đi?',
        [
          { text: 'Tiếp tục chỉnh sửa', style: 'cancel' },
          { text: 'Rời đi', style: 'destructive', onPress: () => router.back() },
        ],
      );
    } else {
      router.back();
    }
  };

  const renderIngredientItem = (item: RecipeIngredientItem, index: number) => {
    const isActive = activeId === item.id;
    return (
      <View
        key={item.id}
        ref={(ref) => {
          ingredientRefs.current[item.id!] = ref;
        }}
        collapsable={false}
        className={`flex-row items-start gap-x-2 ${item.type === 'section' ? 'mt-2' : ''}`}
        style={{
          opacity: isActive ? 0.55 : 1,
          borderWidth: 2,
          borderColor:
            !isActive &&
            activeDragType === 'ingredient' &&
            hoveredIndex === index &&
            sourceIndex !== index
              ? '#8B5CF6'
              : 'transparent',
          borderRadius: 16,
          backgroundColor:
            !isActive &&
            activeDragType === 'ingredient' &&
            hoveredIndex === index &&
            sourceIndex !== index
              ? 'rgba(139, 92, 246, 0.08)'
              : 'transparent',
        }}
      >
        <GestureDetector gesture={createDragGesture('ingredient', item.id!, index)}>
          <View
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 2,
            }}
          >
            <GripVertical
              size={24}
              color={isDark ? (isActive ? '#818cf8' : '#64748b') : isActive ? '#4F46E5' : '#9CA3AF'}
            />
          </View>
        </GestureDetector>

        <View className="flex-1">
          <TextInput
            value={item.rawText}
            onChangeText={(text) => updateIngredientRow(item.id!, text)}
            placeholder={
              item.type === 'section' ? 'Tên phần (VD: Phần nước xốt)' : 'VD: 500g thịt heo'
            }
            multiline
            textAlignVertical="top"
            scrollEnabled={true}
            style={{ minHeight: 44, maxHeight: 96 }}
            className={`border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-3 text-base text-gray-900 dark:text-slate-100 ${item.type === 'section' ? 'bg-indigo-50 dark:bg-indigo-500/10 font-medium' : 'bg-white dark:bg-slate-900'}`}
            placeholderTextColor={isDark ? '#64748b' : '#9CA3AF'}
            editable={!isSubmitting}
          />
        </View>

        <TouchableOpacity
          onPress={() => setActiveIngredientMenu(item.id!)}
          disabled={isSubmitting}
          className="w-10 h-[50px] items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800 active:bg-gray-100 dark:active:bg-slate-700"
        >
          <MoreVertical size={18} color={isDark ? '#cbd5e1' : '#4B5563'} />
        </TouchableOpacity>
      </View>
    );
  };

  const renderStepItem = (item: RecipeStep & { id: string }, index: number) => {
    const displayIndex = index + 1;
    const isActive = activeId === item.id;
    return (
      <View
        key={item.id}
        ref={(ref) => {
          stepRefs.current[item.id] = ref;
        }}
        collapsable={false}
        className="bg-white dark:bg-slate-900 mb-4"
        style={{
          opacity: isActive ? 0.55 : 1,
          borderWidth: 2,
          borderColor:
            !isActive &&
            activeDragType === 'step' &&
            hoveredIndex === index &&
            sourceIndex !== index
              ? '#8B5CF6'
              : 'transparent',
          borderRadius: 16,
          backgroundColor:
            !isActive &&
            activeDragType === 'step' &&
            hoveredIndex === index &&
            sourceIndex !== index
              ? 'rgba(139, 92, 246, 0.08)'
              : 'transparent',
        }}
      >
        <View className="flex-row items-start px-4 py-3">
          <View className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-900/30 items-center justify-center mr-2">
            <Text className="text-violet-700 dark:text-violet-300 font-bold">{displayIndex}</Text>
          </View>

          <GestureDetector gesture={createDragGesture('step', item.id, index)}>
            <View
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -4,
              }}
            >
              <GripVertical size={24} color={isDark ? '#64748b' : '#9CA3AF'} />
            </View>
          </GestureDetector>

          <View className="flex-1 ml-2">
            <TextInput
              value={item.text}
              onChangeText={(text) => updateStepText(item.id, text)}
              placeholder="Mô tả chi tiết bước làm..."
              multiline
              textAlignVertical="top"
              scrollEnabled={true}
              style={{ minHeight: 32, maxHeight: 120 }}
              className="py-1 text-base text-gray-900 dark:text-slate-100"
              placeholderTextColor={isDark ? '#64748b' : '#9CA3AF'}
              editable={!isSubmitting}
            />
          </View>

          <TouchableOpacity
            onPress={() => setActiveStepMenu(item.id)}
            disabled={isSubmitting}
            className="p-2 ml-1"
          >
            <MoreVertical size={20} color={isDark ? '#cbd5e1' : '#4B5563'} />
          </TouchableOpacity>
        </View>

        <View className="px-4 pb-4">
          {(item.stepImages || []).length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="flex-row overflow-visible mb-3"
            >
              {(item.stepImages || []).map((uri) => (
                <View
                  key={uri}
                  className="mr-3 rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800"
                  style={{ width: 100, height: 75 }}
                >
                  <RecipeImage
                    sourceUri={uri}
                    className="w-full h-full"
                    style={{ resizeMode: 'cover' }}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      markDirty();
                      setSteps((prev) =>
                        prev.map((s) =>
                          s.id === item.id
                            ? {
                                ...s,
                                stepImages: (s.stepImages || []).filter((img) => img !== uri),
                              }
                            : s,
                        ),
                      );
                    }}
                    disabled={isSubmitting}
                    className="absolute top-1 right-1 bg-black/50 p-1.5 rounded-full"
                  >
                    <X size={12} color="white" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {(item.stepImages || []).length < MAX_STEP_IMAGES && (
            <TouchableOpacity
              onPress={() => handlePickImage({ stepId: item.id })}
              disabled={isSubmitting}
              className="w-full h-14 bg-white dark:bg-slate-900 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-xl items-center justify-center flex-row active:bg-gray-50 dark:active:bg-slate-800"
            >
              <Camera size={20} color={isDark ? '#cbd5e1' : '#4B5563'} />
              <Text className="text-gray-500 dark:text-slate-400 font-medium text-sm ml-2">
                Thêm ảnh bước nấu
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View
      ref={rootContainerRef}
      onLayout={handleRootLayout}
      className="flex-1 bg-white dark:bg-slate-950"
    >
      {/* Header */}
      <View
        className="flex-row items-center justify-between px-4 pb-3 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 z-10"
        style={{ paddingTop: Math.max(insets.top, 16) }}
      >
        <TouchableOpacity
          onPress={handleClose}
          className="w-10 h-10 items-center justify-center -ml-2 rounded-full active:bg-gray-100"
          disabled={isSubmitting || isLoadingRecipe}
        >
          <X color={isDark ? '#e2e8f0' : '#1F2937'} size={24} />
        </TouchableOpacity>
        <Text
          className="text-lg font-bold text-gray-900 dark:text-slate-100 ml-2 flex-1"
          numberOfLines={1}
        >
          {isEditMode ? 'Sửa công thức' : 'Tạo công thức'}
        </Text>
        <View className="flex-row items-center gap-x-2 shrink-0">
          {!isPublic && (
            <Button
              variant="outline"
              size="sm"
              onPress={() => handleSave(false)}
              disabled={isSubmitting || isLoadingRecipe}
              loading={isSubmitting}
              title="Lưu nháp"
            />
          )}
          <Button
            variant="primary"
            size="sm"
            onPress={() => handleSave(true)}
            disabled={isSubmitting || isLoadingRecipe}
            loading={isSubmitting}
            title={isPublic ? 'Cập nhật' : 'Lên sóng'}
          />
        </View>
      </View>

      {/* Full screen loading overlay during submission */}
      {isSubmitting && (
        <View className="absolute inset-0 bg-black/50 items-center justify-center z-50">
          <View className="bg-white dark:bg-slate-900 px-6 py-4 rounded-2xl items-center shadow-lg">
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text className="mt-3 font-medium text-gray-700 dark:text-slate-300">
              Đang lưu thay đổi...
            </Text>
          </View>
        </View>
      )}

      {isLoadingRecipe ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text className="text-gray-500 dark:text-slate-400 mt-4">Đang tải dữ liệu...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              padding: 16,
              paddingBottom: Math.max(insets.bottom + 40, 120),
            }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Media Picker */}
            <View className="mb-6">
              <Text className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
                Hình ảnh món ăn ({localImages.length}/{MAX_IMAGES})
              </Text>

              <View className="flex-row w-full">
                {/* Left Column - Large Image */}
                <View className="flex-1 aspect-[4/3] rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/30">
                  {localImages.length > 0 ? (
                    <RecipeImage
                      sourceUri={(localImages.find((img) => img.isCover) || localImages[0])?.uri}
                      className="w-full h-full"
                      style={{ resizeMode: 'cover' }}
                    />
                  ) : (
                    <TouchableOpacity
                      onPress={() => handlePickImage('recipe')}
                      className="w-full h-full items-center justify-center p-4 active:bg-gray-100 dark:active:bg-slate-800/50"
                    >
                      <Camera
                        size={44}
                        color={isDark ? '#ffffff' : '#000000'}
                        className="mb-3 opacity-80"
                      />
                      <Text className="text-gray-600 dark:text-slate-300 text-center font-medium text-sm leading-5 mb-1">
                        Bạn đã đăng hình món mình nấu ở đây chưa?
                      </Text>
                      <Text className="text-gray-400 dark:text-slate-500 text-center text-xs leading-4">
                        Chia sẻ với mọi người thành phẩm nấu nướng của bạn!
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Right Column - Thumbnails */}
                <View className="w-24 ml-3 justify-between">
                  {Array.from({ length: 3 }).map((_, i) => {
                    const img = localImages[i];
                    if (img) {
                      return (
                        <TouchableOpacity
                          key={img.uri}
                          onPress={() => setAsCover(img.uri)}
                          className={`w-full flex-1 rounded-xl overflow-hidden border-2 ${img.isCover ? 'border-[#8B5CF6]' : 'border-transparent'} ${i < 2 ? 'mb-2' : ''}`}
                        >
                          <RecipeImage
                            sourceUri={img.uri}
                            className="w-full h-full bg-gray-200 dark:bg-slate-800"
                            style={{ resizeMode: 'cover' }}
                          />
                          {/* Semi-transparent overlay to make non-covers look slightly dimmed, optional but nice */}
                          {!img.isCover && <View className="absolute inset-0 bg-black/10" />}
                          <TouchableOpacity
                            onPress={() => removeImage(img.uri)}
                            className="absolute top-1 right-1 bg-black/50 p-1 rounded-full active:bg-black/70"
                          >
                            <X size={12} color="white" />
                          </TouchableOpacity>
                        </TouchableOpacity>
                      );
                    } else if (i === localImages.length && localImages.length < MAX_IMAGES) {
                      // Next available slot
                      return (
                        <TouchableOpacity
                          key="add-slot"
                          onPress={() => handlePickImage('recipe')}
                          className={`w-full flex-1 rounded-xl border-2 border-dashed border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/30 items-center justify-center active:bg-gray-100 dark:active:bg-slate-800/50 ${i < 2 ? 'mb-2' : ''}`}
                        >
                          <Plus
                            size={20}
                            color={isDark ? '#ffffff' : '#000000'}
                            className="opacity-70"
                          />
                        </TouchableOpacity>
                      );
                    } else {
                      // Empty placeholder slot
                      return (
                        <View
                          key={`empty-${i}`}
                          className={`w-full flex-1 rounded-xl border border-gray-100 dark:border-slate-800/50 bg-transparent ${i < 2 ? 'mb-2' : ''}`}
                        />
                      );
                    }
                  })}
                </View>
              </View>
            </View>

            {/* AI Smart Completion Card */}
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={() => setIsAiModalVisible(true)}
              className="mb-6 bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/30 rounded-2xl p-4 flex-row items-center justify-between"
            >
              <View className="flex-1 pr-4">
                <View className="flex-row items-center mb-1">
                  <Sparkles size={16} color="#8B5CF6" />
                  <Text className="ml-1.5 font-bold text-purple-700 dark:text-purple-300">
                    CooKink AI hỗ trợ hoàn thiện
                  </Text>
                </View>
                <Text className="text-xs text-slate-600 dark:text-slate-400 leading-4">
                  Gợi ý mô tả, nguyên liệu, thời gian nấu và các bước dựa trên nội dung bạn đã nhập.
                </Text>
              </View>
              <View pointerEvents="none">
                <Image 
                  source={require('../assets/ai/chatbot.png')} 
                  style={{ width: 44, height: 44 }} 
                  resizeMode="contain"
                />
              </View>
            </TouchableOpacity>

            {/* Basic Fields */}
            <View className="mb-6">
              <Text className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                Tên món ăn <Text className="text-red-500">*</Text>
              </Text>
              <TextInput
                value={title}
                onChangeText={(val) => {
                  setTitle(val);
                  markDirty();
                }}
                placeholder="VD: Thịt kho tàu"
                className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-3 text-base text-gray-900 dark:text-slate-100"
                placeholderTextColor={isDark ? '#64748b' : '#9CA3AF'}
              />
            </View>

            <View className="mb-6">
              <Text className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                Mô tả ngắn gọn
              </Text>
              <TextInput
                value={description}
                onChangeText={(val) => {
                  setDescription(val);
                  markDirty();
                }}
                placeholder="Món ăn này có gì đặc biệt?"
                multiline
                textAlignVertical="top"
                scrollEnabled={true}
                style={{ minHeight: 96, maxHeight: 160 }}
                className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-3 text-base text-gray-900 dark:text-slate-100"
                placeholderTextColor={isDark ? '#64748b' : '#9CA3AF'}
              />
            </View>

            <View className="flex-row gap-4 mb-8">
              <View className="flex-1">
                <Text className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Khẩu phần
                </Text>
                <TextInput
                  value={servingsRawText}
                  onChangeText={(val) => {
                    setServingsRawText(val);
                    markDirty();
                  }}
                  placeholder="VD: 2-3 người"
                  className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-3 text-base text-gray-900 dark:text-slate-100"
                  placeholderTextColor={isDark ? '#64748b' : '#9CA3AF'}
                />
              </View>

              <View className="flex-1">
                <Text className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Thời gian nấu
                </Text>
                <View className="flex-row items-center bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-4">
                  <TextInput
                    value={cookTimeMinStr}
                    onChangeText={(val) => {
                      setCookTimeMinStr(val);
                      markDirty();
                    }}
                    placeholder="30"
                    keyboardType="numeric"
                    className="flex-1 py-3 text-base text-gray-900 dark:text-slate-100"
                    placeholderTextColor={isDark ? '#64748b' : '#9CA3AF'}
                  />
                  <Text className="text-gray-500 dark:text-slate-400 ml-2">phút</Text>
                </View>
              </View>
            </View>

            <View className="h-px bg-gray-100 dark:bg-slate-800 mb-6" />

            {/* Dynamic Ingredient Builder */}
            <View className="mb-8">
              <Text className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4">
                Nguyên liệu
              </Text>

              <View style={{ gap: 12 }}>
                {ingredientItems.map((item, index) => renderIngredientItem(item, index))}
              </View>

              <View className="flex-row gap-x-3">
                <TouchableOpacity
                  onPress={() => handleAddIngredientRow('ingredient')}
                  className="flex-1 flex-row items-center justify-center py-3 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-100 dark:border-indigo-500/20 active:bg-indigo-100 dark:active:bg-indigo-500/30"
                >
                  <Plus size={18} color={isDark ? '#818cf8' : '#4F46E5'} />
                  <Text className="text-indigo-600 dark:text-indigo-400 font-medium ml-1">
                    Thêm nguyên liệu
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleAddIngredientRow('section')}
                  className="flex-1 flex-row items-center justify-center py-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-700 active:bg-gray-100 dark:active:bg-slate-800"
                >
                  <Plus size={18} color={isDark ? '#cbd5e1' : '#4B5563'} />
                  <Text className="text-gray-600 dark:text-slate-300 font-medium ml-1">
                    Thêm phần
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="h-px bg-gray-100 dark:bg-slate-800 mb-6" />

            {/* Dynamic Steps Builder */}
            <View className="mb-8">
              <Text className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4">
                Các bước thực hiện
              </Text>

              <View style={{ gap: 0 }}>
                {steps.map((item, index) => renderStepItem(item, index))}
              </View>

              <TouchableOpacity
                onPress={handleAddStep}
                className="flex-row items-center justify-center py-3 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-100 dark:border-indigo-500/20 active:bg-indigo-100 dark:active:bg-indigo-500/30"
              >
                <Plus size={18} color={isDark ? '#818cf8' : '#4F46E5'} />
                <Text className="text-indigo-600 dark:text-indigo-400 font-medium ml-1">
                  Thêm bước làm
                </Text>
              </TouchableOpacity>
            </View>

            <View className="h-px bg-gray-100 dark:bg-slate-800 mb-6" />

            {/* Category Selector */}
            <View className="mb-4">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold text-gray-900 dark:text-slate-100">
                  Phân loại
                </Text>
                <Text className="text-sm text-gray-500 dark:text-slate-400">
                  {selectedCategoryIds.length}/5
                </Text>
              </View>

              {loadingCategories ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? '#94a3b8' : '#4B5563'}
                  className="my-4"
                />
              ) : availableCategories.length > 0 ? (
                <View className="flex-row flex-wrap gap-2">
                  {availableCategories.map((category) => {
                    const isSelected = selectedCategoryIds.includes(category._id || category.id!);
                    return (
                      <TouchableOpacity
                        key={category._id || category.id!}
                        onPress={() => toggleCategory(category._id || category.id!)}
                        className={`flex-row items-center px-4 py-2 rounded-full border ${isSelected ? 'bg-indigo-50 dark:bg-indigo-500/20 border-indigo-200 dark:border-indigo-500/30' : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'}`}
                      >
                        <Text
                          className={
                            isSelected
                              ? 'text-indigo-700 dark:text-indigo-300 font-medium'
                              : 'text-gray-600 dark:text-slate-400'
                          }
                        >
                          {category.name}
                        </Text>
                        {isSelected && (
                          <Check
                            size={14}
                            color={isDark ? '#818cf8' : '#4F46E5'}
                            className="ml-1.5"
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <Text className="text-gray-500 dark:text-slate-400 italic">
                  Không có phân loại nào.
                </Text>
              )}
            </View>

            {isEditMode && (
              <TouchableOpacity
                onPress={handleDelete}
                disabled={isSubmitting}
                className="mt-6 mb-4 flex-row items-center justify-center py-4 rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 active:bg-red-100 dark:active:bg-red-500/20"
              >
                <Trash2 size={20} color="#EF4444" />
                <Text className="ml-2 font-bold text-red-500 dark:text-red-400">Xoá công thức</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <ImageCropperModal
        visible={cropperVisible}
        imageUri={cropperImageUri}
        onCancel={handleCropperCancel}
        onCrop={handleCropped}
      />

      {/* AI Smart Completion Modal */}
      <RecipeSmartCompletionModal
        visible={isAiModalVisible}
        onClose={() => setIsAiModalVisible(false)}
        draftData={buildCurrentRecipeDraftData()}
        onApply={handleAiApply}
      />

      {/* Reanimated Ghost Overlay */}
      {activeDragType && activeData && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 99999,
            elevation: 99999,
          }}
          pointerEvents="none"
        >
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: 16,
                right: 16,
                top: 0,
                opacity: 0.95,
                shadowColor: '#000',
                shadowOpacity: 0.3,
                shadowRadius: 10,
                elevation: 20,
              },
              overlayAnimatedStyle,
            ]}
          >
            {activeDragType === 'ingredient' ? (
              <View
                style={{ height: 56 }}
                className="flex-row items-center bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border-2 border-[#8B5CF6] shadow-xl"
              >
                <GripVertical size={20} color="#8B5CF6" />
                <Text
                  className="ml-3 font-medium text-gray-900 dark:text-slate-100 flex-1 text-base"
                  numberOfLines={1}
                >
                  {activeData?.rawText || 'Nguyên liệu đang di chuyển'}
                </Text>
              </View>
            ) : (
              <View
                style={{ height: 56 }}
                className="flex-row items-center bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border-2 border-[#8B5CF6] shadow-xl"
              >
                <View className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-900/30 items-center justify-center mr-2">
                  <Text className="text-violet-700 dark:text-violet-300 font-bold">
                    {sourceIndex + 1}
                  </Text>
                </View>
                <GripVertical size={20} color={isDark ? '#64748b' : '#9CA3AF'} />
                <Text
                  className="ml-3 font-medium text-gray-900 dark:text-slate-100 flex-1 text-base"
                  numberOfLines={1}
                >
                  {activeData?.text || 'Bước đang di chuyển'}
                </Text>
              </View>
            )}
          </Animated.View>
        </View>
      )}

      <ActionMenuModal
        visible={!!activeIngredientMenu}
        onClose={() => setActiveIngredientMenu(null)}
        onAction={() => {
          if (activeIngredientMenu) confirmDeleteIngredient(activeIngredientMenu);
        }}
        title="Xoá nguyên liệu"
        icon={Trash2}
      />

      <ActionMenuModal
        visible={!!activeStepMenu}
        onClose={() => setActiveStepMenu(null)}
        onAction={() => {
          if (activeStepMenu) confirmDeleteStep(activeStepMenu);
        }}
        title="Xoá bước nấu"
        icon={Trash2}
      />

      <CreateRecipePaywallModal 
        visible={paywallVisible} 
        onClose={() => setPaywallVisible(false)} 
      />
    </View>
  );
}
