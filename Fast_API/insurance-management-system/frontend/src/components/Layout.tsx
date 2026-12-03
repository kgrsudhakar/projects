import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, FileText, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { logout } from "../features/auth/authSlice";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/policies", label: "Policies", icon: ShieldCheck },
  { to: "/claims", label: "Claims", icon: FileText },
];

export default function Layout() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  function handleLogout() {
    dispatch(logout());
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="w-full border-b border-slate-200 bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-6 py-5">
          <div className="rounded-xl bg-brand-600 p-2 text-white"><Activity size={22} /></div>
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">InsureFlow</p>
            <p className="text-xs text-slate-500">Management portal</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1 md:pb-0">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) =>
              `flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50"
              }`
            }>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-slate-100 p-4 md:absolute md:bottom-0 md:block md:w-64">
          <div className="mb-3 truncate text-sm font-medium text-slate-800">{user?.full_name || "Loading user..."}</div>
          <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div>
            <p className="text-sm font-semibold text-slate-900">Insurance workspace</p>
            <p className="text-xs text-slate-500">Manage policies and claims</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-slate-800">{user?.full_name || "Welcome"}</p>
            <p className="text-xs text-slate-500">Account</p>
          </div>
        </header>
        <div className="mx-auto max-w-7xl p-5 md:p-8"><Outlet /></div>
      </main>
    </div>
  );
}
