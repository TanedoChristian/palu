import type {
  AuthSuccess,
  LoginPayload,
  RegisterPayload,
  SendOtpPayload,
} from '../types/auth';

import { apiClient } from './client';

export async function sendOtp(body: SendOtpPayload): Promise<void> {
  await apiClient.post('/api/v1/auth/sms/send', body);
}

export async function registerAccount(body: RegisterPayload): Promise<AuthSuccess> {
  const { data } = await apiClient.post<AuthSuccess>('/api/v1/auth/register', body);
  return data;
}

export async function loginWithEmail(body: LoginPayload): Promise<AuthSuccess> {
  const { data } = await apiClient.post<AuthSuccess>('/api/v1/auth/login', body);
  return data;
}
