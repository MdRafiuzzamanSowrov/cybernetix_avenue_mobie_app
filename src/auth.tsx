import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, getDb, loginUser, registerUser, restoreSession, setSession } from './db';

type Ctx = {
  user: User | null; ready: boolean; error: string | null;
  login: (email: string, pw: string) => Promise<void>;
  register: (name: string, email: string, pw: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await getDb();
        setUser(await restoreSession());
        setReady(true);
      } catch (e) {
        console.error('DB init failed', e);
        setError(String((e as Error)?.message ?? e));
      }
    })();
  }, []);

  const value: Ctx = {
    user, ready, error,
    login: async (e, p) => { const u = await loginUser(e, p); await setSession(u.id); setUser(u); },
    register: async (n, e, p) => { const u = await registerUser(n, e, p); await setSession(u.id); setUser(u); },
    signOut: async () => { await setSession(null); setUser(null); },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
};
