import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { ErrorNote, Field } from "../ui.jsx";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  }

  function fillDemo() {
    setEmail("admin@communitybuy.in");
    setPassword("Admin@12345");
  }

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            SB
          </span>
          <div>
            <p className="brand-name">Smart Bulk</p>
            <p className="brand-sub">Admin console</p>
          </div>
        </div>

        <div className="login-brand-body">
          <p className="eyebrow">Community purchasing</p>
          <h1>Wholesale prices, decided together.</h1>
          <p>
            One console for residents, PIN-code communities, demand aggregation, supplier
            quotations and delivery. Built for the neighbourhood, not the warehouse.
          </p>
          <ul className="login-points">
            <li>
              <strong>Aggregate demand</strong> across a community PIN code.
            </li>
            <li>
              <strong>Compare quotations</strong> by price, lead time and validity.
            </li>
            <li>
              <strong>Track every order</strong> from checkout to doorstep.
            </li>
          </ul>
        </div>

        <p className="login-foot">Academic prototype · simulated payments only</p>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <p className="eyebrow">Admin access</p>
          <h2>Sign in</h2>
          <p className="login-lede">
            Use an administrator account. Resident accounts belong in the mobile app.
          </p>

          <ErrorNote error={error} />

          <form onSubmit={onSubmit} className="form">
            <Field label="Email address">
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@communitybuy.in"
                required
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="demo-note">
            <p>
              <strong>Demo administrator</strong>
              <br />
              admin@communitybuy.in · Admin@12345
            </p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={fillDemo}>
              Fill credentials
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
