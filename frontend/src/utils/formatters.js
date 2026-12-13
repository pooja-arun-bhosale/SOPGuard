export function formatDate(isoDate) {
  if (!isoDate) return '—';
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function nextAuditId(audits) {
  const numbers = audits.map((a) => {
    const m = a.id.match(/AUD-\d{4}-(\d+)/);
    return m ? Number(m[1]) : 0;
  });
  return `AUD-${new Date().getFullYear()}-${String(Math.max(0, ...numbers) + 1).padStart(4, '0')}`;
}

export function nextSopId(documents) {
  const numbers = documents.map((d) => {
    const m = d.id.match(/SOP-(\d+)/);
    return m ? Number(m[1]) : 0;
  });
  return `SOP-${String(Math.max(0, ...numbers) + 1).padStart(3, '0')}`;
}
