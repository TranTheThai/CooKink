import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { apiRequest } from './api';

export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#8670ff',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.warn('Failed to get push token for push notification!');
      return null;
    }
    
    // Get project ID
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    
    if (!projectId) {
      console.warn('[Notifications] Missing EAS projectId, skip push token registration in Expo Go/dev.');
      return null;
    }
    
    try {
      const tokenResponse = await Notifications.getExpoPushTokenAsync({
        projectId,
      });
      token = tokenResponse.data;
    } catch (e) {
      console.warn('Error fetching Expo Push Token:', e);
      return null;
    }
  } else {
    console.warn('Must use physical device for Push Notifications');
  }

  return token;
}

export async function registerPushTokenOnBackend(token: string, authToken: string) {
  try {
    await apiRequest('/auth/push-token', {
      method: 'POST',
      body: { token },
      token: authToken,
    });
  } catch (err) {
    console.error('[Push] Failed to register token on backend:', err);
  }
}

export async function unregisterPushTokenOnBackend(token: string, authToken: string) {
  try {
    await apiRequest('/auth/push-token', {
      method: 'DELETE',
      body: { token },
      token: authToken,
    });
  } catch (err) {
    console.error('[Push] Failed to unregister token from backend:', err);
  }
}
