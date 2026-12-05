import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'cookink.authToken';
let memoryAuthToken: string | null = null;

const canUseSecureStore = async () => {
  if (Platform.OS === 'web') return false;

  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
};

export const getAuthToken = async () => {
  if (await canUseSecureStore()) {
    return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  }

  return memoryAuthToken;
};

export const setAuthToken = async (token: string) => {
  memoryAuthToken = token;

  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  }
};

export const clearAuthToken = async () => {
  memoryAuthToken = null;

  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  }
};

export const authTokenStorage = {
  get: getAuthToken,
  set: setAuthToken,
  clear: clearAuthToken,
};
