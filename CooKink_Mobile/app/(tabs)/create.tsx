import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import {
  X,
  MoreHorizontal,
  Camera,
  GripVertical,
} from 'lucide-react-native';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';
import { mockCreateRecipe } from '../../src/MOCK_DATA/recipes';

type SortableItem = { id: string; text: string };

export default function Create() {
  // MOCK DATA: Khi nối backend, thay mockCreateRecipe bằng data GET /api/recipes/:id
  const [ingredients, setIngredients] = useState<SortableItem[]>(mockCreateRecipe.ingredients);
  const [steps, setSteps] = useState<SortableItem[]>(mockCreateRecipe.steps);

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
          setSteps((data) => data.map((row) => (row.id === item.id ? { ...row, text: value } : row)))
        }
        multiline
      />
      <MoreHorizontal size={20} color={COLORS.muted} />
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
            <TouchableOpacity style={styles.actionBtn}>
              <Text style={styles.actionText}>Lưu</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.publishBtn}>
              <Text style={styles.publishText}>Lên sóng</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn}>
              <MoreHorizontal size={20} color={COLORS.ink} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.uploadBox}>
          <Camera size={30} color={COLORS.muted} />
          <Text style={styles.uploadText}>Đăng tải hình đại diện món ăn</Text>
        </View>

        <TextInput
          placeholder="Tên món: Món canh bí ngon nhất"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
        />
        <TextInput
          placeholder="Hãy chia sẻ với mọi người về món này của bạn nhé..."
          placeholderTextColor={COLORS.muted}
          style={[styles.input, styles.multiline]}
          multiline
        />

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Thời gian nấu</Text>
            <TextInput placeholder="1 tiếng 30 phút" placeholderTextColor={COLORS.muted} style={styles.input} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Khẩu phần</Text>
            <TextInput placeholder="2 người" placeholderTextColor={COLORS.muted} style={styles.input} />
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
          <TouchableOpacity style={styles.inlineBtn}>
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
        <View style={styles.stepImage}>
          <Camera size={26} color={COLORS.muted} />
        </View>
        <TouchableOpacity style={styles.addStep}>
          <Text style={styles.inlineText}>+ Thêm bước</Text>
        </TouchableOpacity>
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
    ...SHADOW,
  },
  uploadText: { color: COLORS.muted, fontFamily: FONTS.body, fontSize: 16 },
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
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
    marginBottom: 12,
  },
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
  stepImage: {
    height: 140,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...SHADOW,
  },
  addStep: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
});
