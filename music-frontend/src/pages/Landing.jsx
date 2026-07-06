import { useState } from "react";
import { apiError } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Landing() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(form.username, form.password);
      else await signup(form.username, form.email, form.password);
    } catch (err) {
      setError(apiError(err, mode === "login" ? "Couldn't sign you in." : "Couldn't create your account."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing">
      <div>
        <div className="wordmark" style={{ marginBottom: 28 }}>impresso</div>
        <h1>
          a quiet place to write about <em>the music you love</em>
        </h1>
        <p className="muted" style={{ marginTop: 22, maxWidth: "46ch", fontSize: "1.02rem" }}>
          not another feed. a journal — for the song on repeat, the album that got you
          through, the line you can't shake. private by default, always.
        </p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <button className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(""); }}>
            welcome back
          </button>
          <button className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setError(""); }}>
            begin
          </button>
        </div>
        <form onSubmit={submit}>
          <input
            type="text"
            placeholder="username"
            value={form.username}
            onChange={set("username")}
            autoComplete="username"
            required
          />
          {mode === "signup" && (
            <input
              type="email"
              placeholder="email"
              value={form.email}
              onChange={set("email")}
              autoComplete="email"
            />
          )}
          <input
            type="password"
            placeholder="password"
            value={form.password}
            onChange={set("password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />
          <p className="form-error" role="alert">{error}</p>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "one moment…" : mode === "login" ? "sign in" : "create your journal"}
          </button>
          {mode === "signup" && (
            <p className="faint" style={{ fontSize: "0.8rem", margin: "4px 0 0" }}>
              everything you write is yours alone until you decide otherwise.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
