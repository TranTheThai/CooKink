import api from '../api/client';

export type AuthMessageResponse = {
  message: string;
};

export type VerifyEmailResponse = AuthMessageResponse & {
  user?: unknown;
};

const toAuthHeader = (token?: string | null) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export const forgotPassword = async (email: string) => {
  const response = await api.post<AuthMessageResponse>('/auth/forgot-password', { email });
  return response.data;
};

export const resetPassword = async (
  token: string,
  password: string,
  confirmPassword: string,
) => {
  const response = await api.post<AuthMessageResponse>('/auth/reset-password', {
    token,
    password,
    confirmPassword,
  });
  return response.data;
};

export const changePassword = async (
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
  token?: string | null,
) => {
  const response = await api.patch<AuthMessageResponse>(
    '/auth/change-password',
    {
      currentPassword,
      newPassword,
      confirmPassword,
    },
    {
      headers: toAuthHeader(token),
    },
  );
  return response.data;
};

export const sendEmailVerification = async (token?: string | null) => {
  const response = await api.post<AuthMessageResponse>(
    '/auth/send-email-verification',
    {},
    { headers: toAuthHeader(token) },
  );
  return response.data;
};

export const verifyEmail = async (otp: string, token?: string | null) => {
  const response = await api.post<VerifyEmailResponse>(
    '/auth/verify-email',
    { otp },
    { headers: toAuthHeader(token) },
  );
  return response.data;
};
