/**
 * The admin's sign-in session: a token from the backend's passkey sign-in,
 * kept in localStorage until it expires. apiService sends it with every
 * request; a 401 from the API clears it, and AuthContext follows.
 */

export type TAdminSession = {
  token: string;
  /** ISO time the backend stops accepting the token. */
  expiresAt: string;
};

const STORAGE_KEY = "admin_session";

type TListener = (session: TAdminSession | null) => void;
const listeners = new Set<TListener>();

const isSession = (value: unknown): value is TAdminSession =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as TAdminSession).token === "string" &&
  typeof (value as TAdminSession).expiresAt === "string";

const isLive = (session: TAdminSession) => Date.parse(session.expiresAt) > Date.now();

export const readSession = (): TAdminSession | null => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return isSession(parsed) && isLive(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const write = (session: TAdminSession | null) => {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the session lasts until the page closes.
  }
  listeners.forEach((listener) => listener(session));
};

export const saveSession = (session: TAdminSession) => write(session);

export const clearSession = () => write(null);

export const onSessionChange = (listener: TListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
