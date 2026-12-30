import PDFDocument from "pdfkit";
import { buildWordDrivenNarrativeFallback } from "../wordSummary/generate";
import { redesignSurveyId } from "../surveyReportMeta";
import type { SurveyPdfInput } from "../surveyPdf";
import { drawCharacteristicsTable } from "./characteristicsTable";
import { drawProfileBlock } from "./divergingProfileChart";
import { LAYOUT, PAGE1 } from "./reportLayout";
import {
  drawBorderedMetaGrid,
  drawPage1BrandHeader,
  drawPage1Identity,
  drawPage1Legend,
  drawProfilePatternBadge,
  drawRunningPageHeader,
  drawTraitsSummaryPageHeader,
} from "./page1Layout";
import { redesignCopy } from "./reportRedesignCopy";

const COLORS = { text: "#111827", muted: "#6b7280", line: "#d1d5db" };
function pageFooter(doc: InstanceType<typeof PDFDocument>, page: number) {
  const w = LAYOUT.contentW;
  doc.fontSize(7.1).fillColor(COLORS.muted).font("Helvetica");
  doc.text(String(page), LAYOUT.margin, LAYOUT.footerY, { width: w, align: "right", lineBreak: false });
}

/** V14 §5.5 — keep hyphenated words intact when PDFKit wraps lines. */
function protectHyphens(text: string): string {
  return text.replace(/([A-Za-z])-([A-Za-z])/g, (_, a, b) => `${a}\u2011${b}`);
}

function flowText(
  doc: InstanceType<typeof PDFDocument>,
  paragraphs: string[],
  x: number,
  y: number,
  w: number,
  fontSize = 10,
  lineGap = 4,
): number {
  doc.font("Helvetica").fontSize(fontSize).fillColor(COLORS.text);
  let cy = y;
  for (const p of paragraphs) {
    const safe = protectHyphens(p);
    doc.text(safe, x, cy, { width: w, lineGap, paragraphGap: 4 });
    cy += doc.heightOfString(p, { width: w, lineGap }) + 6;
  }
  return cy;
}

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 0 });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageW = LAYOUT.contentW;
    const pattern = input.patternLabel?.trim() || "—";
    const m = input.meta;
    const surveyId = redesignSurveyId(m.surveyDisplayId, input.completedAt);
    const traitArrow = input.traitArrow ?? 0;
    const jobArrow = input.jobArrow ?? 0;

    drawPage1BrandHeader(doc, pageW);
    drawProfilePatternBadge(doc, pattern, pageW);
    drawPage1Identity(doc, input);
    const legendY = drawBorderedMetaGrid(doc, input, m, surveyId);
    drawPage1Legend(doc, legendY);
    let y = legendY + 18 + PAGE1.chartGap;

    if (input.traitScores) {
      y = drawProfileBlock(doc, {
        title: redesignCopy.traitsSectionTitle,
        subtitle: redesignCopy.traitsSectionSubtitle,
        patternLabel: null,
        scores: input.traitScores,
        arrow: traitArrow,
        y,
        w: pageW,
      });
      y += 4;
    }
    if (input.jobScores) {
      y = drawProfileBlock(doc, {
        title: redesignCopy.jobSectionTitle,
        subtitle: redesignCopy.jobSectionSubtitle,
        patternLabel: null,
        scores: input.jobScores,
        arrow: jobArrow,
        y,
        w: pageW,
      });
    }

    pageFooter(doc, 1);

    doc.addPage();
    y = drawRunningPageHeader(doc, input, pageW);
    doc.fontSize(14).font("Helvetica-Bold").fillColor(COLORS.text).text(redesignCopy.aboutTitle, LAYOUT.margin, y);
    doc.fontSize(9).font("Helvetica").fillColor(COLORS.muted).text(redesignCopy.aboutSubtitle, LAYOUT.margin, y + 18);
    y += 34;
    doc.fontSize(11).font("Helvetica-Bold").fillColor(COLORS.text).text(redesignCopy.introTitle, LAYOUT.margin, y);
    y += 16;
    y = flowText(doc, [...redesignCopy.introParagraphs], LAYOUT.margin, y, pageW, 9, 2);
    y += 4;
    doc.fontSize(11).font("Helvetica-Bold").text(redesignCopy.howToReadTitle, LAYOUT.margin, y);
    y += 14;
    y = flowText(doc, [redesignCopy.howToReadBody], LAYOUT.margin, y, pageW, 9, 2);
    y += 6;
    doc.fontSize(11).font("Helvetica-Bold").text(redesignCopy.characteristicsTitle, LAYOUT.margin, y);
    y += 14;
    y = drawCharacteristicsTable(doc, y);
    pageFooter(doc, 2);

    doc.addPage();
    y = drawRunningPageHeader(doc, input, pageW);
    y = drawTraitsSummaryPageHeader(doc, pageW, y, pattern);
    if (input.traitScores && input.jobScores) {
      const traitsBody =
        input.traitsSummaryParagraphs?.length ?
          input.traitsSummaryParagraphs
        : buildWordDrivenNarrativeFallback({
          profilePattern: pattern,
          traitScores: input.traitScores,
          jobScores: input.jobScores,
          section1WordIds: input.section1WordIds ?? [],
          section2WordIds: input.section2WordIds ?? [],
        }).traitsSummary;
      flowText(doc, traitsBody, LAYOUT.margin, y, pageW, 10, 4);
    }
    pageFooter(doc, 3);

    doc.addPage();
    y = drawRunningPageHeader(doc, input, pageW);
    doc.fontSize(14).font("Helvetica-Bold").fillColor(COLORS.text).text(redesignCopy.jobPageTitle, LAYOUT.margin, y);
    doc.fontSize(9).font("Helvetica").fillColor(COLORS.muted).text(redesignCopy.jobPageSubtitle, LAYOUT.margin, y + 18);
    y += 36;
    if (input.traitScores && input.jobScores) {
      const jobParas =
        input.jobBehaviorSummaryParagraphs?.length ?
          input.jobBehaviorSummaryParagraphs
        : buildWordDrivenNarrativeFallback({
          profilePattern: pattern,
          traitScores: input.traitScores,
          jobScores: input.jobScores,
          section1WordIds: input.section1WordIds ?? [],
          section2WordIds: input.section2WordIds ?? [],
        }).jobBehaviorSummary;
      flowText(doc, jobParas, LAYOUT.margin, y, pageW, 10, 4);
    }
    pageFooter(doc, 4);

    doc.end();
  });
}