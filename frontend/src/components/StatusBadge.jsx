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
