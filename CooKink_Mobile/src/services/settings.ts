import { apiRequest } from './api';

export interface NotificationSettings {
  pushEnabled: boolean;
  inAppEnabled: boolean;
  messageEnabled: boolean;
  socialEnabled: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private';
  allowMessagesFrom: 'everyone' | 'following' | 'none';
  showActivityStatus: boolean;
}

export interface UserSettings {
  notificationSettings: NotificationSettings;
  privacySettings: PrivacySettings;
}

export async function getMySettings(token: string): Promise<UserSettings | null> {
  try {
    const res = await apiRequest('/auth/settings', { token });
    return res as UserSettings;
  } catch (error) {
    console.error('Failed to get settings', error);
    return null;
  }
}

export async function updateMySettings(
  payload: { notificationSettings?: Partial<NotificationSettings>; privacySettings?: Partial<PrivacySettings> },
  token: string
): Promise<UserSettings | null> {
  try {
    const res = await apiRequest('/auth/settings', {
      method: 'PATCH',
      body: payload,
      token,
    });
    return res as UserSettings;
  } catch (error) {
    console.error('Failed to update settings', error);
    return null;
  }
}
