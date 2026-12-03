import { useState } from "react";
import { api } from "../api";
import { useStore } from "../store";

export default function TicketForm() {
  const upsert = useStore((s) => s.upsertTicket);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      upsert(await api.createTicket(title, description));
      setTitle("");
      setDescription("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel form">
      <h2>Raise a ticket</h2>
      <input placeholder="What's the problem?" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
      <textarea placeholder="Describe what happened and what you expected" rows={3} value={description} maxLength={5000} onChange={(e) => setDescription(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy || title.trim().length < 3 || description.trim().length < 3} onClick={submit}>Submit ticket</button>
    </section>
  );
}
