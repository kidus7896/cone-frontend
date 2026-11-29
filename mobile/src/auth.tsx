import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, loadToken, saveToken, setUnauthorizedHandler } from './api';
import type { User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean;
  requestCode: (phone: string) => Promise<void>;
  verifyCode: (phone: string, code: string, consent: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(async () => {
    await saveToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clear();
    });
    (async () => {
      const t = await loadToken();
      if (t) {
        try {
          setUser(await api.me());
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) await clear();
        }
      }
      setLoading(false);
    })();
  }, [clear]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      requestCode: (phone) => api.requestOtp(phone),
      verifyCode: async (phone, code, consent) => {
        const r = await api.verifyOtp(phone, code, consent);
        if (r.mfaRequired || !r.token || !r.user) {
          throw new ApiError(
            'staff_number',
            'This number belongs to the Cone team. Team members sign in on the website.'
          );
        }
        await saveToken(r.token);
        setUser(r.user);
      },
      logout: async () => {
        try {
          await api.logout();
        } catch {
          // sign out locally even if the server cannot be reached
        }
        await clear();
      },
      refresh: async () => {
        try {
          setUser(await api.me());
        } catch {
          // ignore
        }
      },
    }),
    [user, loading, clear]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
