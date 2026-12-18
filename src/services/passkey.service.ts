import {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  WebAuthnError,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import { ApiError, apiService } from "./api.service";
import { TAdminSession } from "./session";

/** Mirrors the backend's GET /auth/status. */
export type TAuthStatus = {
  configured: boolean;
  hasPasskey: boolean;
  setupOpen: boolean;
};

/** Mirrors the backend's passkey list items. */
export type TPasskey = {
  id: string;
  name: string;
  /** Synced through a password manager or cloud keychain. */
  synced: boolean;
  createdAt: string;
  lastUsedAt: string | null;
  current: boolean;
};

type TOptions<T> = { challengeId: string; options: T };

/** A readable sentence for whatever went wrong during a passkey ceremony. */
export const passkeyErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) return error.detail;
  if (error instanceof WebAuthnError) {
    if (error.code === "ERROR_CEREMONY_ABORTED") return "Cancelled.";
    if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED")
      return "This device already has a passkey for this site.";
  }
  if (error instanceof Error && error.name === "NotAllowedError") {
    return "Cancelled, or the passkey prompt timed out.";
  }
  return "Something went wrong with the passkey. Try again.";
};

export const passkeyService = {
  status: () => apiService.get<TAuthStatus>("/auth/status"),

  async signIn(): Promise<TAdminSession> {
    const { challengeId, options } = await apiService.post<
      TOptions<PublicKeyCredentialRequestOptionsJSON>,
      Record<string, never>
    >("/auth/login/options", {});
    const response = await startAuthentication({ optionsJSON: options });
    const { session } = await apiService.post<{ session: TAdminSession }, object>(
      "/auth/login/verify",
      { challengeId, response }
    );
    return session;
  },

  /** Adds a passkey on this device. Signed in, no token is needed. */
  async register(input: { name: string; setupToken?: string }): Promise<TAdminSession> {
    const setupToken = input.setupToken?.trim() || undefined;
    const { challengeId, options } = await apiService.post<
      TOptions<PublicKeyCredentialCreationOptionsJSON>,
      { setupToken?: string }
    >("/auth/register/options", { setupToken });
    const response = await startRegistration({ optionsJSON: options });
    const { session } = await apiService.post<{ session: TAdminSession }, object>(
      "/auth/register/verify",
      { challengeId, response, name: input.name.trim() || undefined, setupToken }
    );
    return session;
  },

  checkSession: () => apiService.get<{ expiresAt: string }>("/auth/session"),

  list: () => apiService.get<TPasskey[]>("/auth/passkeys"),

  remove: (id: string) => apiService.delete(`/auth/passkeys/${encodeURIComponent(id)}`),
};

/** A sensible default label for a new passkey on this device. */
export const deviceLabel = (): string => {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return "This device";
};
