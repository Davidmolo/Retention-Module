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

function drawCiGraph(
  doc: InstanceType<typeof PDFDocument>,
  title: string,
  scores: TraitScores,
  arrow: number | null | undefined,
  x: number,
  y: number,
  w: number,
) {
  const chartH = 72;
  const leftGutter = 22;
  const plotX = x + leftGutter;
  const plotW = w - leftGutter;

  doc.fontSize(11).fillColor("#0f172a").font("Helvetica-Bold").text(title, x, y, { width: w });
  doc.font("Helvetica");
  const top = y + 18;

  doc.fontSize(7).fillColor("#64748b");
  for (let tick = 0; tick <= 10; tick++) {
    const ty = top + chartH - (tick / 10) * chartH;
    doc.text(String(tick), x, ty - 3, { width: leftGutter - 4, align: "right" });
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
    doc.fontSize(9).fillColor("#334155").text(axis, px - 4, top + chartH + 4, { width: 12, align: "center" });
  }

  doc.strokeColor("#1e40af").lineWidth(2);
  for (let i = 0; i < primaryPts.length; i++) {
    const p = primaryPts[i]!;
    if (i > 0) {
      const prev = primaryPts[i - 1]!;
      doc.moveTo(prev.px, prev.py).lineTo(p.px, p.py).stroke();
    }
    doc.circle(p.px, p.py, 4).fillAndStroke(PRIMARY[i] === "A" ? "#991b1b" : PRIMARY[i] === "B" ? "#ca8a04" : PRIMARY[i] === "C" ? "#2563eb" : "#15803d", "#0f172a");
  }

  if (arrow != null && Number.isFinite(arrow)) {
    const ay = top + chartH - (arrow / 10) * chartH;
    doc.strokeColor("#c2410c").lineWidth(1.5).moveTo(plotX - 4, ay).lineTo(plotX + plotW + 4, ay).stroke();
  }

  const stripY = top + chartH + 22;
  doc.fontSize(9).fillColor("#0f172a").text(`EU = ${scores.EU}`, x, stripY, { width: w * 0.35 });
  const liX = x + w * 0.35;
  for (let i = 0; i < SECONDARY.length; i++) {
    const axis = SECONDARY[i]!;
    const val = scores[axis];
    const lx = liX + i * (w * 0.32);
    doc.fontSize(8).fillColor("#64748b").text(axis, lx, stripY);
    doc.fontSize(9).fillColor("#0f172a").text(String(val), lx, stripY + 12);
    doc.circle(lx + 24, stripY + 16, 3).fillAndStroke("#7c3aed", "#5b21b6");
  }
}

