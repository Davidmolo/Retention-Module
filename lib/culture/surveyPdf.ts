import PDFDocument from "pdfkit";
import type { TraitScores } from "./types";
import type { SurveyReportMeta } from "./surveyReportMeta";
import {
  buildJobBehaviorSummaryContent,
  buildTraitsSummaryContent,
  type CiStyleSummary,
} from "./reportNarrative";
import { text } from "@/src/constants/text";

const PRIMARY = ["A", "B", "C", "D"] as const;
const SECONDARY = ["L", "I"] as const;

const DOT_COLORS = ["#991b1b", "#ca8a04", "#2563eb", "#15803d", "#6b21a8"];

const MARGIN = 48;
const FOOTER_BLOCK_H = 36;

export type SurveyPdfInput = {
  name: string;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  completedAt?: string | null;
  patternLabel?: string | null;
  jobPatternLabel?: string | null;
  traitScores?: TraitScores | null;
  jobScores?: TraitScores | null;
  traitArrow?: number | null;
  jobArrow?: number | null;
  hasResume?: boolean;
  meta: SurveyReportMeta;
  matches?: { positionTitle: string; matchPercent: number }[];
};

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "Not provided";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not provided";
  return d.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
}

function contentBottom(doc: InstanceType<typeof PDFDocument>) {
  return doc.page.height - MARGIN - FOOTER_BLOCK_H;
}

function ensureSpace(doc: InstanceType<typeof PDFDocument>, blockHeight: number) {
  if (doc.y + blockHeight > contentBottom(doc)) {
    doc.addPage();
    doc.y = MARGIN;
  }
}

function drawSurveyIdFooter(
  doc: InstanceType<typeof PDFDocument>,
  input: SurveyPdfInput,
  x: number,
  w: number,
) {
  const m = input.meta;
  const block = `${input.name || "—"}\nSurvey ID: ${m.surveyDisplayId}`;
  doc.fontSize(9).fillColor("#64748b").font("Helvetica");
  const h = doc.heightOfString(block, { width: w, align: "right", lineGap: 2 });
  const y = doc.page.height - MARGIN - h;
  doc.text(block, x, y, { width: w, align: "right", lineGap: 2 });
}

function flowParagraph(
  doc: InstanceType<typeof PDFDocument>,
  p: string,
  x: number,
  w: number,
  lineGap = 4,
) {
  const h = doc.heightOfString(p, { width: w, lineGap });
  ensureSpace(doc, h + 10);
  doc.text(p, x, doc.y, { width: w, lineGap });
  doc.moveDown(0.5);
}

/** Returns bottom Y of chart block (including EU / L / I). */
function drawCiGraph(
  doc: InstanceType<typeof PDFDocument>,
  title: string,
  scores: TraitScores,
  arrow: number | null | undefined,
  x: number,
  y: number,
  w: number,
): number {
  const chartH = 92;
  const leftGutter = 28;
  const plotX = x + leftGutter;
  const plotW = w - leftGutter - 4;

  doc.fontSize(11).fillColor("#0f172a").font("Helvetica-Bold").text(title, x, y, { width: w });
  doc.font("Helvetica");
  const top = y + 20;

  doc.fontSize(7).fillColor("#64748b");
  for (let tick = 0; tick <= 10; tick++) {
    const ty = top + chartH - (tick / 10) * chartH;
    if (tick % 2 === 0) {
      doc.text(String(tick), x, ty - 3, { width: leftGutter - 6, align: "right" });
    }
    doc.strokeColor("#e2e8f0").lineWidth(0.5).moveTo(plotX, ty).lineTo(plotX + plotW, ty).stroke();
  }

  const primaryStep = plotW / 3;
  const primaryPts: { px: number; py: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const axis = PRIMARY[i]!;
    const val = scores[axis];
    const px = plotX + i * primaryStep;
    const py = top + chartH - (val / 10) * chartH;
    primaryPts.push({ px, py });
    doc.fontSize(9).fillColor("#334155").text(axis, px - 6, top + chartH + 6, { width: 14, align: "center" });
  }

  doc.strokeColor("#1e40af").lineWidth(2);
  for (let i = 0; i < primaryPts.length; i++) {
    const p = primaryPts[i]!;
    if (i > 0) {
      const prev = primaryPts[i - 1]!;
      doc.moveTo(prev.px, prev.py).lineTo(p.px, p.py).stroke();
    }
    const fill =
      PRIMARY[i] === "A" ? "#991b1b" : PRIMARY[i] === "B" ? "#ca8a04" : PRIMARY[i] === "C" ? "#2563eb" : "#15803d";
    doc.circle(p.px, p.py, 4.5).fillAndStroke(fill, "#0f172a");
  }

  if (arrow != null && Number.isFinite(arrow)) {
    const ay = top + chartH - (arrow / 10) * chartH;
    doc.strokeColor("#c2410c").lineWidth(1.5).moveTo(plotX - 4, ay).lineTo(plotX + plotW + 4, ay).stroke();
  }

  const stripY = top + chartH + 24;
  doc.fontSize(9).fillColor("#0f172a").text(`EU = ${scores.EU}`, x, stripY, { width: w });
  const row2 = stripY + 16;
  for (let i = 0; i < SECONDARY.length; i++) {
    const axis = SECONDARY[i]!;
    const lx = x + i * 72;
    doc.fontSize(8).fillColor("#64748b").text(axis, lx, row2, { width: 20 });
    doc.fontSize(10).fillColor("#0f172a").text(String(scores[axis]), lx + 14, row2 - 1, { width: 24 });
    doc.circle(lx + 48, row2 + 5, 3.5).fillAndStroke("#7c3aed", "#5b21b6");
  }

  return row2 + 20;
}

