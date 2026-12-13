export default function ChartCard({ title, description, action, children, footer }) {
  return (
    <section className="animate-rise rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {description ? <p className="mt-1 text-[13px] text-slate-500">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="h-64 w-full min-w-0">{children}</div>
      {footer ? <div className="mt-4">{footer}</div> : null}
    </section>
  );
}

export function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm">
      {label ? <p className="mb-1.5 font-semibold text-slate-900">{label}</p> : null}
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li key={entry.dataKey} className="flex items-center gap-2 text-slate-600">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: entry.color ?? entry.payload?.fill ?? '#2563EB' }}
            />
            <span className="font-medium text-slate-900">{entry.name}</span>
            <span className="tabular-nums">
              {entry.value}
              {suffix}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
