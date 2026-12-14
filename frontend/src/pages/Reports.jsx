import {
  Bar, BarChart, CartesianGrid, Cell,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { CircleCheck, CircleX, ClipboardList, Gauge } from 'lucide-react';
import ChartCard, { ChartTooltip } from '../components/ChartCard';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { ScorePill } from '../components/StatusBadge';
import { SectionTitle } from '../components/ui';
import { CHART } from '../constants';
import { useAudits } from '../hooks/useAudits';
import { auditSummary, scoreDistribution } from '../utils/stats';

// Group AuditEnriched records by a string key already present on each record
function groupByName(audits, getKey) {
  const groups = new Map();
  audits.forEach((a) => {
    const key = getKey(a);
    if (!groups.has(key)) {
      groups.set(key, { name: key, scores: [], passed: 0, failed: 0, pending: 0 });
    }
    const g = groups.get(key);
    if (typeof a.score === 'number') g.scores.push(a.score);
    if (a.status === 'Passed')         g.passed  += 1;
    if (a.status === 'Failed')         g.failed  += 1;
    if (a.status === 'Pending Review') g.pending += 1;
  });
  return Array.from(groups.values()).map((g) => ({
    ...g,
    audits:   g.passed + g.failed + g.pending,
    avgScore: g.scores.length
      ? Math.round(g.scores.reduce((s, v) => s + v, 0) / g.scores.length)
      : 0,
  }));
}

export default function Reports() {
  const { audits } = useAudits();

  const summary      = auditSummary(audits);
  const clientPerf   = groupByName(audits, (a) => a.client_name).sort((a, b) => b.avgScore - a.avgScore);
  const employeePerf = groupByName(audits, (a) => a.employee_name).sort((a, b) => b.avgScore - a.avgScore);

  const scoreBuckets = scoreDistribution(audits).map((bucket) => ({
    ...bucket,
    fill: bucket.range === '90–100'   ? '#10B981'
        : bucket.range === 'Below 70' ? '#F43F5E'
        : '#2563EB',
  }));

  const clientColumns = [
    { key: 'name',     header: 'Client',      className: 'font-medium text-slate-900' },
    { key: 'audits',   header: 'Audits',      align: 'right' },
    { key: 'avgScore', header: 'Avg. score',  align: 'right', render: (row) => <ScorePill score={row.avgScore} /> },
    { key: 'passed',   header: 'Passed',      align: 'right' },
    { key: 'failed',   header: 'Failed',      align: 'right' },
    { key: 'pending',  header: 'Pending',     align: 'right' },
  ];

  const employeeColumns = [
    { key: 'name',     header: 'Employee',    className: 'font-medium text-slate-900' },
    { key: 'audits',   header: 'Audits',      align: 'right' },
    { key: 'avgScore', header: 'Avg. score',  align: 'right', render: (row) => <ScorePill score={row.avgScore} /> },
    { key: 'passed',   header: 'Passed',      align: 'right' },
    { key: 'failed',   header: 'Failed',      align: 'right' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Compare client and employee quality performance using current audit records."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Audits reviewed" value={summary.total}        icon={ClipboardList} tone="blue" />
        <StatCard index={1} label="Pass rate"        value={`${summary.passRate}%`} icon={CircleCheck}   tone="emerald" />
        <StatCard index={2} label="Fail rate"        value={`${summary.failRate}%`} icon={CircleX}       tone="rose" />
        <StatCard index={3} label="Average score"    value={summary.average}     icon={Gauge}         tone="slate" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <ChartCard title="Client performance" description="Average quality score by client.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={clientPerf} layout="vertical" margin={{ top: 4, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid {...CHART.grid} vertical={false} horizontal />
              <XAxis type="number" domain={[0, 100]} tick={CHART.tick} {...CHART.axis} />
              <YAxis
                type="category"
                dataKey="name"
                width={150}
                tick={{ fill: '#475569', fontSize: 11 }}
                {...CHART.axis}
              />
              <Tooltip content={<ChartTooltip suffix=" pts" />} />
              <Bar dataKey="avgScore" name="Average score" fill={CHART.color} radius={[0, 6, 6, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Employee performance" description="Top average scores across scored audits.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={employeePerf} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid {...CHART.grid} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#475569', fontSize: 11 }}
                interval={0}
                angle={-18}
                textAnchor="end"
                height={56}
                {...CHART.axis}
              />
              <YAxis domain={[0, 100]} tick={CHART.tick} {...CHART.axis} />
              <Tooltip content={<ChartTooltip suffix=" pts" />} />
              <Bar dataKey="avgScore" name="Average score" fill={CHART.color} radius={CHART.barRadius} barSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-5">
        <ChartCard title="Score distribution" description="Completed audits grouped by quality band.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scoreBuckets} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid {...CHART.grid} />
              <XAxis dataKey="range" tick={CHART.tick} {...CHART.axis} />
              <YAxis allowDecimals={false} tick={CHART.tick} {...CHART.axis} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="count" name="Audits" radius={CHART.barRadius} barSize={40}>
                {scoreBuckets.map((bucket) => (
                  <Cell key={bucket.range} fill={bucket.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div>
          <SectionTitle>Client summary</SectionTitle>
          <DataTable columns={clientColumns} rows={clientPerf} />
        </div>
        <div>
          <SectionTitle>Employee summary</SectionTitle>
          <DataTable columns={employeeColumns} rows={employeePerf} />
        </div>
      </div>
    </div>
  );
}
