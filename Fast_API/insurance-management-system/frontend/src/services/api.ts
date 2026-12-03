import axios from "axios";
import type { AuthResponse, Claim, DashboardStats, Policy, User } from "../types";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((item) => item.msg).join(", ");
    return error.message || "Request failed";
  }
  return "Something went wrong";
}

export const authApi = {
  register: async (payload: { full_name: string; email: string; password: string }) =>
    (await api.post<User>("/auth/register", payload)).data,
  login: async (payload: { email: string; password: string }) =>
    (await api.post<AuthResponse>("/auth/login", payload)).data,
  me: async () => (await api.get<User>("/auth/me")).data,
};

export const policyApi = {
  list: async (search = "") =>
    (await api.get<Policy[]>("/policies", { params: search ? { search } : {} })).data,
  create: async (payload: {
    holder_name: string; policy_type: string; premium: number;
    start_date: string; end_date: string;
  }) => (await api.post<Policy>("/policies", payload)).data,
};

export const claimApi = {
  list: async () => (await api.get<Claim[]>("/claims")).data,
  create: async (payload: {
    policy_id: number; description: string; claim_amount: number; incident_date: string;
  }) => (await api.post<Claim>("/claims", payload)).data,
  updateStatus: async (id: number, status: Claim["status"]) =>
    (await api.patch<Claim>(`/claims/${id}/status`, { status })).data,
};

export const dashboardApi = {
  stats: async () => (await api.get<DashboardStats>("/dashboard/stats")).data,
};

export default api;
