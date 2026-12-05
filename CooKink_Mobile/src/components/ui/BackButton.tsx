import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../../theme';

export type BackButtonVariant = 'light' | 'dark' | 'plain';

export type BackButtonProps = Omit<PressableProps, 'style' | 'onPress'> & {
  iconSize?: number;
  iconColor?: string;
  variant?: BackButtonVariant;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const iconColorByVariant: Record<BackButtonVariant, string> = {
  light: COLORS.ink,
  dark: COLORS.white,
  plain: COLORS.ink,
};

export function BackButton({
  iconSize = 24,
  iconColor,
  variant = 'light',
  onPress,
  disabled,
  style,
  ...props
}: BackButtonProps) {
  const router = useRouter();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    router.back();
  };

  return (
    <Pressable
      {...props}
      accessibilityLabel={props.accessibilityLabel || 'Quay lại'}
      accessibilityRole="button"
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      <ChevronLeft
        size={iconSize}
        color={iconColor || iconColorByVariant[variant]}
        strokeWidth={2.4}
      />
    </Pressable>
  );
}

export default BackButton;

const styles = StyleSheet.create({
  base: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.5,
  },
});

const variantStyles = StyleSheet.create({
  light: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOWS.soft,
  },
  dark: {
    backgroundColor: 'rgba(17, 24, 39, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  plain: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: 'transparent',
    padding: SPACING.xs,
  },
});
