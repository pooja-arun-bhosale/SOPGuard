import {
  Bar, BarChart, CartesianGrid, Cell,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { CircleCheck, CircleX, ClipboardList } from 'lucide-react';
import ChartCard, { ChartTooltip } from '../components/ChartCard';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { SectionTitle } from '../components/ui';
import { CHART, STATUS_META } from '../constants';
import { useAudits } from '../hooks/useAudits';
import { auditSummary, groupByName } from '../utils/stats';

export default function Reports() {
  const { audits } = useAudits();

  const summary      = auditSummary(audits);
  const clientPerf   = groupByName(audits, (a) => a.client_name).sort((a, b) => b.audits - a.audits);
  const employeePerf = groupByName(audits, (a) => a.employee_name).sort((a, b) => b.audits - a.audits);

  // Status-breakdown bar chart data per client
  const clientBarData = clientPerf.map((c) => ({
    name: c.name.split(' ').slice(0, 2).join(' '), // shorten long names for the axis
    Passed: c.passed,
    Failed: c.failed,
    Pending: c.pending,
  }));

  const clientColumns = [
    { key: 'name',    header: 'Client',   className: 'font-medium text-slate-900' },
    { key: 'audits',  header: 'Total',    align: 'right' },
    { key: 'passed',  header: 'Passed',   align: 'right' },
    { key: 'failed',  header: 'Failed',   align: 'right' },
    { key: 'pending', header: 'Pending',  align: 'right' },
  ];

  const employeeColumns = [
    { key: 'name',    header: 'Employee', className: 'font-medium text-slate-900' },
    { key: 'audits',  header: 'Total',    align: 'right' },
    { key: 'passed',  header: 'Passed',   align: 'right' },
    { key: 'failed',  header: 'Failed',   align: 'right' },
    { key: 'pending', header: 'Pending',  align: 'right' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Compare client and employee audit activity using current audit records."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard index={0} label="Audits reviewed" value={summary.total}            icon={ClipboardList} tone="blue" />
        <StatCard index={1} label="Pass rate"        value={`${summary.passRate}%`}  icon={CircleCheck}   tone="emerald" />
        <StatCard index={2} label="Fail rate"        value={`${summary.failRate}%`}  icon={CircleX}       tone="rose" />
      </div>

      <div className="mt-5">
        <ChartCard
          title="Audit outcomes by client"
          description="Passed, failed and pending counts per client."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={clientBarData} margin={{ top: 4, right: 8, left: -12, bottom: 40 }}>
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
              <YAxis allowDecimals={false} tick={CHART.tick} {...CHART.axis} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="Passed"  fill={STATUS_META.Passed.chart}           radius={CHART.barRadius} barSize={18} />
              <Bar dataKey="Failed"  fill={STATUS_META.Failed.chart}           radius={CHART.barRadius} barSize={18} />
              <Bar dataKey="Pending" fill={STATUS_META['Pending Review'].chart} radius={CHART.barRadius} barSize={18} />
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
