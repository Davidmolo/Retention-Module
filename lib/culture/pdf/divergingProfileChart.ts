import type PDFDocument from "pdfkit";
import type { TraitScores } from "../types";
import { textBaselineCenteredInBox } from "./pdfTextMetrics";
import { chartX, LAYOUT, METRICS_PILL_TOP } from "./reportLayout";
import { TRAIT_NAMES, redesignCopy } from "./reportRedesignCopy";

const PRIMARY = ["A", "B", "C", "D"] as const;
const SECONDARY = ["L", "I"] as const;

const COLORS = {
  above: "#1f7a6b",
  below: "#b9c6cc",
  logic: "#5b6fb5",
  ingenuity: "#8a6fb0",
  centerLine: "#e0a526",
  trackFill: "#f3f6f8",
  trackStroke: "#dfe6ec",
  grid: "#edf0f3",
  capStroke: "#1d2a33",
  sectionStroke: "#e3e9ef",
  text: "#111827",
  muted: "#6b7280",
};

function drawCap(doc: InstanceType<typeof PDFDocument>, cx: number, cy: number, r = 4) {
  doc.circle(cx, cy, r).fill("#ffffff");
  doc.circle(cx, cy, r).lineWidth(1.25).strokeColor(COLORS.capStroke).stroke();
}

function drawScoreLabel(
  doc: InstanceType<typeof PDFDocument>,
  score: number,
  capX: number,
  midY: number,
  toRight: boolean,
) {
  doc.fontSize(7.2).font("Helvetica-Bold").fillColor(COLORS.text);
  const t = String(score);
  const x = toRight ? capX + 6 : capX - doc.widthOfString(t) - 6;
  doc.text(t, x, midY - 3, { lineBreak: false });
}

function drawAbcdRow(
  doc: InstanceType<typeof PDFDocument>,
  axis: (typeof PRIMARY)[number],
  score: number,
  arrow: number,
  y: number,
) {
  const midY = y + LAYOUT.chartRowH / 2;
  const cx = chartX(arrow);
  const sx = chartX(score);
  const barY = midY - 4;
  const barH = 8;
  const left = LAYOUT.chartLeft;
  const width = LAYOUT.chartWidth;

  doc.fontSize(7.5).font("Helvetica-Bold").fillColor(COLORS.text);
  doc.text(axis, LAYOUT.labelX, midY - 4, { width: 10, lineBreak: false });
  doc.font("Helvetica").fontSize(7.5).fillColor(COLORS.text);
  doc.text(TRAIT_NAMES[axis], LAYOUT.labelX + 12, midY - 4, { width: LAYOUT.labelWidth - 12, lineBreak: false });

  doc.roundedRect(left, barY, width, barH, barH / 2).fill(COLORS.trackFill);
  doc.roundedRect(left, barY, width, barH, barH / 2).lineWidth(0.75).strokeColor(COLORS.trackStroke).stroke();

  if (Math.abs(score - arrow) > 0.05) {
    const x0 = Math.min(cx, sx);
    const w = Math.max(Math.abs(sx - cx), 1);
    const color = score >= arrow ? COLORS.above : COLORS.below;
    doc.roundedRect(x0, barY, w, barH, barH / 2).fill(color);
  }

  drawCap(doc, sx, midY);
  drawScoreLabel(doc, score, sx, midY, score >= arrow);
}

function drawLiRow(
  doc: InstanceType<typeof PDFDocument>,
  axis: (typeof SECONDARY)[number],
  score: number,
  y: number,
) {
  const midY = y + LAYOUT.chartRowH / 2;
  const sx = chartX(score);
  const barY = midY - 2.5;
  const barH = 5;
  const left = LAYOUT.chartLeft;
  const color = axis === "L" ? COLORS.logic : COLORS.ingenuity;

  doc.fontSize(7.4).font("Helvetica-Bold").fillColor(COLORS.text);
  doc.text(axis, LAYOUT.labelX + 18, midY - 4, { lineBreak: false });
  doc.font("Helvetica").fontSize(7.4).fillColor(COLORS.text);
  doc.text(TRAIT_NAMES[axis], LAYOUT.labelX + 28, midY - 4, { lineBreak: false });

  const w = Math.max(sx - left, 1);
  doc.roundedRect(left, barY, w, barH, 2).fill(color);
  drawCap(doc, sx, midY, 3.5);
  drawScoreLabel(doc, score, sx, midY, true);
}

