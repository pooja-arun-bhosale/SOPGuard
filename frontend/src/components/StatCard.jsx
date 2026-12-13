import { toneClasses } from '../constants';

export default function StatCard({ label, value, hint, icon: Icon, tone = 'blue', index = 0 }) {
  return (
    <article
      className="animate-rise rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
          {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
        </div>
        {Icon ? (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClasses[tone] ?? toneClasses.blue}`}
          >
            <Icon size={18} />
          </span>
        ) : null}
      </div>
    </article>
  );
}
