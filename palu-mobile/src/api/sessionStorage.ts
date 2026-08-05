import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { UserPublic } from '../types/auth';

const SESSION_KEY = 'palu_session_v1';

export type StoredSession = {
  token: string;
  user: UserPublic;
};

function getWebRaw(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(SESSION_KEY);
}

function setWebRaw(value: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(SESSION_KEY, value);
}

function removeWebRaw(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const raw =
      Platform.OS === 'web' ? getWebRaw() : await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (
      parsed &&
      typeof parsed.token === 'string' &&
      parsed.user &&
      typeof parsed.user.id === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveSession(session: StoredSession): Promise<void> {
  const encoded = JSON.stringify(session);
  if (Platform.OS === 'web') {
    setWebRaw(encoded);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, encoded);
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    removeWebRaw();
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
