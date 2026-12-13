function averageScore(audits) {
  const scored = audits.filter((a) => typeof a.score === 'number');
  if (!scored.length) return 0;
  return Math.round(scored.reduce((sum, a) => sum + a.score, 0) / scored.length);
}

export function auditSummary(audits) {
  const total = audits.length;
  const passed = audits.filter((a) => a.status === 'Passed').length;
  const failed = audits.filter((a) => a.status === 'Failed').length;
  const pending = audits.filter((a) => a.status === 'Pending Review').length;
  const rate = (n) => (total ? Math.round((n / total) * 100) : 0);
  return { total, passed, failed, pending, average: averageScore(audits), passRate: rate(passed), failRate: rate(failed) };
}

export function monthlyScoreTrend(audits) {
  const groups = new Map();
  audits.forEach((a) => {
    if (typeof a.score !== 'number') return;
    const d = new Date(`${a.date}T00:00:00`);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (!groups.has(key)) {
      groups.set(key, { sort: d.getTime(), month: d.toLocaleDateString('en-US', { month: 'short' }), scores: [] });
    }
    groups.get(key).scores.push(a.score);
  });
  return Array.from(groups.values())
    .sort((a, b) => a.sort - b.sort)
    .map((g) => ({ month: g.month, score: Math.round(g.scores.reduce((s, v) => s + v, 0) / g.scores.length) }));
}

export function scoreDistribution(audits) {
  return [
    { range: '90–100', count: audits.filter((a) => a.score >= 90).length },
    { range: '80–89',  count: audits.filter((a) => a.score >= 80 && a.score < 90).length },
    { range: '70–79',  count: audits.filter((a) => a.score >= 70 && a.score < 80).length },
    { range: 'Below 70', count: audits.filter((a) => typeof a.score === 'number' && a.score < 70).length },
  ];
}

export function groupScores(items, getKey, getName) {
  const groups = new Map();
  items.forEach((item) => {
    const key = getKey(item);
    if (!groups.has(key)) {
      groups.set(key, { id: key, name: getName(key), scores: [], passed: 0, failed: 0, pending: 0 });
    }
    const g = groups.get(key);
    if (typeof item.score === 'number') g.scores.push(item.score);
    if (item.status === 'Passed') g.passed += 1;
    if (item.status === 'Failed') g.failed += 1;
    if (item.status === 'Pending Review') g.pending += 1;
  });
  return Array.from(groups.values()).map((g) => ({
    ...g,
    audits: g.passed + g.failed + g.pending,
    avgScore: g.scores.length ? Math.round(g.scores.reduce((s, v) => s + v, 0) / g.scores.length) : 0,
  }));
}
