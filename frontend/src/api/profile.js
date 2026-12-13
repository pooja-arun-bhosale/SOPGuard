const BASE = '/api/profile';

export async function getProfile() {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error('Failed to load profile.');
  return res.json();
}

export async function updateProfile(data) {
  const res = await fetch(BASE, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}));
    const message = Array.isArray(detail)
      ? detail.map((e) => e.msg).join(' ')
      : typeof detail === 'string' ? detail : 'Failed to save profile.';
    throw new Error(message);
  }
  return res.json();
}