function drawMetadataColumns(
  doc: InstanceType<typeof PDFDocument>,
  x: number,
  y: number,
  w: number,
  left: [string, string][],
  right: [string, string][],
): number {
  const colW = w / 2 - 12;
  const labelW = 76;
  let yL = y;
  let yR = y;
  for (const [label, value] of left) {
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#334155").text(label, x, yL, { width: labelW });
    doc.font("Helvetica").fillColor("#334155").text(value, x + labelW, yL, {
      width: colW - labelW,
      lineGap: 3,
    });
    yL = doc.y + 5;
  }
  for (const [label, value] of right) {
    const rx = x + colW + 24;
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#334155").text(label, rx, yR, { width: labelW });
    doc.font("Helvetica").fillColor("#334155").text(value, rx + labelW, yR, {
      width: colW - labelW,
      lineGap: 3,
    });
    yR = doc.y + 5;
  }
  return Math.max(yL, yR);
}

function metaPairs(input: SurveyPdfInput, m: SurveyReportMeta): [string, string][][] {
  const left: [string, string][] = [["Company:", m.companyName]];
  const right: [string, string][] = [["Date:", fmtDate(input.completedAt)]];
  if (input.email?.trim()) left.push(["Email:", input.email.trim()]);
  if (input.phone?.trim()) right.push(["Phone:", input.phone.trim()]);
  if (input.jobTitle?.trim()) left.push(["Job Title:", input.jobTitle.trim()]);
  right.push(["Survey Type:", m.surveyType]);
  if (m.locationLabel?.trim() && m.locationLabel !== "Not provided") {
    left.push(["Location:", m.locationLabel]);
  }
  if (m.administeredBy?.trim()) right.push(["Administered By:", m.administeredBy.trim()]);
  return [left, right];
}

function drawPatternDots(doc: InstanceType<typeof PDFDocument>, x: number, y: number, scores: TraitScores) {
  const vals = [scores.A, scores.B, scores.C, scores.D, scores.L];
  for (let i = 0; i < vals.length; i++) {
    doc.circle(x + i * 14, y, 5).fill(DOT_COLORS[i] ?? "#64748b");
  }
}

