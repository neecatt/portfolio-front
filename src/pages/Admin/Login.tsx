import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Field } from "../../components/Admin/ui";
import { useAuth } from "../../context/AuthContext";
import "./Admin.css";

const Login = () => {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) return <Navigate to="/admin" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (await login(username, password)) {
        navigate("/admin", { replace: true });
      } else {
        setError("That username and password don't match.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <div>
          <p className="eyebrow mono">Control room</p>
          <h1 className="admin-login-title">Sign in</h1>
        </div>
        <Field label="Username">
          {({ id }) => (
            <input
              id={id}
              className="admin-input"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
              autoFocus
            />
          )}
        </Field>
        <Field label="Password">
          {({ id }) => (
            <input
              id={id}
              type="password"
              className="admin-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        {error && (
          <p className="admin-login-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="admin-btn is-primary" disabled={busy}>
          {busy ? "Checking…" : "Enter"}
        </button>
      </form>
    </div>
  );
};

export default Login;
