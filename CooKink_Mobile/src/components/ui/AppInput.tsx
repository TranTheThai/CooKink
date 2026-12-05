import React, { forwardRef } from 'react';
import {
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { COLORS, FONTS, RADIUS, SPACING } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { AppTextInput } from './AppTextInput';

type AppInputProps = TextInputProps & {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputContainerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
};

export const AppInput = forwardRef<TextInput, AppInputProps>(
  (
    {
      label,
      error,
      leftIcon,
      rightIcon,
      containerStyle,
      inputContainerStyle,
      inputStyle,
      placeholderTextColor = COLORS.muted,
      multiline,
      style,
      ...props
    },
    ref,
  ) => {
    const { colors, isDark } = useTheme();

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? <AppText variant="label">{label}</AppText> : null}
        <View
          style={[
            styles.inputWrap,
            multiline ? styles.inputWrapMultiline : null,
            error ? styles.inputWrapError : null,
            {
              borderColor: error ? colors.danger : colors.line,
              backgroundColor: colors.surfaceSoft,
              shadowOpacity: isDark ? 0 : 0.08,
            },
            inputContainerStyle,
          ]}
        >
          {leftIcon}
          <AppTextInput
            ref={ref}
            placeholderTextColor={placeholderTextColor || colors.muted}
            multiline={multiline}
            style={[
              styles.input,
              multiline ? styles.inputMultiline : null,
              { color: colors.ink },
              inputStyle,
              style,
            ]}
            {...props}
          />
          {rightIcon}
        </View>
        {error ? (
          <AppText variant="caption" color={colors.danger}>
            {error}
          </AppText>
        ) : null}
      </View>
    );
  },
);

AppInput.displayName = 'AppInput';

const styles = StyleSheet.create({
  container: {
    gap: SPACING.xs,
  },
  inputWrap: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
  },
  inputWrapMultiline: {
    minHeight: 112,
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm,
  },
  inputWrapError: {
    borderColor: COLORS.danger,
  },
  input: {
    flex: 1,
    color: COLORS.ink,
    fontFamily: FONTS.body,
    fontSize: 15,
    paddingVertical: 0,
  },
  inputMultiline: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
});
