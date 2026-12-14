import { STATUS_META } from '../constants';

const fallback = 'bg-slate-100 text-slate-600 ring-slate-500/20';
const fallbackDot = 'bg-slate-400';

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${meta?.badge ?? fallback}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta?.dot ?? fallbackDot}`} />
      {status}
    </span>
  );
}

const scoreBands = [
  { min: 90, badge: 'bg-emerald-50 text-emerald-700' },
  { min: 70, badge: 'bg-blue-50    text-blue-700'    },
  { min: 50, badge: 'bg-amber-50   text-amber-700'   },
  { min: 0,  badge: 'bg-rose-50    text-rose-700'    },
];

export function ScorePill({ score }) {
  if (score == null) return <span className="text-slate-400">—</span>;
  const band = scoreBands.find((b) => score >= b.min);
  return (
    <span
      className={`inline-flex min-w-10 items-center justify-center rounded-md px-2 py-0.5 text-sm font-semibold tabular-nums ${band.badge}`}
    >
      {score}
    </span>
  );
}
