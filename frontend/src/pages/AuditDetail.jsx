import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatusBadge, { ScorePill } from '../components/StatusBadge';
import { Panel } from '../components/ui';
import { ghostButtonClass } from '../constants';
import { useEnrichedAudits } from '../context/AppContext';
import { formatDate } from '../utils/formatters';

export default function AuditDetail() {
  const { auditId } = useParams();
  const navigate = useNavigate();
  const record = useEnrichedAudits().find((item) => item.id === auditId);

  if (!record) {
    return (
      <Panel className="p-10 text-center">
        <p className="text-sm text-slate-600">Audit record not found.</p>
        <button
          type="button"
          className="mt-4 text-sm font-medium text-blue-700 transition hover:text-blue-900 hover:underline"
          onClick={() => navigate('/history')}
        >
          Return to audit history
        </button>
      </Panel>
    );
  }

  const details = [
    ['Date', formatDate(record.date)],
    ['Client', record.clientName],
    ['Employee / VA', record.employeeName],
    ['Work category', record.category],
    ['Reviewer', record.reviewer],
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Audit details"
        description="Review the submitted work files and current QC status for this audit."
        actions={
          <Link to="/history" className={ghostButtonClass}>
            <ArrowLeft size={16} />
            Back to history
          </Link>
        }
      />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-base font-semibold tracking-tight text-slate-900">
              {record.id}
            </span>
            <StatusBadge status={record.status} />
          </div>
          <div className="flex items-baseline gap-2">
            {record.score == null ? (
              <span className="text-xs font-medium text-slate-400">Score pending review</span>
            ) : (
              <>
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Quality score
                </span>
                <ScorePill score={record.score} />
              </>
            )}
          </div>
        </div>

        <div className="grid gap-x-6 gap-y-5 px-6 py-6 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {label}
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 px-6 py-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Summary</p>
          <p className="mt-2 rounded-xl border-l-4 border-blue-500 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
            {record.summary}
          </p>
        </div>

        <div className="border-t border-slate-100 px-6 py-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Attached files
          </p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {record.files.map((file) => (
              <li
                key={file}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-xs transition hover:border-slate-300"
              >
                <FileText size={15} className="shrink-0 text-blue-600" />
                <span className="truncate">{file}</span>
              </li>
            ))}
          </ul>
        </div>
      </Panel>
    </div>
  );
}
