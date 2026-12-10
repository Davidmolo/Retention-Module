import PDFDocument from "pdfkit";
import type { TraitScores } from "./types";
import type { SurveyReportMeta } from "./surveyReportMeta";
import {
  buildJobBehaviorSummaryParagraphs,
  buildTraitsSummaryParagraphs,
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

function display(v: string | null | undefined): string {
  const t = v?.trim();
  return t ? t : "Not provided";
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
  const chartH = 100;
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

function drawMetadataGrid(
  doc: InstanceType<typeof PDFDocument>,
  x: number,
  y: number,
  w: number,
  left: [string, string][],
  right: [string, string][],
) {
  const colW = w / 2 - 8;
  const lineH = 13;
  const rows = Math.max(left.length, right.length);
  for (let i = 0; i < rows; i++) {
    const rowY = y + i * lineH;
    const l = left[i];
    const r = right[i];
    if (l) {
      doc.fontSize(9).font("Helvetica-Bold").fillColor("#334155").text(`${l[0]} `, x, rowY, {
        width: 88,
        continued: true,
      });
      doc.font("Helvetica").text(l[1], { width: colW - 88 });
    }
    if (r) {
      doc.fontSize(9).font("Helvetica-Bold").fillColor("#334155").text(`${r[0]} `, x + colW + 16, rowY, {
        width: 88,
        continued: true,
      });
      doc.font("Helvetica").text(r[1], { width: colW - 88 });
    }
  }
}

function drawPatternDots(doc: InstanceType<typeof PDFDocument>, x: number, y: number, scores: TraitScores) {
  const vals = [scores.A, scores.B, scores.C, scores.D, scores.L];
  for (let i = 0; i < vals.length; i++) {
    doc.circle(x + i * 14, y, 5).fill(DOT_COLORS[i] ?? "#64748b");
  }
}

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "LETTER" });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = input.meta;
    const copy = text.culture.surveyReport;
    const pageW = doc.page.width - 80;
    const pattern = input.patternLabel?.trim() || "—";

    doc.fontSize(16).fillColor("#0f172a").text(input.name || "—", 40, 40);
    if (input.traitScores) {
      drawPatternDots(doc, 40, 58, input.traitScores);
    }
    doc.fontSize(10).fillColor("#64748b").text("XXII culture survey", 40 + pageW - 140, 42, {
      width: 140,
      align: "right",
    });

    const barY = 78;
    doc.rect(40, barY, pageW, 22).fill("#e8eef8");
    doc.fillColor("#0f172a").fontSize(11).font("Helvetica-Bold");
    doc.text(pattern, 48, barY + 6);
    doc.font("Helvetica").fontSize(10);
    doc.text(`Survey ID: ${m.surveyDisplayId}`, 40, barY + 6, { width: pageW - 8, align: "right" });

    const metaY = barY + 30;
    drawMetadataGrid(
      doc,
      40,
      metaY,
      pageW,
      [
        ["Company:", m.companyName],
        ["Email:", display(input.email)],
        ["Job Title:", display(input.jobTitle)],
        ["Location:", m.locationLabel],
      ],
      [
        ["Date:", fmtDate(input.completedAt)],
        ["Phone:", display(input.phone)],
        ["Survey Type:", m.surveyType],
        ["Administered By:", display(m.administeredBy)],
      ],
    );

    const graphY = metaY + 58;
    const halfW = (pageW - 20) / 2;
    if (input.traitScores) {
      drawCiGraph(doc, "Survey Traits", input.traitScores, input.traitArrow, 40, graphY, halfW);
    }
    if (input.jobScores) {
      drawCiGraph(
        doc,
        "Job Behaviors",
        input.jobScores,
        input.jobArrow,
        40 + halfW + 20,
        graphY,
        halfW,
      );
    }

    const footY = graphY + 155;
    doc.fontSize(9).fillColor("#334155");
    doc.text(`Resume: ${input.hasResume ? "Yes" : "No"}`, 40, footY);
    doc.text(`Referrer: ${m.referrer}`, 40, footY + 14);
    if (input.jobPatternLabel && input.jobPatternLabel !== input.patternLabel) {
      doc.text(`Job behavior pattern: ${input.jobPatternLabel}`, 40, footY + 28);
    }
    if (input.matches?.length) {
      let my = footY + 42;
      doc.font("Helvetica-Bold").text("Position match:", 40, my);
      my += 14;
      doc.font("Helvetica");
      for (const match of input.matches) {
        doc.text(`${match.matchPercent}% — ${match.positionTitle}`, 40, my);
        my += 12;
      }
    }

    doc.addPage();
    doc.fontSize(14).fillColor("#0f172a").font("Helvetica-Bold").text("The culture survey report");
    doc.font("Helvetica");
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor("#64748b").text(copy.reportContents);
    doc.moveDown();
    doc.fontSize(11).font("Helvetica-Bold").text("Introduction");
    doc.font("Helvetica").moveDown(0.25);
    for (const p of copy.introParagraphs) {
      doc.fontSize(10).fillColor("#334155").text(p, { lineGap: 3 });
      doc.moveDown(0.4);
    }

    if (input.traitScores) {
      doc.addPage();
      doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text("Traits Summary");
      doc.font("Helvetica").moveDown(0.5);
      const traitsParas = buildTraitsSummaryParagraphs(
        input.traitScores,
        input.traitArrow,
        pattern,
      );
      for (const p of traitsParas) {
        doc.fontSize(10).fillColor("#334155").text(p, { lineGap: 3 });
        doc.moveDown(0.55);
      }
      doc.fontSize(9).fillColor("#64748b").text(`${input.name || "Respondent"} · Survey ID: ${m.surveyDisplayId}`, {
        align: "right",
      });
    }

    if (input.traitScores && input.jobScores) {
      doc.addPage();
      doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text("Job Behavior Summary");
      doc.font("Helvetica").moveDown(0.5);
      const jobParas = buildJobBehaviorSummaryParagraphs(
        input.traitScores,
        input.jobScores,
        input.traitArrow,
        input.jobArrow,
        input.jobPatternLabel ?? input.patternLabel ?? "—",
      );
      for (const p of jobParas) {
        doc.fontSize(10).fillColor("#334155").text(p, { lineGap: 3 });
        doc.moveDown(0.55);
      }
      doc.fontSize(9).fillColor("#64748b").text(`${input.name || "Respondent"} · Survey ID: ${m.surveyDisplayId}`, {
        align: "right",
      });
    }

    doc.fontSize(8).fillColor("#94a3b8").text(copy.footer, 40, doc.page.height - 48, {
      align: "center",
      width: pageW,
    });

    doc.end();
  });
}