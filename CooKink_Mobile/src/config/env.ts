import Constants from 'expo-constants';

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const DEFAULT_API_BASE_URL = 'http://localhost:5001/api';

const getExpoDevHost = () => {
  const hostUri = Constants.expoConfig?.hostUri || Constants.platform?.hostUri;
  if (!hostUri) return '';
  return hostUri.split(':')[0]?.trim() || '';
};

const resolveApiBaseUrl = (value: string) => {
  const normalized = trimTrailingSlash(value);

  try {
    const url = new URL(normalized);
    const isLocalhost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (!isLocalhost) return normalized;

    const expoDevHost = getExpoDevHost();
    if (!expoDevHost || expoDevHost === 'localhost' || expoDevHost === '127.0.0.1') {
      return normalized;
    }

    url.hostname = expoDevHost;
    return trimTrailingSlash(url.toString());
  } catch {
    return normalized;
  }
};

export const ENV = {
  apiBaseUrl: resolveApiBaseUrl(
    process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL,
  ),
} as const;

export const API_BASE_URL = ENV.apiBaseUrl;
