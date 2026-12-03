import { useStore } from "./store";
import type { Metrics, Ticket, TicketComment, User } from "./types";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useStore.getState().token;
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 401 && token) useStore.getState().logout(); // expired token
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === "string" ? body.detail : "Please check your input");
  }
  return res.json();
}

const json = (method: string, data: unknown): RequestInit => ({ method, body: JSON.stringify(data) });

export const api = {
  login: (email: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/login", json("POST", { email, password })),
  register: (email: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/register", json("POST", { email, password })),
  me: () => request<User>("/auth/me"),
  agents: () => request<User[]>("/auth/agents"),
  tickets: () => request<Ticket[]>("/tickets"),
  createTicket: (title: string, description: string) =>
    request<Ticket>("/tickets", json("POST", { title, description })),
  updateTicket: (id: number, patch: Partial<Pick<Ticket, "status" | "priority" | "category">> & { assignee_id?: number | null }) =>
    request<Ticket>(`/tickets/${id}`, json("PATCH", patch)),
  comments: (id: number) => request<TicketComment[]>(`/tickets/${id}/comments`),
  addComment: (id: number, body: string) =>
    request<TicketComment>(`/tickets/${id}/comments`, json("POST", { body })),
  metrics: () => request<Metrics>("/metrics"),
};
