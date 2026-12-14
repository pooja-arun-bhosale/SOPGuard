export async function getEmployees(clientId = null) {
  const url = clientId ? `/api/employees?client_id=${clientId}` : '/api/employees';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load employees (${res.status})`);
  return res.json();
}
