import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';
import { cloudinaryPresets, cloudinaryUrl } from '../../src/utils/cloudinary';

const recent = [
  { title: 'Bánh rán dorayaki', uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836' },
  { title: 'Gỏi thịt bò hoa chuối', uri: 'https://images.unsplash.com/photo-1512058564366-18510be2db19' },
  { title: 'Món nháp thịt xào cà chua', uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836' },
];

const savedItems = [
  { title: 'Thịt ba chỉ nướng lá mắc', uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836' },
];

export default function Saved() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Kho Món Ngon Của Bạn</Text>
          <View style={styles.headerBadge} />
        </View>

        <View style={styles.searchBox}>
          <TextInput
            placeholder="Trong Kho Món Ngon Của Bạn"
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.chipsRow}>
          {['Đã Lưu', 'Món-Tủ', 'Món Của Bạn'].map((label) => (
            <TouchableOpacity key={label} style={styles.chip}>
              <Text style={styles.chipText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Các món đã xem gần đây</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroller}>
          {recent.map((item) => (
            <View key={item.title} style={styles.hCard}>
              <Image
                source={{ uri: cloudinaryUrl(item.uri, cloudinaryPresets.card) }}
                style={styles.hCardImage}
              />
              <Text style={styles.hCardText}>{item.title}</Text>
            </View>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Đã lưu ({savedItems.length} món)</Text>
        {savedItems.map((item) => (
          <View key={item.title} style={styles.vCard}>
            <Image
              source={{ uri: cloudinaryUrl(item.uri, cloudinaryPresets.thumb) }}
              style={styles.vCardImage}
            />
            <View style={styles.vCardText}>
              <Text style={styles.vCardTitle}>{item.title}</Text>
              <Text style={styles.vCardSub}>Thêm vào bộ sưu tập</Text>
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Món-tủ (1 món)</Text>
        {savedItems.map((item) => (
          <View key={`${item.title}-fav`} style={styles.vCard}>
            <Image
              source={{ uri: cloudinaryUrl(item.uri, cloudinaryPresets.thumb) }}
              style={styles.vCardImage}
            />
            <View style={styles.vCardText}>
              <Text style={styles.vCardTitle}>{item.title}</Text>
              <Text style={styles.vCardSub}>Công thức yêu thích</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 110 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: { fontSize: 22, fontFamily: FONTS.heading, color: COLORS.ink },
  headerBadge: {
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  searchBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: 12,
    ...SHADOW,
  },
  searchInput: { fontSize: 16, color: COLORS.ink, fontFamily: FONTS.body },
  chipsRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
  },
  chipText: { fontSize: 16, color: COLORS.ink, fontFamily: FONTS.bodyBold },
  sectionTitle: {
    fontSize: 18,
    fontFamily: FONTS.title,
    color: COLORS.ink,
    marginTop: 10,
    marginBottom: 10,
  },
  hScroller: { marginBottom: 14 },
  hCard: { width: 170, marginRight: 12 },
  hCardImage: {
    width: '100%',
    height: 110,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    ...SHADOW,
  },
  hCardText: { marginTop: 6, fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
  vCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  vCardImage: { width: 64, height: 64, borderRadius: 12, backgroundColor: COLORS.line },
  vCardText: { marginLeft: 12, flex: 1 },
  vCardTitle: { fontFamily: FONTS.bodyBold, color: COLORS.ink, marginBottom: 4, fontSize: 16 },
  vCardSub: { fontFamily: FONTS.body, color: COLORS.muted, fontSize: 16 },
});
