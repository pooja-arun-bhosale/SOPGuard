import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  CircleAlert, ClipboardList, Clock3, FilePlus2, Gauge, ShieldCheck,
} from 'lucide-react';
import ChartCard, { ChartTooltip } from '../components/ChartCard';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import StatusBadge, { ScorePill } from '../components/StatusBadge';
import { CHART, STATUS_META, primaryButtonClass } from '../constants';
import { useAudits } from '../hooks/useAudits';
import { formatDate } from '../utils/formatters';
import { auditSummary, monthlyAuditTrend } from '../utils/stats';

export default function Dashboard() {
  const { audits, loading } = useAudits();

  const summary    = auditSummary(audits);
  // Only the 3 outcome slices — Pending Review, Passed, Failed
  const PIE_STATUSES = ['Pending Review', 'Passed', 'Failed'];
  const statusData = useMemo(() => PIE_STATUSES.map((name) => ({
    name,
    value: { Passed: summary.passed, Failed: summary.failed, 'Pending Review': summary.pending }[name],
  })), [summary.passed, summary.failed, summary.pending]); // eslint-disable-line react-hooks/exhaustive-deps
  const trendData  = useMemo(() => monthlyAuditTrend(audits), [audits]);

  const columns = [
    {
      key: 'audit_id',
      header: 'Audit ID',
      render: (row) => (
        <span className="font-mono text-[13px] font-medium text-slate-900">{row.audit_id}</span>
      ),
    },
    { key: 'client_name',   header: 'Client',   className: 'font-medium text-slate-900' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'category',      header: 'Category' },
    { key: 'audit_date',    header: 'Date', render: (row) => formatDate(row.audit_date) },
    { key: 'score',  header: 'Score',  align: 'right', render: (row) => <ScorePill score={row.score} /> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Monitor QC audit volume, quality scores, and recent review activity."
        actions={
          <Link to="/new-audit" className={primaryButtonClass}>
            <FilePlus2 size={16} />
            New QC Audit
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard index={0} label="Total audits"    value={summary.total}   icon={ClipboardList} tone="blue" />
        <StatCard index={1} label="Passed audits"   value={summary.passed}  icon={ShieldCheck}   tone="emerald" />
        <StatCard index={2} label="Failed audits"   value={summary.failed}  icon={CircleAlert}   tone="rose" />
        <StatCard index={3} label="Pending reviews" value={summary.pending} icon={Clock3}        tone="amber" />
        <StatCard
          index={4}
          label="Average score"
          value={summary.average ?? '—'}
          hint={summary.average !== null ? 'Evaluated audits only' : 'No evaluated audits yet'}
          icon={Gauge}
          tone="slate"
        />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard
            title="Audit volume trend"
            description="Total audits submitted per month."
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="auditFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor={CHART.color} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={CHART.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART.grid} />
                <XAxis dataKey="month" tick={CHART.tick} {...CHART.axis} />
                <YAxis allowDecimals={false} tick={CHART.tick} {...CHART.axis} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Audits"
                  stroke={CHART.color}
                  strokeWidth={2.5}
                  fill="url(#auditFill)"
                  dot={{ r: 3, fill: CHART.color, strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <ChartCard
          title="Status distribution"
          description="Current mix of audit outcomes."
          footer={
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
              {statusData.map((entry) => (
                <li key={entry.name} className="inline-flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: STATUS_META[entry.name]?.chart }}
                  />
                  {entry.name}
                  <span className="font-semibold tabular-nums text-slate-900">{entry.value}</span>
                </li>
              ))}
            </ul>
          }
        >
          <div className="relative h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={86}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="#fff"
                  strokeWidth={2}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_META[entry.name]?.chart ?? '#94A3B8'} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {summary.total}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Audits</p>
            </div>
          </div>
        </ChartCard>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Recent audit records</h2>
          <Link
            to="/history"
            className="text-sm font-medium text-blue-700 transition hover:text-blue-900 hover:underline"
          >
            View all
          </Link>
        </div>
        <DataTable
          columns={columns}
          rows={audits.slice(0, 5)}
          emptyMessage={loading ? 'Loading audits…' : 'No audits yet.'}
        />
      </section>
    </div>
  );
}
