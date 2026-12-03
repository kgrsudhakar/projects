import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, ShieldCheck } from "lucide-react";
import { policyApi, getErrorMessage } from "../services/api";
import StatusBadge from "../components/StatusBadge";

export default function PoliciesPage() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [holderName, setHolderName] = useState("");
  const [policyType, setPolicyType] = useState("Health");
  const [premium, setPremium] = useState("12000");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(`${new Date().getFullYear() + 1}-${new Date().toISOString().slice(5, 10)}`);
  const queryClient = useQueryClient();

  const { data = [], isLoading, isError, error: queryError } = useQuery({
    queryKey: ["policies", search],
    queryFn: () => policyApi.list(search),
  });

  const mutation = useMutation({
    mutationFn: policyApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policies"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      setShowForm(false);
      setHolderName("");
      setError("");
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    mutation.mutate({
      holder_name: holderName,
      policy_type: policyType,
      premium: Number(premium),
      start_date: startDate,
      end_date: endDate,
    });
  }

  const money = useMemo(() => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }), []);

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand-700">PORTFOLIO</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Policies</h1>
          <p className="mt-2 text-sm text-slate-500">Create and view your insurance policies.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}><Plus size={17} /> Add policy</button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="panel mb-6 grid gap-4 sm:grid-cols-2">
          <h2 className="sm:col-span-2 font-semibold text-slate-900">New insurance policy</h2>
          {error && <p className="sm:col-span-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          <label className="field-label">Policy holder<input className="field" required value={holderName} onChange={(e) => setHolderName(e.target.value)} placeholder="Policy holder name" /></label>
          <label className="field-label">Policy type<select className="field" value={policyType} onChange={(e) => setPolicyType(e.target.value)}><option>Health</option><option>Life</option><option>Vehicle</option><option>Travel</option></select></label>
          <label className="field-label">Premium (INR)<input className="field" type="number" min="1" step="0.01" required value={premium} onChange={(e) => setPremium(e.target.value)} /></label>
          <label className="field-label">Start date<input className="field" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
          <label className="field-label">End date<input className="field" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>
          <div className="flex items-end gap-2 sm:col-span-2"><button className="btn-primary" disabled={mutation.isPending}>{mutation.isPending ? "Saving..." : "Save policy"}</button><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div>
        </form>
      )}

      <div className="panel">
        <div className="mb-5 flex items-center gap-3">
          <div className="relative max-w-sm flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={17} /><input className="field pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search policy, holder or type..." /></div>
          <span className="text-xs text-slate-500">{data.length} result(s)</span>
        </div>
        {isLoading && <p className="py-8 text-center text-sm text-slate-500">Loading policies...</p>}
        {isError && <p className="text-sm text-rose-700">{getErrorMessage(queryError)}</p>}
        {!isLoading && !isError && data.length === 0 && <div className="py-12 text-center"><ShieldCheck className="mx-auto text-slate-300" size={34} /><p className="mt-3 font-medium text-slate-700">No policies found</p><p className="mt-1 text-sm text-slate-500">Add your first policy to get started.</p></div>}
        {data.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="pb-3 font-semibold">Policy</th><th className="pb-3 font-semibold">Holder</th><th className="pb-3 font-semibold">Type</th><th className="pb-3 font-semibold">Premium</th><th className="pb-3 font-semibold">Period</th><th className="pb-3 font-semibold">Status</th></tr></thead><tbody>{data.map((p) => <tr key={p.id} className="border-b border-slate-50 last:border-0"><td className="py-4 font-semibold text-slate-800">{p.policy_number}</td><td className="py-4 text-slate-600">{p.holder_name}</td><td className="py-4 text-slate-600">{p.policy_type}</td><td className="py-4 text-slate-600">{money.format(Number(p.premium))}</td><td className="py-4 text-slate-500">{p.start_date} – {p.end_date}</td><td className="py-4"><StatusBadge status={p.status} /></td></tr>)}</tbody></table></div>}
      </div>
    </div>
  );
}
