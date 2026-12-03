export type Status = "open" | "in_progress" | "resolved";
export type Priority = "low" | "medium" | "high" | "urgent";

export interface User { id: number; email: string; role: string }

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  category: string | null;
  ai_category: string | null;
  ai_priority: string | null;
  ai_reply: string | null;
  creator: User;
  assignee: User | null;
  created_at: string;
  updated_at: string;
  first_response_at: string | null;
}

export interface TicketComment {
  id: number;
  ticket_id: number;
  body: string;
  author: User;
  created_at: string;
}

export interface Metrics {
  open: number;
  in_progress: number;
  resolved: number;
  avg_first_response_seconds: number | null;
  per_agent: { agent: string; count: number }[];
}

export const isStaff = (u: User | null) => u?.role === "agent" || u?.role === "admin";
