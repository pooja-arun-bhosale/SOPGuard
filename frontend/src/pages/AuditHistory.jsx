import { useMemo, useState } from 'react';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { Field, FilterBar, SearchField, Select } from '../components/ui';
import { AUDIT_STATUSES } from '../constants';
import { useAudits } from '../hooks/useAudits';
import { useClients } from '../hooks/useClients';
import { formatDate } from '../utils/formatters';

export default function AuditHistory() {
  const { audits, loading, error } = useAudits();
  const { clients } = useClients();

  const [query, setQuery]           = useState('');
  const [filterClientId, setFilterClientId] = useState('');
  const [filterStatus, setFilterStatus]     = useState('');
  const [filterEmployeeId, setFilterEmployeeId] = useState('');

  // Build the employee list for the dropdown from audits already in memory.
  // When a client is selected, scope to that client's employees only.
  const employeeOptions = useMemo(() => {
    const seen = new Map();
    audits.forEach((a) => {
      if (filterClientId && String(a.client_id) !== filterClientId) return;
      if (!seen.has(a.employee_id)) {
        seen.set(a.employee_id, a.employee_name);
      }
    });
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [audits, filterClientId]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return audits.filter((a) => {
      const haystack = `${a.audit_id} ${a.client_name} ${a.employee_name}`.toLowerCase();
      const matchesQuery    = haystack.includes(term);
      const matchesClient   = !filterClientId   || String(a.client_id)   === filterClientId;
      const matchesStatus   = !filterStatus     || a.status              === filterStatus;
      const matchesEmployee = !filterEmployeeId || String(a.employee_id) === filterEmployeeId;
      return matchesQuery && matchesClient && matchesStatus && matchesEmployee;
    });
  }, [audits, filterClientId, filterEmployeeId, filterStatus, query]);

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
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Audit History"
        description="Search and filter submitted QC audits."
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
        />
      )}
    </div>
  );
}
