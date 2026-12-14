import { handleResponse } from './api';

export async function getAudits() {
  const res = await fetch('/api/audits');
  await handleResponse(res);
  return res.json();
}

export async function submitAudit({ clientId, employeeId, category, sopDocumentId, fileNames, reviewer }) {
  const res = await fetch('/api/audits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id:       Number(clientId),
      employee_id:     Number(employeeId),
      category,
      sop_document_id: sopDocumentId,
      file_names:      fileNames,
      reviewer:        reviewer ?? '',
    }),
  });
  await handleResponse(res);
  return res.json();
}
