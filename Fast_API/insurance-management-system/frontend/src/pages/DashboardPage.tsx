import { useQuery } from "@tanstack/react-query";
import { FileCheck2, FileText, ShieldCheck, Clock3 } from "lucide-react";
import StatCard from "../components/StatCard";
import { dashboardApi, getErrorMessage } from "../services/api";

export default function DashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: dashboardApi.stats,
  });

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-brand-700">OVERVIEW</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="mt-2 text-sm text-slate-500">A quick view of your insurance portfolio.</p>
      </div>
      {isLoading && <p className="text-sm text-slate-500">Loading dashboard...</p>}
      {isError && <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{getErrorMessage(error)}</p>}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total policies" value={data.total_policies} note="Policies in your account" icon={<ShieldCheck />} />
          <StatCard title="Active policies" value={data.active_policies} note="Currently active coverage" icon={<FileCheck2 />} />
          <StatCard title="Total claims" value={data.total_claims} note="Claims submitted" icon={<FileText />} />
          <StatCard title="Pending claims" value={data.pending_claims} note="Awaiting a decision" icon={<Clock3 />} />
        </div>
      )}
      <div className="panel mt-6">
        <h2 className="font-semibold text-slate-900">Getting started</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Create an insurance policy first. You can then submit a claim against an active policy. Your dashboard statistics refresh automatically after successful changes.</p>
      </div>
    </div>
  );
}
