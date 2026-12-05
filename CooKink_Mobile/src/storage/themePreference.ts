import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { ThemeMode } from '../theme';

const THEME_MODE_KEY = 'cookink.themeMode';
let memoryThemeMode: ThemeMode | null = null;

const isThemeMode = (value: unknown): value is ThemeMode =>
  value === 'light' || value === 'dark' || value === 'system';

const canUseSecureStore = async () => {
  if (Platform.OS === 'web') return false;

  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
};

export const getThemeMode = async (): Promise<ThemeMode | null> => {
  const value = (await canUseSecureStore())
    ? await SecureStore.getItemAsync(THEME_MODE_KEY)
    : memoryThemeMode;

  return isThemeMode(value) ? value : null;
};

export const setThemeMode = async (mode: ThemeMode) => {
  memoryThemeMode = mode;

  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(THEME_MODE_KEY, mode);
  }
};

export const clearThemeMode = async () => {
  memoryThemeMode = null;

  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(THEME_MODE_KEY);
  }
};

export const themePreferenceStorage = {
  get: getThemeMode,
  set: setThemeMode,
  clear: clearThemeMode,
};
