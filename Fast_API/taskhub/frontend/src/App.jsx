import { useEffect, useState, useCallback } from "react";
import { api, setToken, hasToken, WS_URL, FILE_URL } from "./api.js";

const NEXT = { todo: "doing", doing: "done", done: "todo" };
const BADGE = {
  todo: "bg-slate-200 text-slate-700",
  doing: "bg-amber-200 text-amber-900",
  done: "bg-teal-200 text-teal-900",
};
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600";
const btn = "rounded-lg bg-[#14213d] px-4 py-2 font-bold text-white hover:bg-[#1f3160] disabled:opacity-40";

function AuthForm({ onDone }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "register") await api.register(email, password);
      const { access_token } = await api.login(email, password);
      setToken(access_token);
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto mt-24 max-w-sm rounded-2xl bg-white p-8 shadow-lg">
      <h1 className="text-3xl font-extrabold">TaskHub</h1>
      <p className="mb-6 text-slate-500">{mode === "login" ? "Sign in to your tasks" : "Create your account"}</p>
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={input} type="password" placeholder="Password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className={`${btn} w-full`}>{mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      <button className="mt-4 text-sm text-teal-700 underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "New here? Create an account" : "Have an account? Sign in"}
      </button>
    </div>
  );
}

function TaskRow({ task, reload }) {
  const [busy, setBusy] = useState(false);
  const run = async (fn) => { setBusy(true); try { await fn(); await reload(); } finally { setBusy(false); } };

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
      <button
        title="Move to next status"
        disabled={busy}
        onClick={() => run(() => api.update(task.id, { status: NEXT[task.status] }))}
        className={`rounded-full px-3 py-1 text-sm font-bold ${BADGE[task.status]}`}
      >
        {task.status}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`font-bold ${task.status === "done" ? "line-through opacity-50" : ""}`}>{task.title}</p>
        {task.description && <p className="truncate text-sm text-slate-500">{task.description}</p>}
        {task.attachment && (
          <a className="text-sm text-teal-700 underline" href={FILE_URL(task.attachment)} target="_blank" rel="noreferrer">
            View attachment
          </a>
        )}
      </div>
      <label className="cursor-pointer text-sm text-slate-500 hover:text-slate-900">
        Attach
        <input type="file" hidden onChange={(e) => e.target.files[0] && run(() => api.upload(task.id, e.target.files[0]).catch((x) => alert(x.message)))} />
      </label>
      <button disabled={busy} className="text-sm text-red-600 hover:underline" onClick={() => run(() => api.remove(task.id))}>
        Delete
      </button>
    </li>
  );
}

function Dashboard({ onLogout }) {
  const [user, setUser] = useState(null);
  const [data, setData] = useState({ items: [], total: 0, page: 1, size: 8 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    try {
      const params = { page, size: 8 };
      if (status) params.status = status;
      if (search) params.search = search;
      setData(await api.tasks(params));
    } catch (e) {
      if (e.message.includes("token")) onLogout();
    }
  }, [page, status, search, onLogout]);

  useEffect(() => { api.me().then(setUser).catch(onLogout); }, [onLogout]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (user?.role === "admin") api.stats().then(setStats); }, [user, data.total]);

  // live notifications via WebSocket
  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    ws.onmessage = (m) => { setToast(m.data); load(); setTimeout(() => setToast(""), 4000); };
    return () => ws.close();
  }, [load]);

  const add = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.create({ title, description: description || null });
      setTitle(""); setDescription(""); setPage(1);
      load();
    } catch (err) { setError(err.message); }
  };

  const pages = Math.max(1, Math.ceil(data.total / data.size));

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold">TaskHub</h1>
          <p className="text-sm text-slate-500">{user?.email} ({user?.role})</p>
        </div>
        <div className="flex gap-3">
          <button className="text-sm underline" onClick={api.exportCsv}>Export CSV</button>
          <button className="text-sm underline" onClick={() => { setToken(null); onLogout(); }}>Sign out</button>
        </div>
      </header>

      {stats && (
        <p className="mb-4 rounded-lg bg-white p-3 text-sm shadow-sm">
          Admin view: {stats.users} users. Todo {stats.by_status.todo || 0}, doing {stats.by_status.doing || 0}, done {stats.by_status.done || 0}.
        </p>
      )}

      <form onSubmit={add} className="mb-6 grid gap-2 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_auto]">
        <input className={input} placeholder="Task title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input className={input} placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button className={btn}>Add task</button>
        {error && <p className="text-sm text-red-600 md:col-span-3">{error}</p>}
      </form>

      <div className="mb-4 flex gap-2">
        <input className={input} placeholder="Search tasks" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className={`${input} w-40`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="todo">Todo</option>
          <option value="doing">Doing</option>
          <option value="done">Done</option>
        </select>
      </div>

      <ul className="space-y-2">
        {data.items.map((t) => <TaskRow key={t.id} task={t} reload={load} />)}
        {data.items.length === 0 && <li className="rounded-xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">No tasks yet. Add your first task above.</li>}
      </ul>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span>{data.total} tasks</span>
        <div className="flex items-center gap-2">
          <button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className={btn} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>

      {toast && <div className="fixed bottom-4 right-4 rounded-lg bg-[#14213d] px-4 py-3 text-white shadow-lg">{toast}</div>}
    </div>
  );
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(hasToken());
  const logout = useCallback(() => setLoggedIn(false), []);
  return loggedIn ? <Dashboard onLogout={logout} /> : <AuthForm onDone={() => setLoggedIn(true)} />;
}
