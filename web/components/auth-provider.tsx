"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { getSession, logout as logoutRequest, type AuthUser } from "@/lib/auth-api";

/** loading = session check in progress, guest = not authenticated. */
type AuthStatus = "loading" | "authenticated" | "guest";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  logout: () => Promise<void>;
  /** Re-reads the session — called right after sign-in so the Navbar updates. */
  refresh: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Holds the auth state for the whole app (docs/08 §2 — JWT stays in memory).
 * The Navbar reads it to switch between logged-out and logged-in UI.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let cancelled = false;

    getSession().then((session) => {
      if (cancelled) return;
      setUser(session);
      setStatus(session ? "authenticated" : "guest");
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function logout() {
    await logoutRequest();
    setUser(null);
    setStatus("guest");
  }

  async function refresh() {
    const session = await getSession();
    setUser(session);
    setStatus(session ? "authenticated" : "guest");
    return session;
  }

  return (
    <AuthContext.Provider value={{ status, user, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an <AuthProvider>");
  }

  return context;
}
