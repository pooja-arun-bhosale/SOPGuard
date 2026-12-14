import { handleResponse } from './api';

const BASE = '/api/sops';

export async function getSops() {
  const res = await fetch(BASE);
  await handleResponse(res);
  return res.json();
}

export async function uploadSop({ clientId, name, category, version, file }) {
  const form = new FormData();
  form.append('client_id', clientId);
  form.append('name', name);
  form.append('category', category);
  form.append('version', version || '1.0');
  form.append('file', file);

  const res = await fetch(BASE, { method: 'POST', body: form });
  await handleResponse(res);
  return res.json();
}

export async function fetchMatchingSop(clientId, category) {
  const params = new URLSearchParams({ client_id: clientId, category });
  const res = await fetch(`${BASE}/match?${params}`);
  if (res.status === 404) return null;
  await handleResponse(res);
  return res.json();
}

export function downloadSopUrl(sopId) {
  return `${BASE}/${sopId}/download`;
}
