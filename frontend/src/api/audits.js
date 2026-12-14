import { handleResponse } from './api';

export async function getAudits() {
  const res = await fetch('/api/audits');
  await handleResponse(res);
  return res.json();
}

export async function submitAudit({ clientId, employeeId, category, sopDocumentId, files, reviewer }) {
  const form = new FormData();
  form.append('client_id',       String(clientId));
  form.append('employee_id',     String(employeeId));
  form.append('category',        category);
  form.append('sop_document_id', String(sopDocumentId));
  form.append('reviewer',        reviewer ?? '');

  for (const file of files) {
    form.append('files', file, file.name);
  }

  const res = await fetch('/api/audits', { method: 'POST', body: form });
  await handleResponse(res);
  return res.json();
}

export function downloadAuditFilesUrl(auditId) {
  return `/api/audits/${auditId}/download`;
}
