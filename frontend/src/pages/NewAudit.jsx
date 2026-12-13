import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FileUploader from '../components/FileUploader';
import PageHeader from '../components/PageHeader';
import { Field, Notice, Panel, PanelHeader, PrimaryButton, Select } from '../components/ui';
import { useAppData } from '../context/AppContext';
import { useClients } from '../hooks/useClients';
import { formatDate, todayIso } from '../utils/formatters';
import { employeesForClient } from '../utils/lookups';
import { AUDIT_FILE_TYPES, validateAuditForm, validateFiles } from '../utils/validation';

export default function NewAudit() {
  const navigate = useNavigate();
  const { employees, workCategories, addAudit } = useAppData();
  const { clients, loading: clientsLoading, error: clientsError } = useClients();

  const [clientId, setClientId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [category, setCategory] = useState('');
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);

  const availableEmployees = useMemo(
    () => employeesForClient(employees, clientId),
    [clientId, employees],
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const fileErrors = validateFiles(files, AUDIT_FILE_TYPES);
    const formErrors = validateAuditForm({ clientId, employeeId, category, files });
    if (fileErrors.length) formErrors.files = fileErrors.join(' ');
    setErrors(formErrors);
    if (Object.keys(formErrors).length) return;

    const audit = addAudit({
      clientId,
      employeeId,
      category,
      files: files.map((f) => f.name),
    });
    setSubmitted(audit.id);
  };

  useEffect(() => {
    if (!submitted) return undefined;
    const timer = setTimeout(() => navigate('/history'), 1100);
    return () => clearTimeout(timer);
  }, [navigate, submitted]);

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
                  <Select
                    value={clientId}
                    onChange={(e) => { setClientId(e.target.value); setEmployeeId(''); }}
                    disabled={clientsLoading}
                  >
                    <option value="">
                      {clientsLoading ? 'Loading clients…' : 'Select client'}
                    </option>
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
                  disabled={!clientId}
                >
                  <option value="">
                    {clientId ? 'Select employee' : 'Select a client first'}
                  </option>
                  {availableEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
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

            {submitted ? <Notice>Audit {submitted} submitted for review.</Notice> : null}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <PrimaryButton type="submit">Submit Audit</PrimaryButton>
            </div>
          </div>
        </Panel>
      </form>
    </div>
  );
}
