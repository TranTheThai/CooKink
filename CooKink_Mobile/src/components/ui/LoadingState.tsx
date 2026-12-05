import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { COLORS, SPACING } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';

type LoadingStateProps = {
  title?: string;
  style?: StyleProp<ViewStyle>;
};

export function LoadingState({ title = 'Đang tải...', style }: LoadingStateProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.spinnerWrap, { backgroundColor: colors.surfaceSoft, borderColor: colors.line }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
      <AppText variant="caption" color={colors.muted}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    padding: SPACING.xl,
  },
  spinnerWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
});
