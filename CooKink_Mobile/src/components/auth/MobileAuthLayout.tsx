import React from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import {
  BookOpen,
  ChefHat,
  Heart,
  Search,
  Sparkles,
  UsersRound,
} from 'lucide-react-native';
import { AppText } from '../ui';
import { COLORS, FONTS, SHADOWS, SPACING } from '../../theme';
import { useTheme } from '../../context/ThemeContext';

type MobileAuthLayoutProps = {
  heading: string;
  subheading: string;
  children: React.ReactNode;
};

type FeatureItem = {
  id: string;
  title: string;
  description: string;
  renderIcon: (color: string) => React.ReactElement;
};

const LOGO_SOURCE = require('../../../assets/logoCooKink.png');

const featureItems: FeatureItem[] = [
  {
    id: 'recipes',
    title: 'Hàng ngàn công thức',
    description: 'Đa dạng món ngon mỗi ngày.',
    renderIcon: (color) => <BookOpen size={18} color={color} />,
  },
  {
    id: 'community',
    title: 'Cộng đồng yêu bếp',
    description: 'Chia sẻ và học hỏi cùng nhau.',
    renderIcon: (color) => <UsersRound size={18} color={color} />,
  },
  {
    id: 'discover',
    title: 'Khám phá mỗi ngày',
    description: 'Tìm cảm hứng từ công thức được cộng đồng chia sẻ.',
    renderIcon: (color) => <Search size={18} color={color} />,
  },
  {
    id: 'favorites',
    title: 'Yêu thích và theo dõi',
    description: 'Lưu món ngon bạn thích và theo dõi đầu bếp bạn quan tâm.',
    renderIcon: (color) => <Heart size={18} color={color} />,
  },
];

export function MobileAuthLayout({
  heading,
  subheading,
  children,
}: MobileAuthLayoutProps) {
  const { height, width } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const isCompact = height < 760 || width < 380;

  return (
    <View style={[styles.screen, isCompact && styles.screenCompact]}>
      <View style={[styles.brandBlock, isCompact && styles.brandBlockCompact]}>
        <View style={styles.brandRow}>
          <Image source={LOGO_SOURCE} style={styles.logo} />
          <View style={styles.wordmarkRow}>
            <AppText style={styles.wordmarkBase}>CooK</AppText>
            <MaskedView
              style={styles.wordmarkMask}
              maskElement={<AppText style={styles.wordmarkHighlight}>ink</AppText>}
            >
              <LinearGradient
                colors={['#6D59E8', '#CD8CFF', '#9FD4FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <AppText style={[styles.wordmarkHighlight, styles.wordmarkHidden]}>ink</AppText>
              </LinearGradient>
            </MaskedView>
          </View>
        </View>

        <AppText
          variant="display"
          style={[styles.heading, isCompact && styles.headingCompact]}
        >
          {heading}
        </AppText>
        <AppText
          variant="body"
          color={colors.muted}
          style={[styles.subheading, isCompact && styles.subheadingCompact]}
        >
          {subheading}
        </AppText>
      </View>

      <View
        style={[
          styles.authCard,
          {
            backgroundColor: isDark ? 'rgba(23,27,46,0.94)' : 'rgba(255,255,255,0.94)',
            borderColor: isDark ? colors.line : 'rgba(255,255,255,0.7)',
            shadowOpacity: isDark ? 0.32 : SHADOWS.card.shadowOpacity,
          },
        ]}
      >
        {children}
      </View>

      <View
        style={[
          styles.featureCard,
          {
            backgroundColor: isDark ? 'rgba(23,27,46,0.74)' : 'rgba(255,255,255,0.48)',
            borderColor: isDark ? colors.line : 'rgba(255,255,255,0.72)',
            shadowOpacity: isDark ? 0.24 : SHADOWS.soft.shadowOpacity,
          },
        ]}
      >
        <View style={styles.featureHeader}>
          <View style={[styles.featureBadge, { backgroundColor: colors.softBlue }]}>
            <ChefHat size={18} color={colors.primaryDark} />
          </View>
          <AppText variant="title" style={styles.featureTitle}>
            Chia sẻ đam mê nấu ăn
          </AppText>
          <Sparkles size={20} color="#B14FFF" />
        </View>

        <AppText variant="body" style={styles.featureDescription}>
          Tham gia cộng đồng yêu bếp núc, chia sẻ công thức và khám phá hàng ngàn món ăn hấp dẫn.
        </AppText>

        <View style={styles.featureList}>
          {featureItems.map((item) => (
            <View key={item.id} style={styles.featureItem}>
              <View style={[styles.featureItemIcon, { backgroundColor: colors.softBlue }]}>
                {item.renderIcon(colors.primaryDark)}
              </View>
              <View style={styles.featureItemContent}>
                <AppText variant="subtitle" style={styles.featureItemTitle}>
                  {item.title}
                </AppText>
                <AppText variant="body" style={styles.featureItemDescription}>
                  {item.description}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export const authFormStyles = StyleSheet.create({
  form: {
    gap: SPACING.md,
  },
  inputContainer: {
    gap: SPACING.xs,
  },
  inputWrap: {
    minHeight: 54,
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderColor: 'rgba(208, 214, 235, 0.9)',
    ...SHADOWS.soft,
  },
  inputWrapError: {
    borderColor: COLORS.danger,
  },
  inputText: {
    fontSize: 16,
  },
});

const styles = StyleSheet.create({
  screen: {
    width: '100%',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING['2xl'],
    gap: SPACING.lg,
    overflow: 'hidden',
  },
  screenCompact: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    gap: SPACING.md,
  },
  brandBlock: {
    gap: SPACING.sm,
  },
  brandBlockCompact: {
    gap: SPACING.xs,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 18,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmarkBase: {
    fontFamily: 'DancingScript_700Bold',
    fontSize: 34,
    lineHeight: 40,
    color: '#3B3146',
  },
  wordmarkMask: {
    flexDirection: 'row',
  },
  wordmarkHighlight: {
    fontFamily: 'DancingScript_700Bold',
    fontSize: 34,
    lineHeight: 40,
  },
  wordmarkHidden: {
    opacity: 0,
  },
  heading: {
    marginTop: SPACING.xs,
    fontSize: 30,
    lineHeight: 38,
    color: '#16213E',
  },
  headingCompact: {
    marginTop: 2,
    fontSize: 27,
    lineHeight: 34,
  },
  subheading: {
    fontSize: 16,
    lineHeight: 26,
    maxWidth: 360,
  },
  subheadingCompact: {
    fontSize: 15,
    lineHeight: 24,
  },
  authCard: {
    padding: SPACING.lg,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    ...SHADOWS.card,
  },
  featureCard: {
    padding: SPACING.lg,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    ...SHADOWS.soft,
  },
  featureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  featureBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderWidth: 1,
    borderColor: 'rgba(189, 200, 245, 0.65)',
  },
  featureTitle: {
    flex: 1,
    fontSize: 18,
    lineHeight: 26,
    color: '#1B2352',
  },
  featureDescription: {
    marginTop: SPACING.md,
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.primaryDark,
  },
  featureList: {
    marginTop: SPACING.lg,
    gap: SPACING.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  featureItemIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(189, 200, 245, 0.7)',
  },
  featureItemContent: {
    flex: 1,
    gap: 2,
  },
  featureItemTitle: {
    fontFamily: FONTS.title,
    fontSize: 17,
    lineHeight: 24,
    color: '#16213E',
  },
  featureItemDescription: {
    fontSize: 15,
    lineHeight: 23,
    color: COLORS.primaryDark,
  },
});
