import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronRight, Download, FileText, Loader2, X } from 'lucide-react';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import StatusBadge, { ScorePill } from '../components/StatusBadge';
import { Field, FilterBar, SearchField, Select } from '../components/ui';
import { AUDIT_STATUSES } from '../constants';
import { useAudits } from '../hooks/useAudits';
import { useClients } from '../hooks/useClients';
import { getAuditResult, downloadAuditFilesUrl } from '../api/audits';
import { formatDate } from '../utils/formatters';

// ---------------------------------------------------------------------------
// Result slide-over panel
// ---------------------------------------------------------------------------

function ResultPanel({ auditId, liveAudits, onClose }) {
  // Always reflect the most up-to-date audit row from the polling store
  const audit = useMemo(
    () => liveAudits.find((a) => a.audit_id === auditId) ?? null,
    [liveAudits, auditId],
  );

  const [result, setResult]         = useState(null);
  const [resultLoading, setResultLoading] = useState(false);
  const [resultError, setResultError]     = useState(null);

  // Fetch (or re-fetch) the evaluation result whenever the audit status
  // leaves Pending Review — that's when the result row is first written.
  useEffect(() => {
    if (!audit) return;
    if (audit.status === 'Pending Review') return; // not ready yet

    setResultLoading(true);
    setResultError(null);
    getAuditResult(audit.audit_id)
      .then((data) => {
        setResult(data);
        if (!data) setResultError('Evaluation result is not yet available.');
      })
      .catch((err) => setResultError(err.message))
      .finally(() => setResultLoading(false));
  }, [audit?.audit_id, audit?.status]); // re-run when status changes

  if (!audit) return null;

  const isPending = audit.status === 'Pending Review';

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">
              Audit Result
            </p>
            <h2 className="mt-0.5 font-mono text-base font-semibold text-slate-900">
              {audit.audit_id}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {audit.employee_name} · {audit.client_name} · {formatDate(audit.audit_date)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">

          {/* Status + score + download */}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <StatusBadge status={audit.status} />
            <ScorePill score={audit.score} />
            {audit.file_names && (
              <a
                href={downloadAuditFilesUrl(audit.audit_id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-700"
              >
                <Download size={12} />
                Download work files
              </a>
            )}
          </div>

          {/* Submitted files */}
          {audit.file_names && (
            <div className="mb-5">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Submitted files
              </p>
              <ul className="space-y-1">
                {audit.file_names.split(',').filter(Boolean).map((name) => (
                  <li key={name} className="flex items-center gap-2 text-sm text-slate-700">
                    <FileText size={13} className="shrink-0 text-blue-500" />
                    {name.trim()}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Pending — evaluation still running */}
          {isPending && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-700">
              <Loader2 size={16} className="shrink-0 animate-spin" />
              QC evaluation is running in the background. Results will appear here automatically.
            </div>
          )}

          {/* Loading result from API */}
          {!isPending && resultLoading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 size={15} className="animate-spin" />
              Loading evaluation result…
            </div>
          )}

          {/* API fetch error */}
          {!resultLoading && resultError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700">
              {resultError}
            </div>
          )}

          {/* Evaluation result */}
          {!resultLoading && result && (
            <>
              {/* Engine-level error stored during evaluation */}
              {result.error_message && (
                <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{result.error_message}</span>
                </div>
              )}

              {/* Score summary cards */}
              {!result.error_message && (
                <div className="mb-5 grid grid-cols-3 gap-3">
                  <SummaryCard label="Total checks" value={result.total_checks} />
                  <SummaryCard label="Passed"       value={result.passed_checks} tone="emerald" />
                  <SummaryCard label="Failed"       value={result.failed_checks} tone="rose" />
                </div>
              )}

              {/* Findings */}
              {result.findings && result.findings.length > 0 ? (
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Failed checks ({result.findings.length})
                  </p>
                  <div className="space-y-3">
                    {result.findings.map((f, i) => (
                      <FindingCard key={i} finding={f} />
                    ))}
                  </div>
                </div>
              ) : (
                !result.error_message && result.total_checks > 0 && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-700">
                    <CheckCircle2 size={16} className="shrink-0" />
                    All {result.total_checks} checks passed.
                  </div>
                )
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
}

// ---------------------------------------------------------------------------
// Individual finding card
// ---------------------------------------------------------------------------

function FindingCard({ finding: f }) {
  const hasValue = f.actual_value !== '' && f.actual_value != null;
  return (
    <div className="rounded-xl border border-rose-100 bg-white shadow-xs">
      {/* Title row: rule ref badge + row/field + actual value chip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-50 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {f.rule_ref && (
            <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
              {f.rule_ref}
            </span>
          )}
          <span className="truncate text-sm font-semibold text-slate-800">
            Row {f.row}
            <span className="mx-1 text-slate-300">·</span>
            <span className="font-mono text-blue-700">{f.field}</span>
          </span>
        </div>
        <span className="shrink-0 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-xs text-rose-600">
          {hasValue ? f.actual_value : <span className="italic text-rose-400">blank</span>}
        </span>
      </div>

      {/* SOP requirement + failure reason */}
      <div className="divide-y divide-slate-50 px-4 py-0.5">
        <DetailRow label="SOP requires" value={f.sop_requirement || f.failed_rule || '—'} />
        <DetailRow label="Why it failed" value={f.explanation} />
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex gap-3 py-2">
      <span className="w-24 shrink-0 pt-0.5 text-xs font-semibold text-slate-400">{label}</span>
      <span className="text-xs leading-relaxed text-slate-700">{value}</span>
    </div>
  );
}

function SummaryCard({ label, value, tone = 'slate' }) {
  const tones = {
    slate:   'bg-slate-50   text-slate-900',
    emerald: 'bg-emerald-50 text-emerald-700',
    rose:    'bg-rose-50    text-rose-700',
  };
  return (
    <div className={`rounded-xl border border-slate-200 px-4 py-3 ${tones[tone]}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function AuditHistory() {
  const { audits, loading, error } = useAudits();
  const { clients }                = useClients();

  const [query,            setQuery]            = useState('');
  const [filterClientId,   setFilterClientId]   = useState('');
  const [filterStatus,     setFilterStatus]     = useState('');
  const [filterEmployeeId, setFilterEmployeeId] = useState('');
  // Store only the audit_id string, not the whole object — the panel always
  // reads the live row from the polling store so it auto-updates.
  const [selectedAuditId, setSelectedAuditId]   = useState(null);

  const employeeOptions = useMemo(() => {
    const seen = new Map();
    audits.forEach((a) => {
      if (filterClientId && String(a.client_id) !== filterClientId) return;
      if (!seen.has(a.employee_id)) seen.set(a.employee_id, a.employee_name);
    });
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [audits, filterClientId]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return audits.filter((a) => {
      const haystack = `${a.audit_id} ${a.client_name} ${a.employee_name}`.toLowerCase();
      return (
        haystack.includes(term) &&
        (!filterClientId   || String(a.client_id)   === filterClientId)   &&
        (!filterStatus     || a.status              === filterStatus)     &&
        (!filterEmployeeId || String(a.employee_id) === filterEmployeeId)
      );
    });
  }, [audits, filterClientId, filterEmployeeId, filterStatus, query]);

  const columns = useMemo(() => [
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
    { key: 'audit_date',    header: 'Date',   render: (row) => formatDate(row.audit_date) },
    { key: 'score',  header: 'Score',  align: 'right', render: (row) => <ScorePill score={row.score} /> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key:    '_view',
      header: '',
      render: () => (
        <ChevronRight size={15} className="text-slate-300 group-hover:text-slate-500" />
      ),
    },
  ], []); // no deps — render functions reference no component state

  return (
    <div>
      <PageHeader
        title="Audit History"
        description="Search and filter submitted QC audits. Click a row to view the evaluation result."
      />

      <FilterBar>
        <SearchField
          label="Search"
          placeholder="Audit ID, client or employee"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Field label="Client">
          <Select
            value={filterClientId}
            onChange={(e) => { setFilterClientId(e.target.value); setFilterEmployeeId(''); }}
          >
            <option value="">All clients</option>
            {clients.map((c) => (
              <option key={c.id} value={String(c.id)}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All statuses</option>
            {AUDIT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="Employee">
          <Select value={filterEmployeeId} onChange={(e) => setFilterEmployeeId(e.target.value)}>
            <option value="">All employees</option>
            {employeeOptions.map((emp) => (
              <option key={emp.id} value={String(emp.id)}>{emp.name}</option>
            ))}
          </Select>
        </Field>
      </FilterBar>

      {error ? (
        <p className="mt-4 text-sm text-rose-600">{error}</p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          emptyMessage={loading ? 'Loading audits…' : 'No audits match the current filters.'}
          onRowClick={(row) => setSelectedAuditId(row.audit_id)}
        />
      )}

      {selectedAuditId && (
        <ResultPanel
          auditId={selectedAuditId}
          liveAudits={audits}
          onClose={() => setSelectedAuditId(null)}
        />
      )}
    </div>
  );
}
