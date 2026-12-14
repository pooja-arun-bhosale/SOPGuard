export function auditSummary(audits) {
  let passed = 0, failed = 0, pending = 0, scoreSum = 0, scoreCount = 0;

  for (const a of audits) {
    if (a.status === 'Passed')         passed++;
    else if (a.status === 'Failed')    failed++;
    else if (a.status === 'Pending Review') pending++;

    if (typeof a.score === 'number') {
      scoreSum += a.score;
      scoreCount++;
    }
  }

  const total = audits.length;
  const rate  = (n) => (total ? Math.round((n / total) * 100) : 0);

  return {
    total,
    passed,
    failed,
    pending,
    average:  scoreCount > 0 ? Math.round(scoreSum / scoreCount) : null,
    passRate: rate(passed),
    failRate: rate(failed),
  };
}

// Groups audits by a string key and returns per-group counts — single pass.
export function groupByName(audits, getKey) {
  const groups = new Map();

  for (const a of audits) {
    const key = getKey(a);
    if (!groups.has(key)) {
      groups.set(key, { name: key, passed: 0, failed: 0, pending: 0 });
    }
    const g = groups.get(key);
    if (a.status === 'Passed')              g.passed++;
    else if (a.status === 'Failed')         g.failed++;
    else if (a.status === 'Pending Review') g.pending++;
  }

  return Array.from(groups.values()).map((g) => ({
    ...g,
    audits: g.passed + g.failed + g.pending,
  }));
}

// Returns monthly audit counts for the volume trend chart — single pass.
export function monthlyAuditTrend(audits) {
  const groups = new Map();

  for (const a of audits) {
    const d   = new Date(`${a.audit_date}T00:00:00`);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (!groups.has(key)) {
      groups.set(key, {
        sort:  d.getTime(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        count: 0,
      });
    }
    groups.get(key).count++;
  }

  return Array.from(groups.values())
    .sort((a, b) => a.sort - b.sort)
    .map(({ month, count }) => ({ month, count }));
}
