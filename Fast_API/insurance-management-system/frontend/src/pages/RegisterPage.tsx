import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { authApi, getErrorMessage } from "../services/api";
import { AuthShell } from "./LoginPage";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: () => navigate("/login"),
    onError: (err) => setError(getErrorMessage(err)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    mutation.mutate({ full_name: fullName, email, password });
  }

  return (
    <AuthShell title="Create your account" subtitle="Register to start managing policies and claims">
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <label className="field-label">Full name<input className="field" required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" /></label>
        <label className="field-label">Email address<input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label className="field-label">Password<input className="field" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
        <button className="btn-primary w-full" disabled={mutation.isPending}>{mutation.isPending ? "Creating account..." : "Create account"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-brand-700 hover:underline" to="/login">Sign in</Link></p>
    </AuthShell>
  );
}
