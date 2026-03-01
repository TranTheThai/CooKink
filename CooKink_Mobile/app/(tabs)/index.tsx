import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Sparkles, Search } from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';
import { cloudinaryPresets, cloudinaryUrl } from '../../src/utils/cloudinary';

const { width } = Dimensions.get('window');
const CARD_W = (width - 52) / 2;

const filters = ['Hôm nay', 'Hôm qua', 'Tháng này', 'Khác'];

const trending = [
  { title: 'thịt ba chỉ', uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836' },
  {
    title: 'bánh ngọt đơn giản',
    uri: 'https://images.unsplash.com/photo-1509440159596-0249088772ff',
  },
  { title: 'bò', uri: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141' },
  { title: 'món ngon từ heo', uri: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c' },
  { title: 'khoai tây', uri: 'https://images.unsplash.com/photo-1506806732259-39c2d0268443' },
  {
    title: 'món ngon mỗi ngày',
    uri: 'https://images.unsplash.com/photo-1499028344343-cd173ffc68a9',
  },
];

const premium = [
  {
    title: 'Món được yêu thích nhất',
    subtitle: 'Từ cộng đồng ẩm thực',
    uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
  },
  {
    title: 'Món có nhiều lượt xem nhất',
    subtitle: 'Cập nhật hôm nay',
    uri: 'https://images.unsplash.com/photo-1512058564366-18510be2db19',
  },
];

export default function Home() {
  return (
    <Screen>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>CooKink</Text>
            <Text style={styles.brandSub}>Bếp thông minh của bạn</Text>
          </View>
          <TouchableOpacity style={styles.aiBtn}>
            <Sparkles size={20} color="#fff" />
            <Text style={styles.aiText}>Trợ lý AI</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chipsRow}>
          {filters.map((label) => {
            const isActive = label === 'Tháng này';
            return (
              <TouchableOpacity key={label} style={[styles.chip, isActive && styles.chipActive]}>
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.metricCard}>
          <View>
            <Text style={styles.metricLabel}>0 công thức</Text>
            <Text style={styles.metricValue}>0</Text>
          </View>
          <View style={styles.metricBadge}>
            <Sparkles size={22} color={COLORS.primary2} />
          </View>
        </View>

        <View style={styles.searchBox}>
          <Search size={20} color={COLORS.muted} />
          <TextInput
            placeholder="Gõ vào tên nguyên liệu..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
          />
          <TouchableOpacity style={styles.searchBtn}>
            <Text style={styles.searchBtnText}>Tìm</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Từ khóa thịnh hành</Text>
          <Text style={styles.sectionSub}>Cập nhật 04:33</Text>
        </View>

        <View style={styles.grid}>
          {trending.map((item) => (
            <View key={item.title} style={styles.card}>
              <Image
                source={{ uri: cloudinaryUrl(item.uri, cloudinaryPresets.card) }}
                style={styles.cardImage}
              />
              <View style={styles.cardOverlay} />
              <Text style={styles.cardText}>{item.title}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Premium</Text>
        </View>

        {premium.map((item) => (
          <TouchableOpacity key={item.title} style={styles.premiumRow}>
            <Image
              source={{ uri: cloudinaryUrl(item.uri, cloudinaryPresets.thumb) }}
              style={styles.premiumImage}
            />
            <View style={styles.premiumText}>
              <Text style={styles.premiumTitle}>{item.title}</Text>
              <Text style={styles.premiumSub}>{item.subtitle}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 18, paddingBottom: 110 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brand: { fontSize: 26, fontFamily: FONTS.heading, color: COLORS.ink },
  brandSub: { fontSize: 16, color: COLORS.muted, marginTop: 4, fontFamily: FONTS.body },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.primary2,
    ...SHADOW,
  },
  aiText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
  chipsRow: { flexDirection: 'row', gap: 10, marginBottom: 16, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.chip,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.muted },
  chipTextActive: { color: '#fff' },
  metricCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
    marginBottom: 16,
  },
  metricLabel: { color: COLORS.muted, fontFamily: FONTS.bodyBold, fontSize: 16 },
  metricValue: { fontSize: 34, fontFamily: FONTS.heading, color: COLORS.primary2 },
  metricBadge: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: 'rgba(123, 97, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...SHADOW,
    marginBottom: 18,
  },
  searchInput: { flex: 1, fontFamily: FONTS.body, fontSize: 16, color: COLORS.ink },
  searchBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  searchBtnText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontFamily: FONTS.title, color: COLORS.ink },
  sectionSub: { fontSize: 16, color: COLORS.muted, fontFamily: FONTS.body },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  card: {
    width: CARD_W,
    height: 120,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    ...SHADOW,
  },
  cardImage: { width: '100%', height: '100%' },
  cardOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  cardText: {
    position: 'absolute',
    left: 12,
    bottom: 10,
    color: '#fff',
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowRadius: 4,
  },
  premiumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  premiumImage: { width: 70, height: 70, borderRadius: 12, backgroundColor: COLORS.line },
  premiumText: { marginLeft: 12, flex: 1 },
  premiumTitle: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.ink },
  premiumSub: { fontSize: 16, color: COLORS.muted, marginTop: 2, fontFamily: FONTS.body },
});