function drawVerticalGrid(doc: InstanceType<typeof PDFDocument>, y0: number, y1: number) {
  doc.save();
  doc.strokeColor(COLORS.grid).lineWidth(0.5);
  for (let t = 0; t <= 10; t++) {
    doc.moveTo(chartX(t), y0).lineTo(chartX(t), y1).stroke();
  }
  doc.restore();
}

function drawCenterLine(doc: InstanceType<typeof PDFDocument>, arrow: number, y0: number, y1: number) {
  const x = chartX(arrow);
  doc.save();
  doc.strokeColor(COLORS.centerLine).lineWidth(1.25).dash(4, { space: 3 });
  doc.moveTo(x, y0).lineTo(x, y1).stroke();
  doc.undash();
  doc.restore();
}

function drawScale(doc: InstanceType<typeof PDFDocument>, y: number) {
  doc.fontSize(6).fillColor(COLORS.muted).font("Helvetica");
  for (let t = 0; t <= 10; t++) {
    doc.text(String(t), chartX(t) - 4, y, { width: 10, align: "center", lineBreak: false });
  }
}

type PatternPillOverlay = { x: number; y: number; w: number; text: string };

const PATTERN_PILL_H = 18;
const PATTERN_PILL_PAD_X = 12;

function measurePatternPill(doc: InstanceType<typeof PDFDocument>, label: string) {
  const text = label.trim() || "—";
  doc.fontSize(8.6).font("Helvetica-Bold");
  return { text, w: doc.widthOfString(text) + PATTERN_PILL_PAD_X * 2 };
}

/** Background only — label painted later so PDFKit fill() clip does not hide glyphs. */
function drawPatternPillBackground(doc: InstanceType<typeof PDFDocument>, x: number, y: number, w: number) {
  doc.save();
  doc.fillColor("#eef2f5").roundedRect(x, y, w, PATTERN_PILL_H, PATTERN_PILL_H / 2).fill();
  doc.strokeColor("#dfe6ec").lineWidth(0.75).roundedRect(x, y, w, PATTERN_PILL_H, PATTERN_PILL_H / 2).stroke();
  doc.restore();
}

function drawPatternPillLabel(doc: InstanceType<typeof PDFDocument>, pill: PatternPillOverlay) {
  doc.save();
  doc.fontSize(8.6).font("Helvetica-Bold").fillColor(COLORS.text);
  const textY = textBaselineCenteredInBox(doc, pill.text, pill.y, PATTERN_PILL_H, pill.w);
  doc.text(pill.text, pill.x, textY, { width: pill.w, align: "center" });
  doc.restore();
}

/** Persuader pill + “ENERGY UNITS 34” on one line + Profile Center (Mantas v2). */
function drawMetricsBand(
  doc: InstanceType<typeof PDFDocument>,
  opts: {
    patternLabel: string | null;
    eu: number;
    arrow: number;
    innerX: number;
    innerW: number;
    bandTop: number;
  },
): { bottom: number; pill: PatternPillOverlay | null } {
  const { patternLabel, eu, arrow, innerX, innerW, bandTop } = opts;
  let pill: PatternPillOverlay | null = null;
  const rightEdge = innerX + innerW;
  const euStr = String(eu);
  const euLabel = redesignCopy.energyUnits;

  const euNumSize = 15;
  const euLabelSize = 7.9;
  doc.fontSize(euLabelSize).font("Helvetica-Bold").fillColor(COLORS.muted);
  const labelW = doc.widthOfString(euLabel);
  doc.fontSize(euNumSize).font("Helvetica-Bold").fillColor(COLORS.text);
  const numW = doc.widthOfString(euStr);
  const row1Left = rightEdge - labelW - 8 - numW;
  const numBaselineY = bandTop;

  doc.fontSize(euLabelSize).font("Helvetica-Bold").fillColor(COLORS.muted);
  doc.text(euLabel, row1Left, numBaselineY + 5, { lineBreak: false });
  doc.fontSize(euNumSize).font("Helvetica-Bold").fillColor(COLORS.text);
  doc.text(euStr, row1Left + labelW + 8, numBaselineY, { lineBreak: false });

  const row2Y = bandTop + 24;
  const dashW = 12;
  doc.fontSize(7.9).font("Helvetica").fillColor(COLORS.muted);
  const pcText = `${redesignCopy.profileCenter} ${arrow.toFixed(2)}`;
  const pcTextW = doc.widthOfString(pcText);
  const row2W = dashW + 5 + pcTextW;
  const row2Left = rightEdge - row2W;
  doc.strokeColor(COLORS.centerLine).lineWidth(1.25).dash(4, { space: 3 }).moveTo(row2Left, row2Y + 4).lineTo(row2Left + dashW, row2Y + 4).stroke();
  doc.undash();
  doc.text(pcText, row2Left + dashW + 5, row2Y, { lineBreak: false });

  if (patternLabel?.trim()) {
    const pillY = bandTop + METRICS_PILL_TOP;
    const { text, w: pw } = measurePatternPill(doc, patternLabel);
    let pillX = innerX + 328;
    if (pillX + pw > row1Left - 10) {
      pillX = row1Left - pw - 12;
    }
    pillX = Math.max(innerX, pillX);
    drawPatternPillBackground(doc, pillX, pillY, pw);
    pill = { x: pillX, y: pillY, w: pw, text };
  }

  return { bottom: bandTop + 38, pill };
}

