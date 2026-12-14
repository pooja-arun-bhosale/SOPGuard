import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FileUploader from '../components/FileUploader';
import PageHeader from '../components/PageHeader';
import { Field, Panel, PanelHeader, PrimaryButton, Select } from '../components/ui';
import { useAppData } from '../context/AppContext';
import { useClients } from '../hooks/useClients';
import { useEmployees } from '../hooks/useEmployees';
import { submitAudit } from '../api/audits';
import { fetchMatchingSop, downloadSopUrl } from '../api/sops';
import { formatDate, todayIso } from '../utils/formatters';
import { AUDIT_FILE_TYPES, validateAuditForm, validateFiles } from '../utils/validation';

function SopPanel({ loading, sop, noMatch }) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-500" />
        Looking up matching SOP…
      </div>
    );
  }
  if (noMatch) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
        <span className="font-medium">No active SOP found</span> for this client and category.
        Upload one in the SOP Library before submitting an audit.
      </div>
    );
  }
  if (sop) {
    return (
      <div className="flex items-start justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-blue-500">Matched SOP</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-blue-900">{sop.name}</p>
          <p className="mt-0.5 text-xs text-blue-600">
            {sop.sop_id} · v{sop.version} · {sop.file_type.toUpperCase()}
          </p>
        </div>
        <a
          href={downloadSopUrl(sop.sop_id)}
          download={sop.file_name}
          className="shrink-0 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 shadow-xs transition hover:bg-blue-50"
        >
          Download
        </a>
      </div>
    );
  }
  return null;
}

export default function NewAudit() {
  const navigate = useNavigate();
  const { workCategories, administrator } = useAppData();
  const { clients, loading: clientsLoading, error: clientsError } = useClients();

  const [clientId, setClientId]     = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [category, setCategory]     = useState('');
  const [files, setFiles]           = useState([]);
  const [errors, setErrors]         = useState({});
  const [submitted, setSubmitted]   = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { employees, loading: empLoading } = useEmployees(clientId || null);
  const [matchedSop, setMatchedSop]   = useState(null);
  const [sopLoading, setSopLoading]   = useState(false);
  const [sopNoMatch, setSopNoMatch]   = useState(false);

  useEffect(() => {
    if (!clientId || !category) {
      setMatchedSop(null);
      setSopNoMatch(false);
      setSopLoading(false);
      return;
    }
    let active = true;
    setSopLoading(true);
    setSopNoMatch(false);
    setMatchedSop(null);

    fetchMatchingSop(clientId, category)
      .then((sop) => {
        if (!active) return;
        setMatchedSop(sop ?? null);
        setSopNoMatch(!sop);
      })
      .catch(() => {
        if (!active) return;
        setMatchedSop(null);
        setSopNoMatch(true);
      })
      .finally(() => { if (active) setSopLoading(false); });

    return () => { active = false; };
  }, [clientId, category]);

  const handleClientChange = (e) => {
    setClientId(e.target.value);
    setEmployeeId('');
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || submitted) return;

    const fileErrors = validateFiles(files, AUDIT_FILE_TYPES);
    const formErrors = validateAuditForm({ clientId, employeeId, category, files });
    if (fileErrors.length) formErrors.files = fileErrors.join(' ');
    if (!matchedSop) formErrors.sop = 'No active SOP found. Upload one in the SOP Library first.';

    setErrors(formErrors);
    if (Object.keys(formErrors).length) return;

    setSubmitting(true);
    try {
      const audit = await submitAudit({
        clientId:      Number(clientId),
        employeeId:    Number(employeeId),
        category,
        sopDocumentId: matchedSop.id,
        fileNames:     files.map((f) => f.name),
        reviewer:      administrator?.name ?? '',
      });
      setSubmitted(audit.audit_id);
      navigate('/history');
    } catch (err) {
      setErrors({ submit: err.message });
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New QC Audit"
        description="Submit work files for quality review against the selected client SOP."
      />

      <form onSubmit={handleSubmit}>
        <Panel>
          <PanelHeader
            title="Audit intake"
            description="All fields are required before the audit can enter the QC queue."
          />
          <div className="space-y-5 px-6 py-6">

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Client" error={errors.clientId}>
                {clientsError ? (
                  <p className="mt-1.5 text-sm text-rose-600">{clientsError}</p>
                ) : (
                  <Select value={clientId} onChange={handleClientChange} disabled={clientsLoading}>
                    <option value="">{clientsLoading ? 'Loading clients…' : 'Select client'}</option>
                    {clients.map((c) => (
                      <option key={c.id} value={String(c.id)}>{c.name}</option>
                    ))}
                  </Select>
                )}
              </Field>

              <Field label="Employee / VA" error={errors.employeeId}>
                <Select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  disabled={!clientId || empLoading}
                >
                  <option value="">
                    {!clientId ? 'Select a client first' : empLoading ? 'Loading…' : 'Select employee'}
                  </option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={String(emp.id)}>{emp.name}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Work category" error={errors.category}>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Select category</option>
                {workCategories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </Select>
            </Field>

            {clientId && category && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-slate-700">SOP reference</p>
                <SopPanel loading={sopLoading} sop={matchedSop} noMatch={sopNoMatch} />
                {errors.sop && !sopLoading && (
                  <p className="text-xs font-medium text-rose-600">{errors.sop}</p>
                )}
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-slate-700">Audit date</p>
              <p className="mt-1.5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                {formatDate(todayIso())}
                <span className="font-normal text-slate-400">· assigned automatically</span>
              </p>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Work files</p>
              <FileUploader
                files={files}
                onChange={setFiles}
                accept=".csv,.xlsx,.xls,.pdf"
                hint="CSV, XLSX or PDF · max 10 MB per file"
                error={errors.files}
              />
            </div>

            {errors.submit && <p className="text-sm text-rose-600">{errors.submit}</p>}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <PrimaryButton type="submit" disabled={submitting || !!submitted || sopLoading}>
                {submitting ? 'Submitting…' : 'Submit Audit'}
              </PrimaryButton>
            </div>
          </div>
        </Panel>
      </form>
    </div>
  );
}
