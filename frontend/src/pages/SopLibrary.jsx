import { useMemo, useState } from 'react';
import DataTable from '../components/DataTable';
import FileUploader from '../components/FileUploader';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import {
  Field,
  FilterBar,
  Notice,
  Panel,
  PanelHeader,
  PrimaryButton,
  SearchField,
  SectionTitle,
  Select,
  TextInput,
} from '../components/ui';
import { SOP_STATUSES } from '../constants';
import { useAppData } from '../context/AppContext';
import { formatDate } from '../utils/formatters';
import { getClientName } from '../utils/lookups';
import { SOP_FILE_TYPES, validateFiles, validateSopForm } from '../utils/validation';

export default function SopLibrary() {
  const { clients, workCategories, sopDocuments, addSop, updateSopStatus } = useAppData();
  const [query, setQuery] = useState('');
  const [filterClientId, setFilterClientId] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [clientId, setClientId] = useState('');
  const [category, setCategory] = useState('');
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return sopDocuments
      .map((doc) => ({ ...doc, clientName: getClientName(clients, doc.clientId) }))
      .filter((doc) => {
        const matchesQuery = `${doc.id} ${doc.name} ${doc.clientName} ${doc.fileName}`
          .toLowerCase()
          .includes(term);
        const matchesClient = !filterClientId || doc.clientId === filterClientId;
        const matchesCategory = !filterCategory || doc.category === filterCategory;
        const matchesStatus = !filterStatus || doc.status === filterStatus;
        return matchesQuery && matchesClient && matchesCategory && matchesStatus;
      });
  }, [clients, filterCategory, filterClientId, filterStatus, query, sopDocuments]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const fileErrors = validateFiles(files, SOP_FILE_TYPES);
    const formErrors = validateSopForm({ clientId, category, name, files });
    if (fileErrors.length) formErrors.files = fileErrors.join(' ');
    setErrors(formErrors);
    if (Object.keys(formErrors).length) return;

    const document = addSop({
      name: name.trim(),
      clientId,
      category,
      version: version.trim() || '1.0',
      fileName: files[0].name,
    });
    setNotice(`${document.id} uploaded and marked Active.`);
    setClientId('');
    setCategory('');
    setName('');
    setVersion('');
    setFiles([]);
    setErrors({});
  };

  const columns = [
    {
      key: 'id',
      header: 'SOP ID',
      render: (row) => <span className="font-mono text-[13px] font-medium text-slate-900">{row.id}</span>,
    },
    { key: 'name', header: 'Document', className: 'font-medium text-slate-900' },
    { key: 'clientName', header: 'Client' },
    { key: 'category', header: 'Category' },
    { key: 'version', header: 'Version', render: (row) => <span className="tabular-nums">v{row.version}</span> },
    { key: 'uploadedOn', header: 'Uploaded', render: (row) => formatDate(row.uploadedOn) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          className="text-sm font-medium text-blue-700 transition hover:text-blue-900 hover:underline"
          onClick={(event) => {
            event.stopPropagation();
            updateSopStatus(row.id, row.status === 'Active' ? 'Archived' : 'Active');
          }}
        >
          {row.status === 'Active' ? 'Archive' : 'Restore'}
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="SOP Library"
        description="Upload and manage client-specific operating procedures used for QC evaluation."
      />

      <form onSubmit={handleSubmit} className="mb-6">
        <Panel>
          <PanelHeader
            title="Upload a SOP document"
            description="New documents are versioned and activated immediately."
          />
          <div className="grid gap-4 px-6 py-6 lg:grid-cols-2">
            <Field label="Client" error={errors.clientId}>
              <Select value={clientId} onChange={(event) => setClientId(event.target.value)}>
                <option value="">Select client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category" error={errors.category}>
              <Select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">Select category</option>
                {workCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Document name" error={errors.name}>
              <TextInput
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Patient Intake Verification SOP"
              />
            </Field>
            <Field label="Version" hint="(optional)">
              <TextInput
                value={version}
                onChange={(event) => setVersion(event.target.value)}
                placeholder="e.g. 1.0"
              />
            </Field>
            <div className="lg:col-span-2">
              <p className="mb-2 text-sm font-medium text-slate-700">SOP document</p>
              <FileUploader
                files={files}
                onChange={setFiles}
                accept=".pdf,.docx,.doc"
                multiple={false}
                hint="PDF or DOCX · max 10 MB"
                error={errors.files}
              />
            </div>
            {notice ? <div className="lg:col-span-2"><Notice>{notice}</Notice></div> : null}
            <div className="flex justify-end lg:col-span-2">
              <PrimaryButton type="submit">Upload SOP</PrimaryButton>
            </div>
          </div>
        </Panel>
      </form>

      <SectionTitle>SOP documents</SectionTitle>

      <FilterBar>
        <SearchField
          label="Search library"
          placeholder="Search by name, client or file"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Field label="Client">
          <Select value={filterClientId} onChange={(event) => setFilterClientId(event.target.value)}>
            <option value="">All clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category">
          <Select value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)}>
            <option value="">All categories</option>
            {workCategories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)}>
            <option value="">All statuses</option>
            {SOP_STATUSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </Field>
      </FilterBar>

      <DataTable columns={columns} rows={rows} emptyMessage="No SOP documents match this search." />
    </div>
  );
}
