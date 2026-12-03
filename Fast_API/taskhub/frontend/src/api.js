const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const WS_URL = BASE.replace("http", "ws") + "/ws/notifications";
export const FILE_URL = (name) => `${BASE}/uploads/${name}`;

let token = localStorage.getItem("token");
export const setToken = (t) => {
  token = t;
  t ? localStorage.setItem("token", t) : localStorage.removeItem("token");
};
export const hasToken = () => !!token;

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.json) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.json);
  }
  const res = await fetch(`${BASE}/api/v1${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(", ") : data.detail;
    throw new Error(msg || "Request failed");
  }
  return data;
}

export const api = {
  register: (email, password) => request("/auth/register", { method: "POST", json: { email, password } }),
  login: (email, password) =>
    request("/auth/login", { method: "POST", body: new URLSearchParams({ username: email, password }) }),
  me: () => request("/auth/me"),
  tasks: (params) => request(`/tasks?${new URLSearchParams(params)}`),
  create: (json) => request("/tasks", { method: "POST", json }),
  update: (id, json) => request(`/tasks/${id}`, { method: "PATCH", json }),
  remove: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
  upload: (id, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return request(`/tasks/${id}/attachment`, { method: "POST", body: fd });
  },
  stats: () => request("/tasks/stats/all"),
  exportCsv: async () => {
    const res = await fetch(`${BASE}/api/v1/tasks/export/csv`, { headers: { Authorization: `Bearer ${token}` } });
    const url = URL.createObjectURL(await res.blob());
    Object.assign(document.createElement("a"), { href: url, download: "tasks.csv" }).click();
  },
};
