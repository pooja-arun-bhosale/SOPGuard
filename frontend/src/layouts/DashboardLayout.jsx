import { Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';
import Sidebar from '../components/Sidebar';

export default function DashboardLayout() {
  const location = useLocation();
  const [openPath, setOpenPath] = useState('');
  const open = openPath === location.pathname;

  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="hidden md:sticky md:top-0 md:flex md:h-screen">
        <Sidebar />
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex bg-slate-950/50 backdrop-blur-sm md:hidden">
          <div className="animate-drawer h-full">
            <Sidebar />
          </div>
          <button
            type="button"
            className="flex-1"
            aria-label="Close navigation"
            onClick={() => setOpenPath('')}
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <ShieldCheck size={16} />
            </span>
            <p className="text-sm font-semibold tracking-wide text-slate-900">SOPGuard</p>
          </div>
          <button
            type="button"
            onClick={() => setOpenPath(open ? '' : location.pathname)}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-xs transition hover:bg-slate-50 active:scale-95"
            aria-label="Toggle navigation"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </header>
        <main key={location.pathname} className="animate-page-in flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
