import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  User,
  Users,
  Clock,
  Settings,
  HelpCircle,
  Phone,
  Send,
  ChevronRight,
} from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';

const sections = [
  {
    title: 'Bếp cá nhân',
    icon: User,
  },
  {
    title: 'Các bạn bếp',
    icon: Users,
  },
  {
    title: 'Món vừa xem',
    icon: Clock,
  },
  {
    title: 'Cài đặt',
    icon: Settings,
  },
  {
    title: 'Câu hỏi thường gặp',
    icon: HelpCircle,
  },
  {
    title: 'Gửi góp ý',
    icon: Send,
  },
];

export default function Profile() {
  return (
    <Screen>
      <View style={styles.content}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <User size={28} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.name}>Trần Thế Thái</Text>
            <Text style={styles.handle}>@cook_115353451</Text>
          </View>
        </View>

        <View style={styles.listCard}>
          {sections.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              style={[styles.row, index === sections.length - 1 && styles.rowLast]}
            >
              <View style={styles.rowIcon}>
                <item.icon size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.rowText}>{item.title}</Text>
              <ChevronRight size={20} color={COLORS.muted} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footerCard}>
          <Phone size={20} color={COLORS.primary} />
          <Text style={styles.footerText}>Gọi tổng đài 1900 4512</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
    marginBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(47, 111, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  name: { fontSize: 18, fontFamily: FONTS.title, color: COLORS.ink },
  handle: { color: COLORS.muted, marginTop: 4, fontFamily: FONTS.body, fontSize: 16 },
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
    overflow: 'hidden',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: 'rgba(47, 111, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowText: { flex: 1, fontSize: 16, fontFamily: FONTS.bodyBold, color: COLORS.ink },
  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  footerText: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
});
