export function auditSummary(audits) {
  const total   = audits.length;
  const passed  = audits.filter((a) => a.status === 'Passed').length;
  const failed  = audits.filter((a) => a.status === 'Failed').length;
  const pending = audits.filter((a) => a.status === 'Pending Review').length;
  const rate    = (n) => (total ? Math.round((n / total) * 100) : 0);
  return { total, passed, failed, pending, passRate: rate(passed), failRate: rate(failed) };
}

// Groups audits by a string key and returns per-group counts.
export function groupByName(audits, getKey) {
  const groups = new Map();
  audits.forEach((a) => {
    const key = getKey(a);
    if (!groups.has(key)) {
      groups.set(key, { name: key, passed: 0, failed: 0, pending: 0 });
    }
    const g = groups.get(key);
    if (a.status === 'Passed')         g.passed  += 1;
    if (a.status === 'Failed')         g.failed  += 1;
    if (a.status === 'Pending Review') g.pending += 1;
  });
  return Array.from(groups.values()).map((g) => ({
    ...g,
    audits: g.passed + g.failed + g.pending,
  }));
}

// Returns monthly audit counts (not scores) for the trend chart.
export function monthlyAuditTrend(audits) {
  const groups = new Map();
  audits.forEach((a) => {
    const d   = new Date(`${a.audit_date}T00:00:00`);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (!groups.has(key)) {
      groups.set(key, { sort: d.getTime(), month: d.toLocaleDateString('en-US', { month: 'short' }), count: 0 });
    }
    groups.get(key).count += 1;
  });
  return Array.from(groups.values())
    .sort((a, b) => a.sort - b.sort)
    .map((g) => ({ month: g.month, count: g.count }));
}
