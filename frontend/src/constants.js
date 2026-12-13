export const QC_ROLE = 'QC Manager';

export const AUDIT_STATUSES = ['Passed', 'Failed', 'Pending Review'];
export const SOP_STATUSES = ['Active', 'Archived'];

export const STATUS_META = {
  Passed: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    chart: '#10B981',
  },
  Failed: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    chart: '#F43F5E',
  },
  'Pending Review': {
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/25',
    dot: 'bg-amber-500',
    chart: '#F59E0B',
  },
  Active: {
    badge: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    dot: 'bg-blue-500',
  },
  Archived: {
    badge: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    dot: 'bg-slate-400',
  },
};

export const toneClasses = {
  blue: 'bg-blue-50 text-blue-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  amber: 'bg-amber-50 text-amber-600',
  slate: 'bg-slate-100 text-slate-600',
};

export const controlClass =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none transition duration-150 placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500';

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition duration-150 hover:bg-blue-700 hover:shadow-md active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

export const ghostButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition duration-150 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]';

// Shared chart config — keeps all visualizations visually consistent.
export const CHART = {
  color: '#2563EB',
  grid: { stroke: '#E8EDF4', strokeDasharray: '4 4', vertical: false },
  tick: { fill: '#94A3B8', fontSize: 12 },
  axis: { axisLine: false, tickLine: false },
  barRadius: [6, 6, 0, 0],
};
