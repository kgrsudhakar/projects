import { useEffect, useState } from "react";
import { api } from "../api";
import { useStore } from "../store";
import { isStaff, type Priority, type Status, type User } from "../types";

const STATUSES: Status[] = ["open", "in_progress", "resolved"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export default function TicketDetail({ id }: { id: number }) {
  const { tickets, comments, user, select, upsertTicket, setComments, addComment } = useStore();
  const ticket = tickets[id];
  const list = comments[id] ?? [];
  const staff = isStaff(user);
  const [agents, setAgents] = useState<User[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.comments(id).then((c) => setComments(id, c)).catch((e) => setError(e.message));
    if (staff) api.agents().then(setAgents).catch(() => {});
  }, [id, staff, setComments]);

  if (!ticket) return null;

  const patch = async (p: Parameters<typeof api.updateTicket>[1]) => {
    setError("");
    try { upsertTicket(await api.updateTicket(id, p)); } catch (e) { setError((e as Error).message); }
  };

  const send = async () => {
    setError("");
    try {
      addComment(id, await api.addComment(id, body));
      setBody("");
    } catch (e) { setError((e as Error).message); }
  };

  const hasAi = ticket.ai_reply || ticket.ai_category;

  return (
    <aside className="drawer" role="dialog" aria-label={`Ticket ${ticket.id}`}>
      <div className="drawer-head">
        <h2>#{ticket.id} {ticket.title}</h2>
        <button className="ghost" onClick={() => select(null)} aria-label="Close">Close</button>
      </div>
      <p className="muted small">Raised by {ticket.creator.email} on {new Date(ticket.created_at).toLocaleString()}</p>
      <p className="desc">{ticket.description}</p>

      {staff && (
        <div className="controls">
          <label>Status
            <select value={ticket.status} onChange={(e) => patch({ status: e.target.value as Status })}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </label>
          <label>Priority
            <select value={ticket.priority} onChange={(e) => patch({ priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>Assignee
            <select value={ticket.assignee?.id ?? ""} onChange={(e) => patch({ assignee_id: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Unassigned</option>
              {agents.map((a) => <option key={a.id} value={a.id}>{a.email}</option>)}
            </select>
          </label>
        </div>
      )}

      {staff && (
        <div className="ai panel">
          <h3>AI suggestion</h3>
          {!hasAi ? <p className="muted small">Triage is running…</p> : (
            <>
              <p className="small">Suggested category <b>{ticket.ai_category?.replace("_", " ")}</b>, priority <b>{ticket.ai_priority}</b></p>
              <button className="ghost" onClick={() => patch({
                category: ticket.ai_category as never, priority: ticket.ai_priority as Priority,
              })}>Apply category and priority</button>
              <blockquote>{ticket.ai_reply}</blockquote>
              <button className="ghost" onClick={() => setBody(ticket.ai_reply ?? "")}>Use as reply draft</button>
              <p className="muted small">Suggestions are drafts. Review before sending.</p>
            </>
          )}
        </div>
      )}

      <h3>Conversation</h3>
      <ul className="comments">
        {list.length === 0 && <li className="muted small">No replies yet.</li>}
        {list.map((c) => (
          <li key={c.id}>
            <b>{c.author.email}</b> <span className="muted small">{new Date(c.created_at).toLocaleTimeString()}</span>
            <p>{c.body}</p>
          </li>
        ))}
      </ul>
      <textarea rows={3} placeholder="Write a reply" value={body} onChange={(e) => setBody(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={!body.trim()} onClick={send}>Send reply</button>
    </aside>
  );
}
