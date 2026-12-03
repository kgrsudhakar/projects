import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Plus } from "lucide-react";
import { claimApi, policyApi, getErrorMessage } from "../services/api";
import type { Claim } from "../types";
import StatusBadge from "../components/StatusBadge";

export default function ClaimsPage() {
  const [showForm, setShowForm] = useState(false);
  const [policyId, setPolicyId] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("5000");
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  const { data: claims = [], isLoading, isError, error: queryError } = useQuery({
    queryKey: ["claims"],
    queryFn: claimApi.list,
  });
  const { data: policies = [] } = useQuery({
    queryKey: ["policies", "for-claim-form"],
    queryFn: () => policyApi.list(),
  });

  const createMutation = useMutation({
    mutationFn: claimApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      setShowForm(false);
      setDescription("");
      setError("");
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Claim["status"] }) => claimApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    createMutation.mutate({
      policy_id: Number(policyId),
      description,
      claim_amount: Number(amount),
      incident_date: incidentDate,
    });
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-medium text-brand-700">SERVICE</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Claims</h1><p className="mt-2 text-sm text-slate-500">Submit and track insurance claims.</p></div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}><Plus size={17} /> Submit claim</button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="panel mb-6 grid gap-4 sm:grid-cols-2">
          <h2 className="sm:col-span-2 font-semibold text-slate-900">New claim</h2>
          {error && <p className="sm:col-span-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          <label className="field-label sm:col-span-2">Insurance policy<select className="field" required value={policyId} onChange={(e) => setPolicyId(e.target.value)}><option value="">Select an active policy</option>{policies.filter((p) => p.status === "Active").map((p) => <option key={p.id} value={p.id}>{p.policy_number} — {p.holder_name}</option>)}</select></label>
          <label className="field-label">Claim amount (INR)<input className="field" type="number" min="1" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="field-label">Incident date<input className="field" type="date" required value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} /></label>
          <label className="field-label sm:col-span-2">Description<textarea className="field min-h-24" required minLength={10} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe what happened..." /></label>
          <div className="flex gap-2 sm:col-span-2"><button className="btn-primary" disabled={createMutation.isPending || policies.filter((p) => p.status === "Active").length === 0}>{createMutation.isPending ? "Submitting..." : "Submit claim"}</button><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div>
        </form>
      )}

      {error && !showForm && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="panel">
        {isLoading && <p className="py-8 text-center text-sm text-slate-500">Loading claims...</p>}
        {isError && <p className="text-sm text-rose-700">{getErrorMessage(queryError)}</p>}
        {!isLoading && !isError && claims.length === 0 && <div className="py-12 text-center"><FileText className="mx-auto text-slate-300" size={34} /><p className="mt-3 font-medium text-slate-700">No claims yet</p><p className="mt-1 text-sm text-slate-500">Submit a claim against an active policy.</p></div>}
        {claims.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="pb-3 font-semibold">Claim</th><th className="pb-3 font-semibold">Policy ID</th><th className="pb-3 font-semibold">Amount</th><th className="pb-3 font-semibold">Incident date</th><th className="pb-3 font-semibold">Status</th><th className="pb-3 font-semibold">Update status</th></tr></thead><tbody>{claims.map((c) => <tr key={c.id} className="border-b border-slate-50 last:border-0"><td className="py-4"><p className="font-semibold text-slate-800">{c.claim_number}</p><p className="mt-1 max-w-xs truncate text-xs text-slate-500">{c.description}</p></td><td className="py-4 text-slate-600">#{c.policy_id}</td><td className="py-4 text-slate-600">₹{Number(c.claim_amount).toLocaleString("en-IN")}</td><td className="py-4 text-slate-500">{c.incident_date}</td><td className="py-4"><StatusBadge status={c.status} /></td><td className="py-4"><select className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" value={c.status} disabled={statusMutation.isPending} onChange={(e) => statusMutation.mutate({ id: c.id, status: e.target.value as Claim["status"] })}><option>Submitted</option><option>Under Review</option><option>Approved</option><option>Rejected</option></select></td></tr>)}</tbody></table></div>}
      </div>
    </div>
  );
}
