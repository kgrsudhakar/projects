import { create } from "zustand";
import type { Ticket, TicketComment, User } from "./types";

type Live = "connecting" | "open" | "closed";

interface State {
  token: string | null;
  user: User | null;
  tickets: Record<number, Ticket>;
  comments: Record<number, TicketComment[]>;
  live: Live;
  version: number; // bumped on every live event so widgets (metrics) can refresh
  selectedId: number | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  setTickets: (list: Ticket[]) => void;
  upsertTicket: (t: Ticket) => void;
  setComments: (ticketId: number, list: TicketComment[]) => void;
  addComment: (ticketId: number, c: TicketComment) => void;
  setLive: (l: Live) => void;
  bump: () => void;
  select: (id: number | null) => void;
}

const saved = (() => {
  try { return JSON.parse(localStorage.getItem("auth") ?? "null"); } catch { return null; }
})();

export const useStore = create<State>((set) => ({
  token: saved?.token ?? null,
  user: saved?.user ?? null,
  tickets: {},
  comments: {},
  live: "closed",
  version: 0,
  selectedId: null,

  setAuth: (token, user) => {
    // Trade-off: localStorage is simple but readable by any XSS. For higher
    // security use an httpOnly cookie issued by the API instead.
    localStorage.setItem("auth", JSON.stringify({ token, user }));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem("auth");
    set({ token: null, user: null, tickets: {}, comments: {}, selectedId: null, live: "closed" });
  },
  setTickets: (list) => set({ tickets: Object.fromEntries(list.map((t) => [t.id, t])) }),
  upsertTicket: (t) => set((s) => ({ tickets: { ...s.tickets, [t.id]: t } })),
  setComments: (id, list) => set((s) => ({ comments: { ...s.comments, [id]: list } })),
  addComment: (id, c) =>
    set((s) => {
      const existing = s.comments[id] ?? [];
      if (existing.some((x) => x.id === c.id)) return s; // dedupe: REST reply + WS echo
      return { comments: { ...s.comments, [id]: [...existing, c] } };
    }),
  setLive: (live) => set({ live }),
  bump: () => set((s) => ({ version: s.version + 1 })),
  select: (selectedId) => set({ selectedId }),
}));
