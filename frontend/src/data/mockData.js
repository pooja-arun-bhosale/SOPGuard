export const administrator = {
  name: 'Elena Vargas',
  title: 'QC Manager',
  email: 'elena.vargas@sopguard.com',
};

export const organization = {
  name: 'SOPGuard Quality Operations',
  legalName: 'SOPGuard QC LLC',
  industry: 'Business Process Outsourcing',
  timezone: 'America/New_York',
  address: '1840 Market Street, Suite 420, Philadelphia, PA 19103',
  website: 'https://sopguard.example',
};

export const workCategories = [
  'Patient Intake',
  'Claims Processing',
  'Order Fulfillment',
  'Customer Support',
  'Document Control',
];

export const clients = [
  { id: 'cli-001', name: 'Meridian Health Partners' },
  { id: 'cli-002', name: 'Northstar Logistics' },
  { id: 'cli-003', name: 'Apex Retail Group' },
  { id: 'cli-004', name: 'Helios Financial Services' },
];

export const employees = [
  { id: 'emp-001', name: 'Priya Nair', clientId: 'cli-001' },
  { id: 'emp-002', name: 'Luis Herrera', clientId: 'cli-002' },
  { id: 'emp-003', name: 'Omar Haddad', clientId: 'cli-003' },
  { id: 'emp-004', name: 'Aisha Rahman', clientId: 'cli-004' },
];

export const audits = [
  {
    id: 'AUD-2026-0048',
    date: '2026-12-09',
    clientId: 'cli-004',
    employeeId: 'emp-004',
    category: 'Document Control',
    score: 71,
    status: 'Failed',
    files: ['kyc-pack-48.pdf'],
    reviewer: 'Elena Vargas',
    summary: 'Two identity documents were filed under the incorrect client folder and were missing version stamps.',
  },
  {
    id: 'AUD-2026-0047',
    date: '2026-11-27',
    clientId: 'cli-003',
    employeeId: 'emp-003',
    category: 'Customer Support',
    score: null,
    status: 'Pending Review',
    files: ['tickets-export.csv', 'macros-used.pdf'],
    reviewer: 'Elena Vargas',
    summary: 'Awaiting QC review of response templates against the Apex Retail support SOP.',
  },
  {
    id: 'AUD-2026-0046',
    date: '2026-11-18',
    clientId: 'cli-002',
    employeeId: 'emp-002',
    category: 'Order Fulfillment',
    score: 88,
    status: 'Passed',
    files: ['fulfillment-log-1118.xlsx'],
    reviewer: 'Elena Vargas',
    summary: 'Shipment timestamps and carrier codes aligned with the Northstar SOP. Exception handling was documented.',
  },
  {
    id: 'AUD-2026-0045',
    date: '2026-10-22',
    clientId: 'cli-001',
    employeeId: 'emp-001',
    category: 'Claims Processing',
    score: 64,
    status: 'Failed',
    files: ['claims-week43.csv'],
    reviewer: 'Elena Vargas',
    summary: 'ICD codes were omitted on 8 of 40 sampled claims. The SOP requires dual-field validation before submit.',
  },
  {
    id: 'AUD-2026-0044',
    date: '2026-10-16',
    clientId: 'cli-001',
    employeeId: 'emp-001',
    category: 'Patient Intake',
    score: 94,
    status: 'Passed',
    files: ['intake-batch-1016.csv', 'notes-summary.pdf'],
    reviewer: 'Elena Vargas',
    summary: 'Intake fields matched the required SOP data elements. One secondary phone number used a nonstandard format.',
  },
];

export const sopDocuments = [
  {
    id: 'SOP-001',
    name: 'Patient Intake Verification SOP',
    clientId: 'cli-001',
    category: 'Patient Intake',
    version: '3.2',
    fileName: 'meridian-patient-intake-v3.2.pdf',
    uploadedOn: '2026-09-02',
    status: 'Active',
  },
  {
    id: 'SOP-002',
    name: 'Medical Claims Coding Checklist',
    clientId: 'cli-001',
    category: 'Claims Processing',
    version: '2.0',
    fileName: 'meridian-claims-coding-v2.docx',
    uploadedOn: '2026-09-18',
    status: 'Active',
  },
  {
    id: 'SOP-003',
    name: 'Warehouse Fulfillment Playbook',
    clientId: 'cli-002',
    category: 'Order Fulfillment',
    version: '4.1',
    fileName: 'northstar-fulfillment-v4.1.pdf',
    uploadedOn: '2026-08-30',
    status: 'Active',
  },
  {
    id: 'SOP-004',
    name: 'Retail Support Response SOP',
    clientId: 'cli-003',
    category: 'Customer Support',
    version: '5.0',
    fileName: 'apex-support-response-v5.pdf',
    uploadedOn: '2026-10-14',
    status: 'Active',
  },
  {
    id: 'SOP-005',
    name: 'KYC Document Control SOP',
    clientId: 'cli-004',
    category: 'Document Control',
    version: '1.1',
    fileName: 'helios-kyc-control-v1.1.docx',
    uploadedOn: '2026-07-12',
    status: 'Archived',
  },
];