function drawSectionHeader(
  doc: InstanceType<typeof PDFDocument>,
  opts: {
    title: string;
    subtitle: string;
    patternLabel: string | null;
    eu: number;
    arrow: number;
    innerX: number;
    innerW: number;
    top: number;
  },
): { bottom: number; pill: PatternPillOverlay | null } {
  const { title, subtitle, patternLabel, eu, arrow, innerX, innerW, top } = opts;

  doc.fontSize(12).font("Helvetica-Bold").fillColor(COLORS.text).text(title, innerX, top, { lineBreak: false });
  doc.fontSize(8.6).font("Helvetica").fillColor(COLORS.muted).text(subtitle, innerX, top + 17, {
    width: innerW * 0.5,
    lineBreak: false,
  });

  const bandTop = top + 4;
  return drawMetricsBand(doc, { patternLabel, eu, arrow, innerX, innerW, bandTop });
}

export function drawLegend(doc: InstanceType<typeof PDFDocument>, y: number) {
  doc.fontSize(7.9).font("Helvetica").fillColor(COLORS.text);
  let cx = LAYOUT.margin + 18;
  const items = [
    { color: COLORS.above, label: redesignCopy.legendAbove },
    { color: COLORS.below, label: redesignCopy.legendBelow },
  ];
  for (const item of items) {
    doc.roundedRect(cx, y + 1, 12, 7, 2).fill(item.color);
    doc.text(item.label, cx + 16, y, { lineBreak: false });
    cx += 108;
  }
  const ly = y + 4;
  doc.strokeColor(COLORS.centerLine).lineWidth(1.25).dash(4, { space: 3 }).moveTo(cx, ly).lineTo(cx + 12, ly).stroke();
  doc.undash();
  doc.text(redesignCopy.legendCenter, cx + 16, y, { lineBreak: false });
}

export function drawProfileBlock(
  doc: InstanceType<typeof PDFDocument>,
  opts: {
    title: string;
    subtitle: string;
    patternLabel: string | null;
    scores: TraitScores;
    arrow: number;
    y: number;
    w: number;
  },
): number {
  const { title, subtitle, patternLabel, scores, arrow, y, w } = opts;
  const x = LAYOUT.margin;
  const boxY = y;
  let cy = y + 8;

  const innerX = x + 12;
  const innerW = w - 24;
  const header = drawSectionHeader(doc, {
    title,
    subtitle,
    patternLabel,
    eu: scores.EU,
    arrow,
    innerX,
    innerW,
    top: cy,
  });
  cy = header.bottom;
  drawScale(doc, cy);
  cy += 12;

  const abcdTop = cy;
  for (const axis of PRIMARY) {
    drawAbcdRow(doc, axis, scores[axis], arrow, cy);
    cy += LAYOUT.chartRowH;
  }
  const abcdBottom = cy - 4;
  drawVerticalGrid(doc, abcdTop - 2, abcdBottom + 6);
  drawCenterLine(doc, arrow, abcdTop - 2, abcdBottom + 6);

  cy += 8;
  drawScale(doc, cy);
  cy += 12;
  const liTop = cy;
  for (const axis of SECONDARY) {
    drawLiRow(doc, axis, scores[axis], cy);
    cy += LAYOUT.chartRowH;
  }
  drawVerticalGrid(doc, liTop - 2, cy - 4);

  const boxH = cy + 8 - boxY;
  doc.roundedRect(x, boxY, w, boxH, 10).lineWidth(1).strokeColor(COLORS.sectionStroke).stroke();
  if (header.pill) drawPatternPillLabel(doc, header.pill);

  return boxY + boxH + 4;
}