import { useState } from "react";
import { api } from "../api";
import { useStore } from "../store";

export default function Login() {
  const setAuth = useStore((s) => s.setAuth);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await (mode === "login" ? api.login : api.register)(email, password);
      setAuth(res.access_token, res.user);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="panel login-card">
        <h1>TicketFlow</h1>
        <p className="muted">{mode === "login" ? "Log in to see your tickets." : "Create an account to raise tickets."}</p>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} onKeyDown={(e) => e.key === "Enter" && submit()} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy || !email || !password} onClick={submit}>{mode === "login" ? "Log in" : "Create account"}</button>
        <button className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
        </button>
        <p className="muted small">Demo agent: agent@example.com / agent123</p>
      </div>
    </div>
  );
}
