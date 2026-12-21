import { existsSync } from "fs";
import { join } from "path";
import PDFDocument from "pdfkit";
import type { TraitScores } from "./types";
import type { SurveyReportMeta } from "./surveyReportMeta";
import {
  buildJobBehaviorSummaryContent,
  buildTraitsSummaryContent,
  type CiStyleSummary,
} from "./reportNarrative";
import { text } from "@/src/constants/text";
import { CI_GRAPH, CI_PRIMARY, CI_SECONDARY } from "./ciGraphTheme";

const MARGIN = 48;
const FOOTER_BLOCK_H = 36;
const CI_BLUE = "#1a73e8";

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
  doc.moveDown(0.65);
}

function plotX(dot: number, left: number, width: number) {
  return left + (dot / 10) * width;
}

/** Culture Index–style horizontal profile chart; returns bottom Y. */
function drawCiProfileGraph(
  doc: InstanceType<typeof PDFDocument>,
  title: string,
  scores: TraitScores,
  arrow: number | null | undefined,
  x: number,
  y: number,
  w: number,
): number {
  const labelW = 44;
  const plotLeft = x + labelW + 6;
  const plotW = w - labelW - 14;
  const innerPad = 8;
  const chartLeft = plotLeft + innerPad;
  const chartW = plotW - innerPad * 2;
  const rowH = 19;
  const scaleBand = 18;
  const titleBand = 16;
  const boxTop = y + titleBand + scaleBand;
  const primaryStart = boxTop + 10;
  const primaryH = rowH * 4;
  const euY = primaryStart + primaryH + 6;
  const dividerY = euY + 12;
  const secondaryStart = dividerY + 16;
  const boxBottom = secondaryStart + rowH * 2 + 10;

  doc.fontSize(12).fillColor("#0f172a").font("Helvetica-Bold").text(title, x, y, { width: w, align: "center" });
  doc.font("Helvetica");

  const scaleY = y + titleBand;
  for (let tick = 0; tick <= 10; tick++) {
    const tx = plotX(tick, chartLeft, chartW);
    doc.fontSize(8).fillColor(CI_GRAPH.label).text(String(tick), tx - 5, scaleY, { width: 10, align: "center" });
  }

  doc.rect(plotLeft, boxTop, plotW, boxBottom - boxTop).strokeColor(CI_GRAPH.border).lineWidth(1).stroke();

  for (let tick = 0; tick <= 10; tick++) {
    const tx = plotX(tick, chartLeft, chartW);
    doc.fontSize(8).fillColor(CI_GRAPH.label).text(String(tick), tx - 5, dividerY + 3, { width: 10, align: "center" });
    doc.strokeColor(CI_GRAPH.grid).lineWidth(0.35).moveTo(tx, boxTop).lineTo(tx, boxBottom).stroke();
  }

  doc.strokeColor(CI_GRAPH.border).lineWidth(0.9).moveTo(plotLeft, dividerY).lineTo(plotLeft + plotW, dividerY).stroke();

  const primaryPts: { px: number; py: number; axis: (typeof CI_PRIMARY)[number] }[] = [];
  for (let i = 0; i < CI_PRIMARY.length; i++) {
    const axis = CI_PRIMARY[i]!;
    const py = primaryStart + rowH * i + rowH / 2;
    doc.fontSize(11).fillColor(CI_GRAPH.label).text(axis, x + 4, py - 5, { width: labelW - 4, align: "right" });
    primaryPts.push({ px: plotX(scores[axis], chartLeft, chartW), py, axis });
  }

  doc.fontSize(9).fillColor(CI_GRAPH.label).text(`EU = ${scores.EU}`, x + 4, euY, { width: labelW - 4, align: "right" });

  for (let i = 0; i < CI_SECONDARY.length; i++) {
    const axis = CI_SECONDARY[i]!;
    const py = secondaryStart + rowH * i + rowH / 2;
    doc.fontSize(11).fillColor(CI_GRAPH.label).text(axis, x + 4, py - 5, { width: labelW - 4, align: "right" });
    doc.circle(plotX(scores[axis], chartLeft, chartW), py, 5).fillAndStroke(CI_GRAPH[axis], CI_GRAPH.line);
  }

  doc.strokeColor(CI_GRAPH.line).lineWidth(1.5);
  for (let i = 1; i < primaryPts.length; i++) {
    const prev = primaryPts[i - 1]!;
    const cur = primaryPts[i]!;
    doc.moveTo(prev.px, prev.py).lineTo(cur.px, cur.py).stroke();
  }
  for (const p of primaryPts) {
    doc.circle(p.px, p.py, 5).fillAndStroke(CI_GRAPH[p.axis], CI_GRAPH.line);
  }

  if (arrow != null && Number.isFinite(arrow)) {
    const ax = plotX(arrow, chartLeft, chartW);
    const base = dividerY - 2;
    const tip = primaryStart - 4;
    doc.strokeColor(CI_GRAPH.arrow).lineWidth(2).moveTo(ax, base).lineTo(ax, tip + 8).stroke();
    doc
      .fillColor(CI_GRAPH.arrow)
      .moveTo(ax, tip)
      .lineTo(ax - 6, tip + 10)
      .lineTo(ax + 6, tip + 10)
      .fill();
  }

  return boxBottom + 18;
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

function logoFileAbs(logoPath: string): string | null {
  const rel = logoPath.split("?")[0]?.replace(/^\//, "");
  if (!rel) return null;
  const abs = join(process.cwd(), "public", rel);
  return existsSync(abs) ? abs : null;
}

function drawPatternDots(doc: InstanceType<typeof PDFDocument>, x: number, y: number, scores: TraitScores) {
  const axes = ["A", "B", "C", "D", "L", "I"] as const;
  for (let i = 0; i < axes.length; i++) {
    doc.circle(x + i * 13, y, 4.5).fill(CI_GRAPH[axes[i]!] ?? "#64748b");
  }
}

/** CI-style header: name, dots, company logo, pattern + Survey ID bar; optional contact grid. */
function drawCiPageHeader(
  doc: InstanceType<typeof PDFDocument>,
  input: SurveyPdfInput,
  pageW: number,
  pattern: string,
  includeContactMeta: boolean,
): number {
  const x = MARGIN;
  const m = input.meta;
  let y = MARGIN;

  doc.fontSize(18).fillColor("#000000").font("Helvetica");
  doc.text(input.name || "—", x, y, { width: pageW * 0.6 });

  if (input.traitScores) {
    drawPatternDots(doc, x, y + 22, input.traitScores);
  }

  const logoAbs = logoFileAbs(m.logoPath);
  const logoBoxX = x + pageW - 128;
  if (logoAbs) {
    try {
      doc.image(logoAbs, logoBoxX, y, { fit: [118, 42] });
    } catch {
      doc.fontSize(9).fillColor(CI_GRAPH.label).text(m.companyName, logoBoxX, y + 14, { width: 118, align: "right" });
    }
  } else {
    doc.fontSize(9).fillColor(CI_GRAPH.label).text(m.companyName, logoBoxX, y + 14, { width: 118, align: "right" });
  }

  y += 52;
  doc.strokeColor(CI_BLUE).lineWidth(0.9).moveTo(x, y).lineTo(x + pageW, y).stroke();
  y += 7;
  doc.fontSize(12).font("Helvetica-Oblique").fillColor("#000").text(pattern, x, y, { width: pageW * 0.5 });
  doc.font("Helvetica-Bold").fontSize(11).text(`Survey ID: ${m.surveyDisplayId}`, x, y, { width: pageW, align: "right" });
  y += 18;
  doc.strokeColor(CI_BLUE).moveTo(x, y).lineTo(x + pageW, y).stroke();
  y += 10;

  if (includeContactMeta) {
    const [metaLeft, metaRight] = metaPairs(input, m);
    y = drawMetadataColumns(doc, x, y, pageW, metaLeft, metaRight) + 4;
    doc.strokeColor(CI_BLUE).lineWidth(1.1).moveTo(x, y).lineTo(x + pageW, y).stroke();
    y += 12;
  }

  doc.font("Helvetica");
  return y;
}

function writeCiNarrativePage(
  doc: InstanceType<typeof PDFDocument>,
  content: CiStyleSummary,
  input: SurveyPdfInput,
  pageW: number,
  pattern: string,
  disclaimer?: string,
) {
  doc.addPage();
  const x = MARGIN;
  const contentTop = drawCiPageHeader(doc, input, pageW, pattern, false);
  doc.x = x;
  doc.y = contentTop;
  doc.fontSize(14).font("Helvetica-Bold").fillColor("#0f172a").text(content.title, x, doc.y, { width: pageW });
  doc.moveDown(0.75);
  doc.font("Helvetica").fontSize(10).fillColor("#334155");

  for (const p of [...content.intro, ...content.body]) {
    flowParagraph(doc, p, x, pageW, 5);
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

    let chartY = drawCiPageHeader(doc, input, pageW, pattern, true);
    if (input.traitScores) {
      chartY = drawCiProfileGraph(doc, "Survey Traits", input.traitScores, input.traitArrow, x, chartY, pageW);
    }
    let chartBottom = chartY;
    if (input.jobScores) {
      chartBottom = drawCiProfileGraph(
        doc,
        "Job Behaviors",
        input.jobScores,
        input.jobArrow,
        x,
        chartY + 4,
        pageW,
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
    doc.y = drawCiPageHeader(doc, input, pageW, pattern, false);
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
        pattern,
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
        pattern,
        copy.footer,
      );
    }

    doc.end();
  });
}