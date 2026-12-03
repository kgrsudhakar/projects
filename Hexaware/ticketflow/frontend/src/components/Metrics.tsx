import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useStore } from "../store";
import type { Metrics as M } from "../types";

const fmt = (s: number | null) => {
  if (s === null) return "No replies yet";
  if (s < 60) return `${Math.round(s)}s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${(s / 3600).toFixed(1)} h`;
};

export default function Metrics() {
  const version = useStore((s) => s.version);
  const [m, setM] = useState<M | null>(null);
  const timer = useRef<number>();

  // Debounced: a burst of live events triggers one refetch, not one per event.
  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => api.metrics().then(setM).catch(() => {}), 300);
    return () => window.clearTimeout(timer.current);
  }, [version]);

  if (!m) return null;
  return (
    <section className="metrics" aria-label="Live metrics">
      <div className="metric"><b>{m.open}</b><span>Open</span></div>
      <div className="metric"><b>{m.in_progress}</b><span>In progress</span></div>
      <div className="metric"><b>{m.resolved}</b><span>Resolved</span></div>
      <div className="metric"><b>{fmt(m.avg_first_response_seconds)}</b><span>Avg first response</span></div>
      <div className="metric wide">
        <span>Active tickets per agent</span>
        {m.per_agent.length === 0 ? <em className="muted">No assigned tickets</em> :
          m.per_agent.map((a) => <div key={a.agent} className="agent-row"><span>{a.agent}</span><b>{a.count}</b></div>)}
      </div>
    </section>
  );
}
