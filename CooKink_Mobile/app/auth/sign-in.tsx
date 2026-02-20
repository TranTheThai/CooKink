import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';

export default function SignIn() {
  return (
    <Screen>
      <View style={styles.content}>
        <Text style={styles.title}>Đăng nhập</Text>
        <View style={styles.card}>
          <TextInput placeholder="Email" placeholderTextColor={COLORS.muted} style={styles.input} />
          <TextInput placeholder="Mật khẩu" placeholderTextColor={COLORS.muted} style={styles.input} secureTextEntry />
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>Tiếp tục</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  title: { fontSize: 24, fontFamily: FONTS.heading, color: COLORS.ink, marginBottom: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    fontFamily: FONTS.body,
    fontSize: 16,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
});
