import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'outline' | 'danger' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'style'> & {
  title?: string;
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

// Removed static textColorByVariant to support dynamic theme colors
export function Button({
  title,
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  fullWidth,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  ...props
}: ButtonProps) {
  const { colors, isDark } = useTheme();
  const isDisabled = Boolean(disabled || loading);
  const showPrimaryGradient = variant === 'primary';

  const textColor = {
    primary: '#FFFFFF',
    outline: colors.ink,
    danger: '#EF4444',
    secondary: colors.primaryDark,
    ghost: colors.primaryDark,
  }[variant];

  const dynamicVariantStyle: ViewStyle = {
    primary: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    outline: {
      backgroundColor: isDark ? colors.surfaceElevated : 'rgba(255, 255, 255, 0.9)',
      borderColor: colors.line,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 18,
      elevation: 3,
    },
    danger: {
      backgroundColor: isDark ? 'rgba(251, 113, 133, 0.15)' : 'rgba(251, 113, 133, 0.08)',
      borderColor: 'rgba(251, 113, 133, 0.22)',
    },
    secondary: {
      backgroundColor: isDark ? 'rgba(155, 133, 255, 0.15)' : 'rgba(124, 92, 255, 0.1)',
      borderColor: 'rgba(124, 92, 255, 0.14)',
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
  }[variant];

  const dynamicPressedStyle: ViewStyle = {
    primary: {
      transform: [{ scale: 0.98 }],
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.45,
      shadowRadius: 24,
    },
    outline: {
      transform: [{ scale: 0.98 }],
      backgroundColor: isDark ? colors.soft : '#FFFFFF',
      borderColor: colors.lineStrong,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
      elevation: 4,
    },
    danger: {
      transform: [{ scale: 0.98 }],
      borderColor: 'rgba(251, 113, 133, 0.28)',
      backgroundColor: 'rgba(251, 113, 133, 0.12)',
      shadowColor: '#FB7185',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 22,
      elevation: 4,
    },
    secondary: {
      transform: [{ scale: 0.98 }],
      backgroundColor: isDark ? 'rgba(155, 133, 255, 0.25)' : 'rgba(124, 92, 255, 0.16)',
    },
    ghost: {
      transform: [{ scale: 0.98 }],
      backgroundColor: isDark ? 'rgba(155, 133, 255, 0.15)' : 'rgba(124, 92, 255, 0.08)',
    },
  }[variant];

  const flattenedStyle = StyleSheet.flatten([
    styles.base,
    sizeStyles[size],
    dynamicVariantStyle,
    style,
  ]);
  const currentBorderRadius = (flattenedStyle as ViewStyle)?.borderRadius ?? 16;

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        dynamicVariantStyle,
        showPrimaryGradient ? styles.primaryShadow : null,
        fullWidth ? styles.fullWidth : null,
        pressed && !isDisabled ? dynamicPressedStyle : null,
        isDisabled ? styles.disabled : null,
        style,
        showPrimaryGradient ? styles.primaryTransparent : null,
      ]}
    >
      {showPrimaryGradient ? (
        <LinearGradient
          colors={['#FF7AE8', '#8B5CF6', '#3BA4FF']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.gradient, sizeStyles[size], { borderRadius: currentBorderRadius, width: fullWidth ? '100%' : undefined }]}
        >
          {loading ? (
            <View style={styles.content}><ActivityIndicator color={textColor} size="small" /></View>
          ) : (
            <View style={styles.content}>
              {leftIcon}
              {children || title ? (
                <AppText 
                  maxFontSizeMultiplier={1.2}
                  style={[styles.text, { color: textColor }, textStyle]}
                >
                  {children || title}
                </AppText>
              ) : null}
              {rightIcon}
            </View>
          )}
        </LinearGradient>
      ) : (
        <View style={[styles.content, sizeStyles[size], { width: fullWidth ? '100%' : undefined, borderRadius: currentBorderRadius }]}>
          {loading ? (
            <ActivityIndicator color={textColor} size="small" />
          ) : (
            <>
              {leftIcon}
              {children || title ? (
                <AppText 
                  maxFontSizeMultiplier={1.2}
                  style={[styles.text, { color: textColor }, textStyle]}
                >
                  {children || title}
                </AppText>
              ) : null}
              {rightIcon}
            </>
          )}
        </View>
      )}
    </Pressable>
  );
}

export const AppButton = Button;

export default Button;

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  text: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  gradient: {
    borderRadius: 24,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.6,
  },
  primaryShadow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 4,
  },
  primaryTransparent: {
    borderWidth: 0,
  },
});

const sizeStyles = StyleSheet.create({
  sm: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    minWidth: 76,
  },
  md: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    minWidth: 96,
  },
  lg: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    minWidth: 120,
  },
});

// Dynamic styles are defined inside the component
