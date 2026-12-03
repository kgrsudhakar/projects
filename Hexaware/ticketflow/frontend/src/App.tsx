import { useEffect } from "react";
import { api } from "./api";
import { useStore } from "./store";
import { isStaff } from "./types";
import { useLiveEvents } from "./hooks/useLiveEvents";
import Login from "./components/Login";
import Metrics from "./components/Metrics";
import TicketForm from "./components/TicketForm";
import TicketBoard from "./components/TicketBoard";
import TicketDetail from "./components/TicketDetail";

const LIVE_LABEL = { open: "Live", connecting: "Connecting…", closed: "Offline, retrying" } as const;

export default function App() {
  const { token, user, live, logout, selectedId } = useStore();
  useLiveEvents();

  // Validate a stored token on load (it may have expired).
  useEffect(() => {
    if (token) api.me().catch(() => {});
  }, [token]);

  if (!token || !user) return <Login />;

  return (
    <div className="shell">
      <header className="topbar">
        <h1>TicketFlow</h1>
        <div className="topbar-right">
          <span className={`live live-${live}`}>{LIVE_LABEL[live]}</span>
          <span className="who">{user.email} ({user.role})</span>
          <button className="ghost" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="main">
        {isStaff(user) && <Metrics />}
        <TicketForm />
        <TicketBoard />
      </main>

      {selectedId !== null && <TicketDetail key={selectedId} id={selectedId} />}
    </div>
  );
}
