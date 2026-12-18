import { FormEvent, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Field } from "../../components/Admin/ui";
import { useAuth } from "../../context/AuthContext";
import {
  TAuthStatus,
  deviceLabel,
  passkeyErrorMessage,
  passkeyService,
} from "../../services/passkey.service";
import "./Admin.css";

type TStatusLoad =
  | { state: "loading" }
  | { state: "error" }
  | { state: "ready"; status: TAuthStatus };

const KeyGlyph = () => (
  <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
    <circle cx="17" cy="24" r="9" />
    <circle cx="17" cy="24" r="3" />
    <path d="M26 24h17M37 24v6M42 24v4" strokeLinecap="round" />
  </svg>
);

const Login = () => {
  const { isAuthenticated, signInWithPasskey, registerPasskey } = useAuth();
  const navigate = useNavigate();
  const [load, setLoad] = useState<TStatusLoad>({ state: "loading" });
  const [setupMode, setSetupMode] = useState(false);
  const [setupToken, setSetupToken] = useState("");
  const [name, setName] = useState(deviceLabel);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const supported = browserSupportsWebAuthn();

  useEffect(() => {
    let cancelled = false;
    passkeyService
      .status()
      .then((status) => {
        if (!cancelled) setLoad({ state: "ready", status });
      })
      .catch(() => {
        if (!cancelled) setLoad({ state: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isAuthenticated) return <Navigate to="/admin" replace />;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      navigate("/admin", { replace: true });
    } catch (caught) {
      setError(passkeyErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const submitSetup = (event: FormEvent) => {
    event.preventDefault();
    void run(() => registerPasskey({ name, setupToken }));
  };

  const status = load.state === "ready" ? load.status : null;
  const firstTime = status !== null && status.configured && !status.hasPasskey;
  const showSetup = status !== null && status.configured && status.setupOpen && (firstTime || setupMode);

  return (
    <div className="admin-login">
      <div className="admin-login-card">
        <div className="admin-login-glyph">
          <KeyGlyph />
        </div>
        <div>
          <p className="eyebrow mono">Control room</p>
          <h1 className="admin-login-title">{showSetup ? "Set up a passkey" : "Sign in"}</h1>
        </div>

        {!supported ? (
          <p className="admin-login-note">
            This browser can't use passkeys. Open the admin in a current Safari, Chrome, Edge or
            Firefox.
          </p>
        ) : load.state === "loading" ? (
          <div className="admin-skeletons" aria-label="Loading">
            <span className="admin-skeleton" />
          </div>
        ) : load.state === "error" ? (
          <p className="admin-login-error" role="alert">
            The API isn't answering, so sign-in can't start. Check that it's running.
          </p>
        ) : status && !status.configured ? (
          <p className="admin-login-note">
            Passkey sign-in isn't configured on the server yet. Set ADMIN_SESSION_SECRET,
            WEBAUTHN_RP_ID and WEBAUTHN_ORIGINS in the backend's environment.
          </p>
        ) : firstTime && !status?.setupOpen ? (
          <p className="admin-login-note">
            No passkey is registered yet. Set ADMIN_SETUP_TOKEN in the backend's environment to
            enrol the first one.
          </p>
        ) : showSetup ? (
          <form className="admin-login-form" onSubmit={submitSetup}>
            <p className="admin-login-note">
              {firstTime
                ? "Create the first passkey on this device. Your fingerprint, face or device PIN becomes the key."
                : "Add a passkey on this device. Use this when you've lost access to your others."}
            </p>
            <Field label="Setup token" hint="ADMIN_SETUP_TOKEN from the backend's environment.">
              {({ id, hintId }) => (
                <input
                  id={id}
                  type="password"
                  className="admin-input"
                  value={setupToken}
                  onChange={(event) => setSetupToken(event.target.value)}
                  aria-describedby={hintId}
                  autoComplete="off"
                  required
                  autoFocus
                />
              )}
            </Field>
            <Field label="Name this passkey">
              {({ id }) => (
                <input
                  id={id}
                  className="admin-input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                />
              )}
            </Field>
            {error && (
              <p className="admin-login-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="admin-btn is-primary" disabled={busy}>
              {busy ? "Waiting for your device…" : "Create passkey"}
            </button>
            {!firstTime && (
              <button
                type="button"
                className="admin-btn is-ghost"
                onClick={() => {
                  setSetupMode(false);
                  setError(null);
                }}
              >
                Back to sign in
              </button>
            )}
          </form>
        ) : (
          <div className="admin-login-form">
            <p className="admin-login-note">Use the passkey saved on this device or your phone.</p>
            {error && (
              <p className="admin-login-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="admin-btn is-primary"
              onClick={() => void run(signInWithPasskey)}
              disabled={busy}
              autoFocus
            >
              {busy ? "Waiting for your device…" : "Sign in with passkey"}
            </button>
            {status?.setupOpen && (
              <button
                type="button"
                className="admin-btn is-ghost"
                onClick={() => {
                  setSetupMode(true);
                  setError(null);
                }}
              >
                Use a setup token instead
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
