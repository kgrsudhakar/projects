import { useMemo } from "react";
import { useStore } from "../store";
import { isStaff, type Status, type Ticket } from "../types";

const COLUMNS: { key: Status; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In progress" },
  { key: "resolved", label: "Resolved" },
];

function Card({ t }: { t: Ticket }) {
  const select = useStore((s) => s.select);
  return (
    <button className={`card prio-${t.priority}`} onClick={() => select(t.id)}>
      <span className="card-title">#{t.id} {t.title}</span>
      <span className="card-meta">
        <span className={`chip chip-${t.priority}`}>{t.priority}</span>
        {t.category && <span className="chip">{t.category.replace("_", " ")}</span>}
        <span className="muted small">{t.assignee ? t.assignee.email : "Unassigned"}</span>
      </span>
    </button>
  );
}

export default function TicketBoard() {
  const tickets = useStore((s) => s.tickets);
  const user = useStore((s) => s.user);

  const sorted = useMemo(
    () => Object.values(tickets).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [tickets],
  );

  if (sorted.length === 0) return <p className="muted empty">No tickets yet. Raise one above and it will appear here instantly.</p>;

  // Agents get a status board; customers get a simple list of their own tickets.
  if (!isStaff(user)) {
    return <section className="list">{sorted.map((t) => <Card key={t.id} t={t} />)}</section>;
  }
  return (
    <section className="board">
      {COLUMNS.map((c) => {
        const items = sorted.filter((t) => t.status === c.key);
        return (
          <div className="column" key={c.key}>
            <h3>{c.label} <span className="muted">{items.length}</span></h3>
            {items.map((t) => <Card key={t.id} t={t} />)}
          </div>
        );
      })}
    </section>
  );
}
