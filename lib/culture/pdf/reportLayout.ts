/** Geometry from Mantas v2 report (Letter 612×792). */
export const LAYOUT = {
  margin: 50,
  pageW: 612,
  contentW: 512,
  metaBoxH: 76,
  metaPad: 6,
  metaCellInset: 4,
  metaLabelToValue: 9,
  metaLabelSizes: [6.4, 8.2] as const,
  chartLeft: 199,
  chartWidth: 280,
  labelX: 68,
  labelWidth: 118,
  chartRowH: 23,
  footerY: 757,
} as const;

/** Page 1 only — full brand + rule, then candidate name (no overlap). */
export const PAGE1 = {
  brandY: 18,
  headerRuleY: 53,
  nameY: 68,
  sublineY: 91,
  metaTop: 112,
  legendGap: 10,
  chartGap: 10,
  patternBadgeX: 446,
  patternBadgeY: 61,
  patternBadgeW: 116,
  patternBadgeH: 42,
} as const;

export function page1LegendY(): number {
  return PAGE1.metaTop + LAYOUT.metaBoxH + PAGE1.legendGap;
}

export function chartX(score: number): number {
  return LAYOUT.chartLeft + (score / 10) * LAYOUT.chartWidth;
}

export const METRICS_PILL_TOP = 4;

/**
 * Pages 2–4 — compact header block, then body.
 */
export const RUNNING_HEADER = {
  pageTop: 18,
  nameY: 26,
  /** Company / date meta — close under name (9pt → 8pt). */
  metaY: 41,
  /** Meta line is 8pt; ink bottom below meta baseline (measured). */
  metaInkBelow: 8.1,
  /** Space below company/date line before the header rule. */
  companyPaddingBelow: 10,
  /** Visual space from header rule down to section title ink top. */
  rulePaddingBelow: 18,
  /** 14pt Helvetica-Bold: distance from PDFKit baseline Y to ink top (measured). */
  titleInkAboveBaseline: 4.9,
} as const;

export function runningHeaderRuleY(): number {
  const h = RUNNING_HEADER;
  return h.metaY + h.metaInkBelow + h.companyPaddingBelow;
}

/** PDFKit baseline Y for page title (About / Traits / Job). */
export function runningHeaderTitleBaselineY(): number {
  const h = RUNNING_HEADER;
  return runningHeaderRuleY() + h.rulePaddingBelow + h.titleInkAboveBaseline;
}

export function runningHeaderContentY(): number {
  return runningHeaderTitleBaselineY();
}