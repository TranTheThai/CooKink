import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

type EmptyStateProps = {
  title: string;
  message?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function EmptyState({
  title,
  message,
  icon,
  actionLabel,
  onActionPress,
  style,
}: EmptyStateProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceSoft,
          borderColor: colors.line,
          shadowOpacity: isDark ? 0 : 0.1,
        },
        style,
      ]}
    >
      {icon ? <View style={[styles.iconWrap, { backgroundColor: colors.soft }]}>{icon}</View> : null}
      <AppText variant="subtitle" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" color={colors.muted} align="center" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {actionLabel && onActionPress ? (
        <AppButton title={actionLabel} onPress={onActionPress} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.softBlue,
    marginBottom: SPACING.md,
  },
  message: {
    marginTop: SPACING.xs,
  },
  action: {
    marginTop: SPACING.lg,
  },
});
