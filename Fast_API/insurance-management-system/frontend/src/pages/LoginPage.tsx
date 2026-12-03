import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useAppDispatch } from "../app/hooks";
import { setCredentials } from "../features/auth/authSlice";
import { authApi, getErrorMessage } from "../services/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      dispatch(setCredentials({ token: data.access_token, user: data.user }));
      navigate("/");
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    mutation.mutate({ email, password });
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your insurance workspace">
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <label className="field-label">Email address<input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label className="field-label">Password<input className="field" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" /></label>
        <button className="btn-primary w-full" disabled={mutation.isPending}>{mutation.isPending ? "Signing in..." : "Sign in"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Don't have an account? <Link className="font-semibold text-brand-700 hover:underline" to="/register">Create account</Link></p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 flex items-center justify-center gap-3">
          <div className="rounded-xl bg-brand-600 p-3 text-white"><ShieldCheck size={25} /></div>
          <span className="text-2xl font-bold text-slate-900">InsureFlow</span>
        </div>
        <div className="panel p-7 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 mb-7 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