function drawMetadataColumns(
  doc: InstanceType<typeof PDFDocument>,
  x: number,
  y: number,
  w: number,
  left: [string, string][],
  right: [string, string][],
): number {
  const colW = w / 2 - 8;
  const labelW = 78;
  let yL = y;
  let yR = y;
  for (const [label, value] of left) {
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#334155").text(label, x, yL, { width: labelW });
    doc.font("Helvetica").fillColor("#334155").text(value, x + labelW, yL, {
      width: colW - labelW,
      lineGap: 2,
    });
    yL = doc.y + 4;
  }
  for (const [label, value] of right) {
    const rx = x + colW + 16;
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#334155").text(label, rx, yR, { width: labelW });
    doc.font("Helvetica").fillColor("#334155").text(value, rx + labelW, yR, {
      width: colW - labelW,
      lineGap: 2,
    });
    yR = doc.y + 4;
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

function drawSurveyIdFooter(
  doc: InstanceType<typeof PDFDocument>,
  input: SurveyPdfInput,
  x: number,
  w: number,
) {
  const m = input.meta;
  const y = doc.page.height - 48;
  doc.fontSize(9).fillColor("#64748b").font("Helvetica");
  doc.text(input.name || "—", x, y, { width: w, align: "right" });
  doc.text(`Survey ID: ${m.surveyDisplayId}`, x, y + 12, { width: w, align: "right" });
}

function writeCiNarrativePage(
  doc: InstanceType<typeof PDFDocument>,
  content: CiStyleSummary,
  input: SurveyPdfInput,
  pageW: number,
) {
  const x = 36;
  doc.addPage();
  doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text(content.title, x, 36, { width: pageW });
  let y = doc.y + 10;
  doc.font("Helvetica").fontSize(10).fillColor("#334155");
  for (const p of content.intro) {
    doc.text(p, x, y, { width: pageW, lineGap: 3, paragraphGap: 6 });
    y = doc.y + 4;
  }
  for (const p of content.body) {
    doc.text(p, x, y, { width: pageW, lineGap: 3, paragraphGap: 8 });
    y = doc.y + 6;
  }
  drawSurveyIdFooter(doc, input, x, pageW);
}

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 36, size: "LETTER", autoFirstPage: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = input.meta;
    const copy = text.culture.surveyReport;
    const pageW = doc.page.width - 72;
    const pattern = input.patternLabel?.trim() || "—";

    const leftX = 36;
    doc.fontSize(15).fillColor("#0f172a").text(input.name || "—", leftX, 36);
    if (input.traitScores) {
      drawPatternDots(doc, leftX, 52, input.traitScores);
    }
    doc.fontSize(9).fillColor("#64748b").text("XXII culture survey", leftX + pageW - 130, 38, {
      width: 130,
      align: "right",
    });

    const barY = 68;
    doc.rect(leftX, barY, pageW, 20).fill("#e8eef8");
    doc.fillColor("#0f172a").fontSize(10).font("Helvetica-Bold");
    doc.text(pattern, leftX + 8, barY + 5);
    doc.font("Helvetica").fontSize(9);
    doc.text(`Survey ID: ${m.surveyDisplayId}`, leftX, barY + 5, { width: pageW - 8, align: "right" });

    const [metaLeft, metaRight] = metaPairs(input, m);
    let y = drawMetadataColumns(doc, leftX, barY + 26, pageW, metaLeft, metaRight);

    const graphY = y + 4;
    const halfW = (pageW - 16) / 2;
    if (input.traitScores) {
      drawCiGraph(doc, "Survey Traits", input.traitScores, input.traitArrow, leftX, graphY, halfW);
    }
    if (input.jobScores) {
      drawCiGraph(
        doc,
        "Job Behaviors",
        input.jobScores,
        input.jobArrow,
        leftX + halfW + 16,
        graphY,
        halfW,
      );
    }

    const graphFootY = graphY + 128;
    doc.fontSize(8).fillColor("#334155").font("Helvetica");
    const footParts = [
      `Resume: ${input.hasResume ? "Yes" : "No"}`,
      `Referrer: ${m.referrer}`,
      input.jobPatternLabel && input.jobPatternLabel !== input.patternLabel
        ? `Job pattern: ${input.jobPatternLabel}`
        : null,
    ].filter(Boolean);
    doc.text(footParts.join(" · "), leftX, graphFootY, { width: pageW });

    doc.addPage();
    doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text(copy.reportOutlineTitle, leftX, 36, {
      width: pageW,
    });
    doc.moveDown(0.75);
    doc.fontSize(10).font("Helvetica").fillColor("#334155");
    doc.text(copy.reportOutlineLead, leftX, doc.y, { width: pageW });
    doc.moveDown(0.5);
    copy.reportOutlineItems.forEach((item, i) => {
      doc.text(`${item}\t${i + 1}.`, leftX, doc.y, { width: pageW });
      doc.moveDown(0.35);
    });
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor("#64748b").text(copy.reportOutlineDisclaimer, leftX, doc.y, { width: pageW });
    doc.moveDown();
    doc.fontSize(12).font("Helvetica-Bold").fillColor("#0f172a").text(copy.introSectionTitle, leftX, doc.y);
    doc.moveDown(0.4);
    doc.font("Helvetica").fontSize(10).fillColor("#334155");
    for (const p of copy.introParagraphs) {
      doc.text(p, leftX, doc.y, { width: pageW, lineGap: 3, paragraphGap: 6 });
      doc.moveDown(0.3);
    }
    drawSurveyIdFooter(doc, input, leftX, pageW);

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
      );
    }

    doc.fontSize(7).fillColor("#94a3b8").text(copy.footer, leftX, doc.page.height - 24, {
      width: pageW,
      align: "center",
    });

    doc.end();
  });
}