function writeCiNarrativePage(
  doc: InstanceType<typeof PDFDocument>,
  content: CiStyleSummary,
  input: SurveyPdfInput,
  pageW: number,
  disclaimer?: string,
) {
  doc.addPage();
  doc.x = MARGIN;
  doc.y = MARGIN;

  const x = MARGIN;
  doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text(content.title, x, doc.y, { width: pageW });
  doc.moveDown(0.75);
  doc.font("Helvetica").fontSize(10).fillColor("#334155");

  for (const p of [...content.intro, ...content.body]) {
    flowParagraph(doc, p, x, pageW, 4);
  }

  if (disclaimer) {
    ensureSpace(doc, 24);
    doc.fontSize(7).fillColor("#94a3b8").text(disclaimer, x, contentBottom(doc) - 8, {
      width: pageW,
      align: "center",
    });
  }
  drawSurveyIdFooter(doc, input, x, pageW);
}

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: MARGIN, size: "LETTER", autoFirstPage: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = input.meta;
    const copy = text.culture.surveyReport;
    const pageW = doc.page.width - MARGIN * 2;
    const pattern = input.patternLabel?.trim() || "—";
    const x = MARGIN;

    doc.fontSize(16).fillColor("#0f172a").text(input.name || "—", x, MARGIN);
    if (input.traitScores) {
      drawPatternDots(doc, x, MARGIN + 18, input.traitScores);
    }
    doc.fontSize(9).fillColor("#64748b").text("XXII culture survey", x + pageW - 120, MARGIN + 2, {
      width: 120,
      align: "right",
    });

    const barY = MARGIN + 32;
    doc.rect(x, barY, pageW, 22).fill("#e8eef8");
    doc.fillColor("#0f172a").fontSize(11).font("Helvetica-Bold");
    doc.text(pattern, x + 10, barY + 6);
    doc.font("Helvetica").fontSize(9);
    doc.text(`Survey ID: ${m.surveyDisplayId}`, x, barY + 6, { width: pageW - 12, align: "right" });

    const [metaLeft, metaRight] = metaPairs(input, m);
    const metaBottom = drawMetadataColumns(doc, x, barY + 28, pageW, metaLeft, metaRight);

    const graphY = metaBottom + 10;
    const gap = 20;
    const halfW = (pageW - gap) / 2;
    let chartBottom = graphY;
    if (input.traitScores) {
      chartBottom = Math.max(chartBottom, drawCiGraph(doc, "Survey Traits", input.traitScores, input.traitArrow, x, graphY, halfW));
    }
    if (input.jobScores) {
      chartBottom = Math.max(
        chartBottom,
        drawCiGraph(doc, "Job Behaviors", input.jobScores, input.jobArrow, x + halfW + gap, graphY, halfW),
      );
    }

    doc.fontSize(9).fillColor("#334155").font("Helvetica");
    const footParts = [
      `Resume: ${input.hasResume ? "Yes" : "No"}`,
      `Referrer: ${m.referrer}`,
      input.jobPatternLabel && input.jobPatternLabel !== input.patternLabel
        ? `Job pattern: ${input.jobPatternLabel}`
        : null,
    ].filter(Boolean);
    doc.text(footParts.join(" · "), x, chartBottom + 8, { width: pageW, lineGap: 2 });

    doc.addPage();
    doc.x = x;
    doc.y = MARGIN;
    doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text(copy.reportOutlineTitle, x, doc.y, { width: pageW });
    doc.moveDown(0.6);
    doc.fontSize(10).font("Helvetica").fillColor("#334155");
    flowParagraph(doc, copy.reportOutlineLead, x, pageW, 2);
    copy.reportOutlineItems.forEach((item, i) => {
      flowParagraph(doc, `${item} — ${i + 1}.`, x, pageW, 1);
    });
    doc.moveDown(0.3);
    doc.fontSize(9).fillColor("#64748b");
    flowParagraph(doc, copy.reportOutlineDisclaimer, x, pageW, 2);
    doc.moveDown(0.5);
    doc.fontSize(12).font("Helvetica-Bold").fillColor("#0f172a").text(copy.introSectionTitle, x, doc.y, { width: pageW });
    doc.moveDown(0.45);
    doc.font("Helvetica").fontSize(10).fillColor("#334155");
    for (const p of copy.introParagraphs) {
      flowParagraph(doc, p, x, pageW, 3);
    }
    drawSurveyIdFooter(doc, input, x, pageW);

    if (input.traitScores) {
      writeCiNarrativePage(
        doc,
        buildTraitsSummaryContent(input.traitScores, input.traitArrow, pattern),
        input,
        pageW,
      );
    }
    if (input.traitScores && input.jobScores) {
      writeCiNarrativePage(
        doc,
        buildJobBehaviorSummaryContent(
          input.traitScores,
          input.jobScores,
          input.traitArrow,
          input.jobArrow,
          input.jobPatternLabel ?? input.patternLabel ?? "—",
        ),
        input,
        pageW,
        copy.footer,
      );
    }

    doc.end();
  });
}