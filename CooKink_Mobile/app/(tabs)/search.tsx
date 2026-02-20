import React from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import { Search as SearchIcon, ChevronDown } from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';

const filters = ['Toàn thời gian', 'Món phổ biến', 'Món mới'];

export default function Search() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Tìm kiếm</Text>
          <View style={styles.iconBtn}>
            <SearchIcon size={20} color={COLORS.primary} />
          </View>
        </View>

        <View style={styles.filterRow}>
          {filters.map((label) => (
            <TouchableOpacity key={label} style={styles.filterChip}>
              <Text style={styles.filterText}>{label}</Text>
              <ChevronDown size={18} color={COLORS.muted} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.searchBox}>
          <SearchIcon size={20} color={COLORS.muted} />
          <TextInput
            placeholder="Gõ tên nguyên liệu hoặc món ăn..."
            placeholderTextColor={COLORS.muted}
            style={styles.input}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Gợi ý hôm nay</Text>
          <Text style={styles.cardSub}>Khám phá công thức hợp khẩu vị của bạn.</Text>
          <TouchableOpacity style={styles.cardBtn}>
            <Text style={styles.cardBtnText}>Khám phá ngay</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 110 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 26, fontFamily: FONTS.heading, color: COLORS.ink },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  filterRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 16 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterText: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  input: { flex: 1, fontFamily: FONTS.body, fontSize: 16, color: COLORS.ink },
  card: {
    marginTop: 18,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  cardTitle: { fontFamily: FONTS.title, fontSize: 18, color: COLORS.ink, marginBottom: 6 },
  cardSub: { fontFamily: FONTS.body, color: COLORS.muted, marginBottom: 14, fontSize: 16 },
  cardBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  cardBtnText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
});
