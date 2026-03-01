import React, { useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  X,
  MoreHorizontal,
  Camera,
  GripVertical,
} from 'lucide-react-native';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import * as ImagePicker from 'expo-image-picker';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';
import { mockCreateRecipe } from '../../src/MOCK_DATA/recipes';
import { useAuth } from '../../src/context/AuthContext';
import { uploadToCloudinary } from '../../src/services/uploads';
import { createRecipe, updateRecipe } from '../../src/services/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../../src/utils/cloudinary';

type SortableItem = { id: string; text: string; imageUrl?: string | null };

export default function Create() {
  const { token } = useAuth();
  // MOCK DATA: Khi nối backend, thay mockCreateRecipe bằng data GET /api/recipes/:id
  const [ingredients, setIngredients] = useState<SortableItem[]>(mockCreateRecipe.ingredients);
  const [steps, setSteps] = useState<SortableItem[]>(
    mockCreateRecipe.steps.map((item) => ({ ...item, imageUrl: null }))
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('');
  const [cookTimeMin, setCookTimeMin] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [recipeId, setRecipeId] = useState<string | null>(null);

  const guardAuth = (kind: 'upload' | 'save') => {
    if (token) return true;
    const message =
      kind === 'upload' ? 'Bạn cần đăng nhập để tải ảnh.' : 'Bạn cần đăng nhập để lưu công thức.';
    if (kind === 'upload') {
      setUploadError(message);
    } else {
      setSaveError(message);
    }
    return false;
  };

  const makeId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

  const toNumberOrUndefined = (value: string) => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const requestMediaPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status === 'granted') return true;
    Alert.alert('Cần quyền truy cập ảnh', 'Vui lòng cấp quyền thư viện ảnh để tải ảnh lên.');
    return false;
  };

  const pickImages = async (multiple = false) => {
    const ok = await requestMediaPermission();
    if (!ok) return [];
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: multiple,
      selectionLimit: multiple ? 6 : 1,
      quality: 0.85,
    });
    if (result.canceled) return [];
    return result.assets.map((asset) => asset.uri).filter(Boolean);
  };

  const handleCoverPick = async () => {
    if (!guardAuth('upload')) return;
    const [uri] = await pickImages(false);
    if (!uri) return;
    setUploadError('');
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(uri, token!, 'cookink/recipes/cover');
      setCoverImageUrl(url);
    } catch (err: any) {
      setUploadError(err?.message || 'Tải ảnh thất bại.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleGalleryPick = async () => {
    if (!guardAuth('upload')) return;
    const uris = await pickImages(true);
    if (uris.length === 0) return;
    setUploadError('');
    try {
      setIsUploading(true);
      const uploads = await Promise.all(
        uris.map((uri) => uploadToCloudinary(uri, token!, 'cookink/recipes/gallery'))
      );
      setGalleryImages((prev) => [...prev, ...uploads]);
    } catch (err: any) {
      setUploadError(err?.message || 'Tải ảnh thất bại.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleStepImagePick = async (stepId: string) => {
    if (!guardAuth('upload')) return;
    const [uri] = await pickImages(false);
    if (!uri) return;
    setUploadError('');
    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(uri, token!, 'cookink/recipes/steps');
      setSteps((data) => data.map((row) => (row.id === stepId ? { ...row, imageUrl: url } : row)));
    } catch (err: any) {
      setUploadError(err?.message || 'Tải ảnh thất bại.');
    } finally {
      setIsUploading(false);
    }
  };

  const addIngredient = () =>
    setIngredients((data) => [...data, { id: makeId('ing'), text: '' }]);

  const addStep = () =>
    setSteps((data) => [...data, { id: makeId('step'), text: '', imageUrl: null }]);

  const buildPayload = (isPublic: boolean) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      throw new Error('Vui lòng nhập tên món.');
    }

    const cleanIngredients = ingredients
      .map((item) => item.text.trim())
      .filter(Boolean)
      .map((text) => ({ name: text }));

    const cleanSteps = steps
      .map((item, index) => ({
        order: index + 1,
        text: item.text.trim(),
        imageUrl: item.imageUrl || undefined,
      }))
      .filter((step) => step.text);

    return {
      title: cleanTitle,
      description: description.trim() || undefined,
      coverImageUrl: coverImageUrl || undefined,
      images: galleryImages.length ? galleryImages : undefined,
      servings: toNumberOrUndefined(servings),
      cookTimeMin: toNumberOrUndefined(cookTimeMin),
      ingredients: cleanIngredients,
      steps: cleanSteps,
      isPublic,
    };
  };

  const handleSave = async (isPublic: boolean) => {
    setSaveError('');
    setSaveSuccess('');
    if (!guardAuth('save')) return;
    try {
      setIsSaving(true);
      const payload = buildPayload(isPublic);
      if (recipeId) {
        await updateRecipe(recipeId, payload, token!);
        setSaveSuccess('Đã cập nhật công thức.');
      } else {
        const response = await createRecipe(payload, token!);
        const id = response?._id;
        if (id) setRecipeId(id);
        setSaveSuccess('Đã tạo công thức.');
      }
    } catch (err: any) {
      setSaveError(err?.message || 'Lưu công thức thất bại.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderIngredient = ({ item, drag, isActive }: RenderItemParams<SortableItem>) => (
    <View style={[styles.sortRow, isActive && styles.dragging]}>
      <TouchableOpacity onLongPress={drag} style={styles.dragHandle}>
        <GripVertical size={22} color={COLORS.muted} />
      </TouchableOpacity>
      <TextInput
        style={styles.input}
        value={item.text}
        onChangeText={(value) =>
          setIngredients((data) => data.map((row) => (row.id === item.id ? { ...row, text: value } : row)))
        }
      />
      <MoreHorizontal size={20} color={COLORS.muted} />
    </View>
  );

  const renderStep = ({ item, drag, isActive, index }: RenderItemParams<SortableItem>) => (
    <View style={[styles.stepRow, isActive && styles.dragging]}>
      <View style={styles.stepHeader}>
        <View style={styles.stepIndex}>
          <Text style={styles.stepIndexText}>{index + 1}</Text>
        </View>
        <TouchableOpacity onLongPress={drag} style={styles.dragHandle}>
          <GripVertical size={22} color={COLORS.muted} />
        </TouchableOpacity>
        <TextInput
          style={[styles.input, styles.stepInput]}
          value={item.text}
          onChangeText={(value) =>
            setSteps((data) =>
              data.map((row) => (row.id === item.id ? { ...row, text: value } : row))
            )
          }
          multiline
        />
        <TouchableOpacity
          style={styles.cameraBtn}
          onPress={() => handleStepImagePick(item.id)}
          disabled={isUploading}
        >
          <Camera size={18} color={COLORS.muted} />
        </TouchableOpacity>
      </View>
      {item.imageUrl ? (
        <Image
          source={{ uri: cloudinaryUrl(item.imageUrl, cloudinaryPresets.step) }}
          style={styles.stepPreview}
        />
      ) : null}
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn}>
            <X size={20} color={COLORS.ink} />
          </TouchableOpacity>
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleSave(false)} disabled={isSaving}>
              <Text style={styles.actionText}>{isSaving ? 'Đang lưu...' : 'Lưu'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.publishBtn} onPress={() => handleSave(true)} disabled={isSaving}>
              <Text style={styles.publishText}>{isSaving ? 'Đang lưu...' : 'Lên sóng'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn}>
              <MoreHorizontal size={20} color={COLORS.ink} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.uploadBox} onPress={handleCoverPick} disabled={isUploading}>
          {coverImageUrl ? (
            <Image
              source={{ uri: cloudinaryUrl(coverImageUrl, cloudinaryPresets.cover) }}
              style={styles.coverImage}
            />
          ) : (
            <>
              <Camera size={30} color={COLORS.muted} />
              <Text style={styles.uploadText}>Đăng tải hình đại diện món ăn</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.galleryRow}>
          <TouchableOpacity style={styles.inlineBtn} onPress={handleGalleryPick} disabled={isUploading}>
            <Text style={styles.inlineText}>+ Thêm ảnh món ăn</Text>
          </TouchableOpacity>
        </View>
        {galleryImages.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.galleryList}>
            {galleryImages.map((uri) => (
              <View key={uri} style={styles.galleryItem}>
                <Image
                  source={{ uri: cloudinaryUrl(uri, cloudinaryPresets.gallery) }}
                  style={styles.galleryImage}
                />
              </View>
            ))}
          </ScrollView>
        )}

        <TextInput
          placeholder="Tên món: Món canh bí ngon nhất"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          placeholder="Hãy chia sẻ với mọi người về món này của bạn nhé..."
          placeholderTextColor={COLORS.muted}
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Thời gian nấu</Text>
            <TextInput
              placeholder="30"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              keyboardType="number-pad"
              value={cookTimeMin}
              onChangeText={setCookTimeMin}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Khẩu phần</Text>
            <TextInput
              placeholder="2"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              keyboardType="number-pad"
              value={servings}
              onChangeText={setServings}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Nguyên liệu</Text>
        <DraggableFlatList
          data={ingredients}
          keyExtractor={(item) => item.id}
          onDragEnd={({ data }) => setIngredients(data)}
          renderItem={renderIngredient}
          scrollEnabled={false}
        />
        <View style={styles.inlineButtons}>
          <TouchableOpacity style={styles.inlineBtn}>
            <Text style={styles.inlineText}>+ Phần</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.inlineBtn} onPress={addIngredient}>
            <Text style={styles.inlineText}>+ Nguyên liệu</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Cách làm</Text>
        <DraggableFlatList
          data={steps}
          keyExtractor={(item) => item.id}
          onDragEnd={({ data }) => setSteps(data)}
          renderItem={renderStep}
          scrollEnabled={false}
        />
        <TouchableOpacity style={styles.addStep} onPress={addStep}>
          <Text style={styles.inlineText}>+ Thêm bước</Text>
        </TouchableOpacity>
        {(uploadError || saveError || saveSuccess) && (
          <View style={styles.noticeStack}>
            {uploadError ? <Text style={styles.noticeError}>{uploadError}</Text> : null}
            {saveError ? <Text style={styles.noticeError}>{saveError}</Text> : null}
            {saveSuccess ? <Text style={styles.noticeSuccess}>{saveSuccess}</Text> : null}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 120 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  actionRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
  },
  actionText: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
  publishBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  publishText: { color: '#FFFFFF', fontFamily: FONTS.bodyBold, fontSize: 16 },
  uploadBox: {
    height: 160,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    gap: 6,
    overflow: 'hidden',
    ...SHADOW,
  },
  uploadText: { color: COLORS.muted, fontFamily: FONTS.body, fontSize: 16 },
  coverImage: { width: '100%', height: '100%' },
  galleryRow: { flexDirection: 'row', marginBottom: 12 },
  galleryList: { marginBottom: 16 },
  galleryItem: {
    width: 86,
    height: 86,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
    marginRight: 10,
    overflow: 'hidden',
  },
  galleryImage: { width: '100%', height: '100%' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
    fontFamily: FONTS.body,
    fontSize: 16,
  },
  multiline: { height: 90, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  field: { flex: 1 },
  label: { fontFamily: FONTS.bodyBold, marginBottom: 6, color: COLORS.ink, fontSize: 16 },
  sectionTitle: { fontSize: 18, fontFamily: FONTS.title, marginTop: 10, marginBottom: 12 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
    marginBottom: 10,
  },
  dragHandle: {
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  dragging: {
    backgroundColor: '#fff',
    ...SHADOW,
  },
  inlineButtons: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  inlineBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 10,
    borderRadius: 14,
    alignItems: 'center',
  },
  inlineText: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
  stepRow: {
    flexDirection: 'column',
    gap: 8,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
    marginBottom: 12,
  },
  stepHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepIndex: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  stepIndexText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
  stepInput: { flex: 1, minHeight: 70 },
  cameraBtn: {
    width: 32,
    height: 32,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  stepPreview: {
    height: 140,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
  },
  addStep: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  noticeStack: { gap: 8, marginTop: 16, marginBottom: 32 },
  noticeError: {
    borderWidth: 1,
    borderColor: '#f2b8b5',
    backgroundColor: '#fdecea',
    color: '#b42318',
    padding: 10,
    borderRadius: 12,
    fontFamily: FONTS.body,
    fontSize: 14,
  },
  noticeSuccess: {
    borderWidth: 1,
    borderColor: '#a6efc2',
    backgroundColor: '#ecfdf3',
    color: '#027a48',
    padding: 10,
    borderRadius: 12,
    fontFamily: FONTS.body,
    fontSize: 14,
  },
});
