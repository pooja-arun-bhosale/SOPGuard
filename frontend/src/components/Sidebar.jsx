import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  FilePlus2,
  FolderOpen,
  History,
  LayoutDashboard,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';

const workspace = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/new-audit', label: 'New QC Audit', icon: FilePlus2 },
  { to: '/history', label: 'Audit History', icon: History },
  { to: '/sop-library', label: 'SOP Library', icon: FolderOpen },
];

const insights = [
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function NavItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-all duration-200 ${
          isActive
            ? 'bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
            : 'text-slate-400 hover:translate-x-0.5 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-blue-400" />
          ) : null}
          <Icon
            size={17}
            className={`shrink-0 transition-colors duration-200 ${
              isActive ? 'text-blue-300' : 'text-slate-500 group-hover:text-slate-200'
            }`}
          />
          {label}
        </>
      )}
    </NavLink>
  );
}

function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
}

export default function Sidebar() {
  const { administrator } = useAppData();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-gradient-to-b from-navy-900 to-navy-950 text-white">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/25">
          <ShieldCheck size={18} />
        </span>
        <div>
          <p className="text-sm font-semibold tracking-wide">SOPGuard</p>
          <p className="text-[11px] font-medium tracking-wide text-slate-500">Quality Control</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>
        <div className="space-y-1">
          {workspace.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </div>

        <p className="mb-2 mt-7 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Insights
        </p>
        <div className="space-y-1">
          {insights.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </div>
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        {administrator && (
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-semibold">
              {initials(administrator.name)}
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-900 bg-emerald-400" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{administrator.name}</p>
              <p className="truncate text-xs text-slate-500">{administrator.title}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
