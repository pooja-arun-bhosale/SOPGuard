import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import StatusBadge, { ScorePill } from '../components/StatusBadge';
import { Field, FilterBar, SearchField, Select } from '../components/ui';
import { AUDIT_STATUSES } from '../constants';
import { useAppData, useEnrichedAudits } from '../context/AppContext';
import { formatDate } from '../utils/formatters';

export default function AuditHistory() {
  const navigate = useNavigate();
  const { clients, employees } = useAppData();
  const enriched = useEnrichedAudits();
  const [query, setQuery] = useState('');
  const [clientId, setClientId] = useState('');
  const [status, setStatus] = useState('');
  const [employeeId, setEmployeeId] = useState('');

  const filteredEmployees = clientId
    ? employees.filter((employee) => employee.clientId === clientId)
    : employees;

  const rows = enriched.filter((audit) => {
    const haystack = `${audit.id} ${audit.clientName} ${audit.employeeName}`.toLowerCase();
    const matchesQuery = haystack.includes(query.trim().toLowerCase());
    const matchesClient = !clientId || audit.clientId === clientId;
    const matchesStatus = !status || audit.status === status;
    const matchesEmployee = !employeeId || audit.employeeId === employeeId;
    return matchesQuery && matchesClient && matchesStatus && matchesEmployee;
  });

  const columns = [
    {
      key: 'id',
      header: 'Audit ID',
      render: (row) => <span className="font-mono text-[13px] font-medium text-slate-900">{row.id}</span>,
    },
    { key: 'clientName', header: 'Client', className: 'font-medium text-slate-900' },
    { key: 'employeeName', header: 'Employee' },
    { key: 'category', header: 'Category' },
    { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
    { key: 'score', header: 'Score', align: 'right', render: (row) => <ScorePill score={row.score} /> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'view',
      header: '',
      render: () => (
        <span className="flex items-center justify-end gap-0.5 text-sm font-medium text-blue-700 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          View <ChevronRight size={15} />
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Audit History"
        description="Search and filter submitted QC audits. Select a row to open the record."
      />

      <FilterBar>
        <SearchField
          label="Search"
          placeholder="Audit ID, client or employee"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Field label="Client">
          <Select
            value={clientId}
            onChange={(event) => {
              setClientId(event.target.value);
              setEmployeeId('');
            }}
          >
            <option value="">All clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {AUDIT_STATUSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </Field>
        <Field label="Employee">
          <Select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
            <option value="">All employees</option>
            {filteredEmployees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </Select>
        </Field>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={rows}
        emptyMessage="No audits match the current filters."
        onRowClick={(row) => navigate(`/history/${row.id}`)}
      />
    </div>
  );
}
