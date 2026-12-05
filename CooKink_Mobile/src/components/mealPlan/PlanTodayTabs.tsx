import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';

export type PlanTabMode = 'today' | 'week' | 'month';

interface PlanTodayTabsProps {
  activeMode: PlanTabMode;
  onChangeMode: (mode: PlanTabMode) => void;
}

export default function PlanTodayTabs({ activeMode, onChangeMode }: PlanTodayTabsProps) {
  const tabs: { key: PlanTabMode; label: string }[] = [
    { key: 'today', label: 'Hôm nay' },
    { key: 'week', label: 'Theo tuần' },
    { key: 'month', label: 'Theo tháng' },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = activeMode === tab.key;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChangeMode(tab.key)}
            style={[styles.tab, isActive ? styles.activeTab : styles.inactiveTab]}
          >
            <Text style={[styles.text, isActive ? styles.activeText : styles.inactiveText]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 12,
    backgroundColor: '#f3f4f6', // gray-100
    borderRadius: 9999,
    padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9999,
  },
  activeTab: {
    backgroundColor: '#6366f1', // indigo-500
  },
  inactiveTab: {
    backgroundColor: 'transparent',
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
  },
  activeText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  inactiveText: {
    color: '#6b7280', // gray-500
  },
});
