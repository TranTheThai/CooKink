import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import Screen from '../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../src/theme';

export default function Settings() {
  return (
    <Screen>
      <View style={styles.content}>
        <Text style={styles.title}>Quản lý dữ liệu</Text>
        <View style={styles.card}>
          <Text style={styles.rowText}>Xóa toàn bộ dữ liệu</Text>
        </View>
        <View style={styles.cardRow}>
          <Text style={styles.rowText}>Tự động xóa dữ liệu sau 60 ngày</Text>
          <Switch value={false} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  title: { fontSize: 22, fontFamily: FONTS.heading, color: COLORS.ink, marginBottom: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
    marginBottom: 12,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  rowText: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
});
