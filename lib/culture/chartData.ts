/** Culture Index home pie: top 4 pattern types + Other (5 slices max). */
const PIE_TOP_PATTERN_COUNT = 4;

export function surveyPatternPieData(patterns: { label: string; count: number }[]) {
  if (patterns.length === 0) return [];
  const total = patterns.reduce((s, p) => s + p.count, 0);
  if (total === 0) return [];

  const sorted = [...patterns].sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, PIE_TOP_PATTERN_COUNT);
  const otherSum = sorted.slice(PIE_TOP_PATTERN_COUNT).reduce((s, p) => s + p.count, 0);
  const slices = otherSum > 0 ? [...top, { label: "Other", count: otherSum }] : top;

  return slices.map((p) => ({
    name: p.label,
    value: p.count,
    /** Share of total surveys (0–100). Not named `percent` — Recharts Pie label uses that key. */
    sharePercent: (p.count / total) * 100,
  }));
}