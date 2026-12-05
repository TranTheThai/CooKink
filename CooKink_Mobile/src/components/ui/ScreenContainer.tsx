import React from 'react';
import {
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { LAYOUT } from '../../theme';

export type ScreenContainerProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  backgroundStyle?: StyleProp<ViewStyle>;
  safeArea?: boolean;
  padded?: boolean;
  scroll?: boolean;
  edges?: Edge[];
};

export function ScreenContainer({
  children,
  style,
  backgroundStyle,
  safeArea = true,
  padded = false,
  scroll = false,
  edges = ['top', 'left', 'right'],
}: ScreenContainerProps) {
  const { isDark } = useTheme();

  const content = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[padded ? styles.padded : null, style]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.body, padded ? styles.padded : null, style]}>{children}</View>
  );

  return (
    <View
      style={[
        styles.background,
        { backgroundColor: isDark ? '#0F0A1E' : '#FFFFFF' },
        backgroundStyle,
      ]}
    >
      {safeArea ? (
        <SafeAreaView style={styles.flex} edges={edges}>
          {content}
        </SafeAreaView>
      ) : (
        <View style={styles.flex}>{content}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  padded: {
    padding: LAYOUT.screenPadding,
  },
});
