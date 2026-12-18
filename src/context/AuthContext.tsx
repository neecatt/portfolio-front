import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { passkeyService } from "../services/passkey.service";
import {
  TAdminSession,
  clearSession,
  onSessionChange,
  readSession,
  saveSession,
} from "../services/session";

interface AuthContextType {
  isAuthenticated: boolean;
  /** Signs in with a passkey the browser offers. */
  signInWithPasskey: () => Promise<void>;
  /** Registers a passkey on this device and signs in with it. */
  registerPasskey: (input: { name: string; setupToken?: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * The admin session comes from the backend's passkey sign-in (see
 * services/passkey.service). The backend checks the token on every write, so
 * this state only decides what the admin shows.
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // Read on the first render, so a reload of /admin doesn't bounce to login.
  const [session, setSession] = useState<TAdminSession | null>(readSession);

  // Follow sign-outs from anywhere: the API's 401 handler, or another tab.
  useEffect(() => {
    const unsubscribe = onSessionChange(setSession);
    const onStorage = () => setSession(readSession());
    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Sign out when the token expires while the page stays open.
  useEffect(() => {
    if (!session) return;
    const ms = Date.parse(session.expiresAt) - Date.now();
    const timer = window.setTimeout(clearSession, Math.max(0, Math.min(ms, 2 ** 31 - 1)));
    return () => window.clearTimeout(timer);
  }, [session]);

  // A stored token may have been revoked (its passkey removed): ask once.
  const token = session?.token;
  useEffect(() => {
    if (!token) return;
    passkeyService.checkSession().catch(() => {
      // A 401 already cleared the session in apiService; other errors
      // (API down) keep it, and the next write will tell.
    });
  }, [token]);

  const signInWithPasskey = useCallback(async () => {
    saveSession(await passkeyService.signIn());
  }, []);

  const registerPasskey = useCallback(
    async (input: { name: string; setupToken?: string }) => {
      saveSession(await passkeyService.register(input));
    },
    []
  );

  const value = useMemo(
    () => ({
      isAuthenticated: session !== null,
      signInWithPasskey,
      registerPasskey,
      logout: clearSession,
    }),
    [session, signInWithPasskey, registerPasskey]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
