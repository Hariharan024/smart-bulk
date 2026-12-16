/**
 * Resident authentication backed by the Smart Bulk API.
 *
 * login  -> POST /api/auth/login
 * signup -> POST /api/auth/register
 * restore-> GET  /api/auth/me
 *
 * The signed-in session (JWT + user) is kept in localStorage on web so a
 * reload keeps the resident signed in. Native builds keep it in memory.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { ApiError, apiRequest } from '@/lib/api';
import type { Community } from '@/lib/communities';

export type SessionUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  address: string | null;
  pinCode: string | null;
  role: 'RESIDENT' | 'ADMIN';
  community: Community | null;
};

export type SignUpInput = {
  name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  pinCode: string;
  address: string;
};

export type AdminSession = {
  token: string;
  user: SessionUser;
};

export const DEMO_ACCOUNTS = [
  { email: 'priya@example.com', password: 'Resident@123', label: 'Priya · Green Meadows' },
  { email: 'rahul@example.com', password: 'Resident@123', label: 'Rahul · Green Meadows' },
] as const;

export const DEMO_ADMIN = {
  email: 'admin@communitybuy.in',
  password: 'Admin@12345',
  label: 'Administrator console',
} as const;

type ApiCommunity = {
  pinCode?: string;
  name?: string;
  area?: string | null;
  city?: string | null;
  state?: string | null;
};

export type ApiUser = {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  pinCode?: string | null;
  role?: string;
  community?: ApiCommunity | null;
};

type AuthResponse = { token: string; user: ApiUser };
type MeResponse = { user: ApiUser };

type StoredSession = { token: string; user: SessionUser };

type AuthContextValue = {
  user: SessionUser | null;
  token: string | null;
  signIn: (identifier: string, password: string) => Promise<SessionUser>;
  signUp: (input: SignUpInput) => Promise<SessionUser>;
  signInAdmin: (email: string, password: string) => Promise<AdminSession>;
  signOut: () => void;
  /** Persist a user returned by a profile/community update without changing the token. */
  applyUser: (user: ApiUser) => void;
};

const SESSION_KEY = 'smartbulk.resident.session';

function getStorage(): Storage | null {
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeCommunity(community: ApiCommunity | null | undefined): Community | null {
  if (!community?.pinCode || !community.name) return null;
  return {
    pinCode: community.pinCode,
    name: community.name,
    area: community.area ?? '',
    city: community.city ?? 'Chennai',
    state: community.state ?? 'Tamil Nadu',
  };
}

function normalizeUser(user: ApiUser): SessionUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username ?? '',
    email: user.email,
    phone: user.phone ?? null,
    address: user.address ?? null,
    pinCode: user.pinCode ?? user.community?.pinCode ?? null,
    role: user.role === 'ADMIN' ? 'ADMIN' : 'RESIDENT',
    community: normalizeCommunity(user.community),
  };
}

function readStoredSession(): StoredSession | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed?.token || !parsed.user?.id || !parsed.user.email) return null;
    return { token: parsed.token, user: normalizeUser(parsed.user as ApiUser) };
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredSession | null) {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (session) storage.setItem(SESSION_KEY, JSON.stringify(session));
    else storage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be unavailable (private mode); in-memory auth still works.
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => readStoredSession());

  // Refresh the signed-in user from the API so profile/community changes show up.
  useEffect(() => {
    const stored = readStoredSession();
    if (!stored) return;

    let active = true;
    apiRequest<MeResponse>('/auth/me', { token: stored.token })
      .then((data) => {
        if (!active) return;
        const next = { token: stored.token, user: normalizeUser(data.user) };
        writeStoredSession(next);
        setSession(next);
      })
      .catch((problem) => {
        if (!active) return;
        if (problem instanceof ApiError && problem.status === 401) {
          writeStoredSession(null);
          setSession(null);
        }
        // Network errors keep the stored session so the app still opens offline.
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => {
    const data = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { identifier: identifier.trim().toLowerCase(), password },
    });

    if (data.user.role !== 'RESIDENT') {
      throw new Error('This is an administrator account. Switch to the Admin tab to open the console.');
    }

    const next = { token: data.token, user: normalizeUser(data.user) };
    writeStoredSession(next);
    setSession(next);
    return next.user;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const data = await apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: {
        name: input.name.trim(),
        username: input.username.trim().toLowerCase(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        password: input.password,
        confirmPassword: input.confirmPassword,
        pinCode: input.pinCode,
        address: input.address.trim(),
      },
    });

    const next = { token: data.token, user: normalizeUser(data.user) };
    writeStoredSession(next);
    setSession(next);
    return next.user;
  }, []);

  const signInAdmin = useCallback(async (email: string, password: string): Promise<AdminSession> => {
    const data = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), password },
    });

    if (data.user.role !== 'ADMIN') {
      throw new Error('This is a resident account. Use the Resident tab to shop with your community.');
    }

    return { token: data.token, user: normalizeUser(data.user) };
  }, []);

  const signOut = useCallback(() => {
    writeStoredSession(null);
    setSession(null);
  }, []);

  const applyUser = useCallback((nextUser: ApiUser) => {
    setSession((current) => {
      if (!current) return current;
      const next = { token: current.token, user: normalizeUser(nextUser) };
      writeStoredSession(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      signIn,
      signUp,
      signInAdmin,
      signOut,
      applyUser,
    }),
    [session, signIn, signUp, signInAdmin, signOut, applyUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
