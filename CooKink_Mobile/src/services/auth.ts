import { apiRequest } from './api';
import {
  normalizeAuthResponse,
  normalizeAuthUser,
  type AuthResponse,
  type AuthUser,
} from '../types/auth';

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
};

export type UpdateProfilePayload = {
  displayName?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
};

export type ChangePasswordPayload = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

export type ResetPasswordOtpPayload = {
  email: string;
  otp: string;
  password?: string;
  confirmPassword?: string;
};

export const loginWithEmail = async (payload: LoginPayload): Promise<AuthResponse> => {
  const response = await apiRequest<unknown>('/auth/login', {
    method: 'POST',
    body: {
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    },
    skipAuth: true,
  });

  return normalizeAuthResponse(response);
};

export const registerWithEmail = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const response = await apiRequest<unknown>('/auth/register', {
    method: 'POST',
    body: {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    },
    skipAuth: true,
  });

  return normalizeAuthResponse(response);
};

export const fetchCurrentUser = async (token: string): Promise<AuthUser | null> => {
  const response = await apiRequest<unknown>('/auth/me', {
    method: 'GET',
    token,
  });

  return normalizeAuthUser(response);
};

export const updateProfile = async (
  payload: UpdateProfilePayload,
  token: string,
): Promise<AuthUser | null> => {
  const response = await apiRequest<unknown>('/auth/me', {
    method: 'PATCH',
    body: payload,
    token,
  });

  return normalizeAuthUser(response);
};

export const changePassword = async (
  payload: ChangePasswordPayload,
  token: string,
): Promise<{ message: string }> => {
  return await apiRequest<{ message: string }>('/auth/change-password', {
    method: 'PATCH',
    body: payload,
    token,
  });
};

export const requestPasswordResetOtp = async (email: string): Promise<{ success: boolean; message: string }> => {
  return await apiRequest<{ success: boolean; message: string }>('/auth/forgot-password-otp', {
    method: 'POST',
    body: { email: email.trim().toLowerCase() },
    skipAuth: true,
  });
};

export const verifyResetOtp = async (email: string, otp: string): Promise<{ success: boolean; message: string }> => {
  return await apiRequest<{ success: boolean; message: string }>('/auth/verify-reset-otp', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), otp: otp.trim() },
    skipAuth: true,
  });
};

export const resetPasswordWithOtp = async (
  payload: ResetPasswordOtpPayload,
): Promise<{ success: boolean; message: string }> => {
  return await apiRequest<{ success: boolean; message: string }>('/auth/reset-password-otp', {
    method: 'POST',
    body: {
      email: payload.email.trim().toLowerCase(),
      otp: payload.otp.trim(),
      password: payload.password,
      confirmPassword: payload.confirmPassword,
    },
    skipAuth: true,
  });
};
