import type { ReactNode } from "react";

export default function StatCard({ title, value, note, icon }: {
  title: string; value: number | string; note: string; icon: ReactNode;
}) {
  return (
    <div className="panel flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
        <p className="mt-2 text-xs text-slate-500">{note}</p>
      </div>
      <div className="rounded-xl bg-brand-50 p-3 text-brand-700">{icon}</div>
    </div>
  );
}
