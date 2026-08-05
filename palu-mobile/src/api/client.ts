import axios from 'axios';

const baseURL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export const apiClient = axios.create({
  baseURL,
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(baseURL.includes('ngrok') ? { 'ngrok-skip-browser-warning': 'true' } : {}),
  },
});

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});
