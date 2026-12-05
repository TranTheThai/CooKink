import { API_BASE_URL } from '../config/env';
import { getAuthToken } from '../storage/authToken';

type QueryValue = string | number | boolean | null | undefined;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string | null;
  body?: unknown;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  skipAuth?: boolean;
};

const buildHeaders = (
  token?: string | null,
  hasJsonBody?: boolean,
  customHeaders?: Record<string, string>,
) => {
  const headers: Record<string, string> = { ...customHeaders };

  if (hasJsonBody) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  headers['Pragma'] = 'no-cache';
  headers['Expires'] = '0';

  return headers;
};

const buildUrl = (path: string, query?: Record<string, QueryValue>) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const params = new URLSearchParams();

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === null || typeof value === 'undefined') return;
    params.append(key, String(value));
  });

  const queryString = params.toString();
  if (!queryString) return `${API_BASE_URL}${normalizedPath}`;

  const separator = normalizedPath.includes('?') ? '&' : '?';
  return `${API_BASE_URL}${normalizedPath}${separator}${queryString}`;
};

const parseResponse = async (response: Response) => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const getErrorMessage = (data: unknown) => {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }

  if (typeof data === 'string' && data.trim()) return data;

  return 'Không thể xử lý yêu cầu. Vui lòng thử lại.';
};

export class ApiError extends Error {
  data: any;
  status: number;
  constructor(message: string, data: any, status: number) {
    super(message);
    this.name = 'ApiError';
    this.data = data;
    this.status = status;
  }
}

export const apiRequest = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const method = options.method || 'GET';
  const hasBody = typeof options.body !== 'undefined';
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const token =
    options.skipAuth || typeof options.token !== 'undefined' ? options.token : await getAuthToken();

  let finalPath = path;
  if (method === 'GET') {
    const separator = finalPath.includes('?') ? '&' : '?';
    finalPath = `${finalPath}${separator}_t=${Date.now()}`;
  }

  const url = buildUrl(finalPath, options.query);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: buildHeaders(token, hasBody && !isFormData, options.headers),
      body: hasBody ? (isFormData ? (options.body as any) : JSON.stringify(options.body)) : undefined,
    });
  } catch (error: any) {
    if (__DEV__) {
      console.error(`[API] Network Error for ${url}:`, error.message);
    }
    // Handle Network request failed specifically
    throw new ApiError('Không thể kết nối máy chủ. Kiểm tra mạng hoặc địa chỉ máy chủ.', { error: error.message }, 0);
  }

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new ApiError(getErrorMessage(data), data, response.status);
  }

  return data as T;
};

export default {
  get: <T>(path: string, token?: string, query?: Record<string, QueryValue>) =>
    apiRequest<T>(path, { method: 'GET', token, query }),
  post: <T>(path: string, body?: unknown, token?: string) =>
    apiRequest<T>(path, { method: 'POST', body, token }),
  put: <T>(path: string, body?: unknown, token?: string) =>
    apiRequest<T>(path, { method: 'PUT', body, token }),
  patch: <T>(path: string, body?: unknown, token?: string) =>
    apiRequest<T>(path, { method: 'PATCH', body, token }),
  delete: <T>(path: string, token?: string) => apiRequest<T>(path, { method: 'DELETE', token }),
};
