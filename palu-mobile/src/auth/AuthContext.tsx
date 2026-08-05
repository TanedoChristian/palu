import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import * as authApi from '../api/auth.api';
import { setAuthToken } from '../api/client';
import { clearSession, loadSession, saveSession, type StoredSession } from '../api/sessionStorage';
import type { AuthSuccess, LoginPayload, RegisterPayload } from '../types/auth';
import { getApiErrorMessage } from '../utils/apiError';

type AuthState = {
  user: StoredSession['user'] | null;
  isReady: boolean;
  isBusy: boolean;
  lastError: string | null;
};

type AuthContextValue = AuthState & {
  clearError: () => void;
  signIn: (payload: LoginPayload) => Promise<void>;
  signUp: (payload: RegisterPayload) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function applySession(session: StoredSession | null): void {
  setAuthToken(session?.token ?? null);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StoredSession['user'] | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await loadSession();
      if (cancelled) return;
      applySession(session);
      setUser(session?.user ?? null);
      setIsReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const persistSuccess = useCallback(async (result: AuthSuccess) => {
    const session: StoredSession = { token: result.auth.token, user: result.user };
    await saveSession(session);
    applySession(session);
    setUser(result.user);
  }, []);

  const signIn = useCallback(
    async (payload: LoginPayload) => {
      setLastError(null);
      setIsBusy(true);
      try {
        const result = await authApi.loginWithEmail(payload);
        await persistSuccess(result);
      } catch (e) {
        setLastError(getApiErrorMessage(e));
        throw e;
      } finally {
        setIsBusy(false);
      }
    },
    [persistSuccess],
  );

  const signUp = useCallback(
    async (payload: RegisterPayload) => {
      setLastError(null);
      setIsBusy(true);
      try {
        const result = await authApi.registerAccount(payload);
        await persistSuccess(result);
      } catch (e) {
        setLastError(getApiErrorMessage(e));
        throw e;
      } finally {
        setIsBusy(false);
      }
    },
    [persistSuccess],
  );

  const signOut = useCallback(async () => {
    setLastError(null);
    setIsBusy(true);
    try {
      await clearSession();
      applySession(null);
      setUser(null);
    } finally {
      setIsBusy(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isReady,
      isBusy,
      lastError,
      clearError,
      signIn,
      signUp,
      signOut,
    }),
    [user, isReady, isBusy, lastError, clearError, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
