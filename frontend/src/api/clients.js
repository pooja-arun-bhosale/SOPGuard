export async function getClients() {
  const res = await fetch('/api/clients');
  if (!res.ok) throw new Error('Failed to load clients.');
  return res.json();
}
