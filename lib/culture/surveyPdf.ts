import PDFDocument from "pdfkit";
import type { TraitScores } from "./types";
import type { SurveyReportMeta } from "./surveyReportMeta";
import { text } from "@/src/constants/text";

const PRIMARY = ["A", "B", "C", "D"] as const;
const SECONDARY = ["L", "I"] as const;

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
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
}

function notProvided(v: string | null | undefined): string {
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
  const chartH = 88;
  const axisW = 16;
  const plotX = x + axisW;
  const plotW = w - axisW;

  doc.fontSize(10).fillColor("#0f172a").text(title, x, y, { width: w });
  const top = y + 16;

  doc.fontSize(7).fillColor("#64748b");
  for (let tick = 0; tick <= 10; tick++) {
    const ty = top + chartH - (tick / 10) * chartH;
    doc.text(String(tick), x, ty - 3, { width: axisW - 2, align: "right" });
    doc.strokeColor("#e2e8f0").lineWidth(0.5).moveTo(plotX, ty).lineTo(plotX + plotW, ty).stroke();
  }

  const axes = [...PRIMARY, ...SECONDARY] as const;
  const step = plotW / (axes.length - 1);
  const points: { ax: string; px: number; py: number; val: number }[] = [];

  for (let i = 0; i < axes.length; i++) {
    const axis = axes[i]!;
    const val = scores[axis];
    const px = plotX + i * step;
    const py = top + chartH - (val / 10) * chartH;
    points.push({ ax: axis, px, py, val });
    doc.fontSize(8).fillColor("#334155").text(axis, px - 6, top + chartH + 6, { width: 14, align: "center" });
  }

  const primaryPts = points.slice(0, 4);
  doc.strokeColor("#2f6fed").lineWidth(1.5);
  for (let i = 0; i < primaryPts.length; i++) {
    const p = primaryPts[i]!;
    if (i > 0) {
      const prev = primaryPts[i - 1]!;
      doc.moveTo(prev.px, prev.py).lineTo(p.px, p.py).stroke();
    }
    doc.circle(p.px, p.py, 3).fillAndStroke("#2f6fed", "#1e40af");
  }

  for (const p of points.slice(4)) {
    doc.circle(p.px, p.py, 3).fillAndStroke("#7c3aed", "#5b21b6");
  }

  if (arrow != null && Number.isFinite(arrow)) {
    const ay = top + chartH - (arrow / 10) * chartH;
    doc.strokeColor("#c2410c").lineWidth(1.25).moveTo(plotX, ay).lineTo(plotX + plotW, ay).stroke();
  }

  doc
    .fontSize(9)
    .fillColor("#0f172a")
    .text(`EU = ${scores.EU}`, x, top + chartH + 20, { width: w });
}

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 44, size: "LETTER" });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = input.meta;
    const copy = text.culture.surveyReport;

    doc.fontSize(9).fillColor("#334155");
    let hy = doc.y;
    const colW = 260;
    const rows: [string, string][] = [
      ["Company:", m.companyName],
      ["Date:", fmtDate(input.completedAt)],
      ["Email:", notProvided(input.email)],
      ["Phone:", notProvided(input.phone)],
      ["Job title:", notProvided(input.jobTitle)],
      ["Location:", m.locationLabel],
      ["Survey type:", m.surveyType],
      ["Administered by:", notProvided(m.administeredBy)],
    ];
    for (const [label, value] of rows) {
      doc.font("Helvetica-Bold").text(label, 44, hy, { width: 92, continued: true });
      doc.font("Helvetica").text(` ${value}`, { width: colW });
      hy = doc.y + 2;
    }

    const graphY = Math.max(hy + 12, 130);
    const halfW = 248;
    if (input.traitScores) {
      drawCiGraph(
        doc,
        "Survey traits",
        input.traitScores,
        input.traitArrow,
        44,
        graphY,
        halfW,
      );
    }
    if (input.jobScores) {
      drawCiGraph(
        doc,
        "Job behaviors",
        input.jobScores,
        input.jobArrow,
        44 + halfW + 16,
        graphY,
        halfW,
      );
    }

    const footY = graphY + 130;
    const pattern = input.patternLabel?.trim() || "—";
    doc.fontSize(11).fillColor("#0f172a");
    doc.text(input.name || "—", 44, footY);
    doc.fontSize(10).fillColor("#334155");
    doc.text(
      `${pattern}    Survey ID: ${m.surveyDisplayId}`,
      44,
      footY + 16,
    );
    doc.text(`Resume: ${input.hasResume ? "Yes" : "No"}`, 44, footY + 32);
    doc.text(`Referrer: ${m.referrer}`, 44, footY + 46);
    if (input.jobPatternLabel && input.jobPatternLabel !== input.patternLabel) {
      doc.text(`Job behavior pattern: ${input.jobPatternLabel}`, 44, footY + 60);
    }

    if (input.matches?.length) {
      doc.moveDown(2);
      doc.fontSize(11).fillColor("#0f172a").text("Position match", { underline: true });
      for (const match of input.matches) {
        doc.fontSize(10).text(`${match.matchPercent}% — ${match.positionTitle}`);
      }
    }

    doc.addPage();
    doc.fontSize(14).fillColor("#0f172a").text(copy.reportTitle);
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor("#64748b").text(copy.reportContents);
    doc.moveDown();
    for (const p of copy.introParagraphs) {
      doc.fontSize(10).fillColor("#334155").text(p, { align: "left", lineGap: 3 });
      doc.moveDown(0.5);
    }

    if (input.traitScores && input.jobScores) {
      doc.addPage();
      doc.fontSize(12).text(copy.traitsSummaryTitle);
      doc.moveDown(0.5);
      doc.fontSize(10).text(
        copy.traitsSummaryLead(input.patternLabel ?? "—", input.traitScores, input.traitArrow),
      );
      doc.moveDown();
      doc.fontSize(10).text(copy.scoreTableTitle);
      for (const axis of [...PRIMARY, ...SECONDARY] as const) {
        doc.text(`${axis}: ${input.traitScores[axis]} / 10`);
      }
      doc.text(`EU (words selected): ${input.traitScores.EU}`);

      doc.addPage();
      doc.fontSize(12).text(copy.jobSummaryTitle);
      doc.moveDown(0.5);
      doc.fontSize(10).text(
        copy.jobSummaryLead(input.jobPatternLabel ?? input.patternLabel ?? "—", input.jobScores),
      );
      doc.moveDown();
      for (const axis of [...PRIMARY, ...SECONDARY] as const) {
        doc.text(`${axis}: ${input.jobScores[axis]} / 10`);
      }
      doc.text(`EU (words selected): ${input.jobScores.EU}`);
    }

    doc.fontSize(8).fillColor("#94a3b8").text(copy.footer, 44, doc.page.height - 60, {
      align: "center",
      width: doc.page.width - 88,
    });

    doc.end();
  });
}