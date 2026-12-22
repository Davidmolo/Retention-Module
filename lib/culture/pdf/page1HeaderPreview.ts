import PDFDocument from "pdfkit";
import { redesignSurveyId } from "../surveyReportMeta";
import type { SurveyPdfInput } from "../surveyPdf";
import { LAYOUT, page1LegendY } from "./reportLayout";
import {
  drawBorderedMetaGrid,
  drawPage1BrandHeader,
  drawPage1Identity,
  drawPage1Legend,
  drawProfilePatternBadge,
} from "./page1Layout";

/** Header + meta + legend (no charts). */
export const PAGE1_HEADER_PREVIEW_H = page1LegendY() + 24;

/** PNG crop through legend row. */
export const PAGE1_HEADER_COMPARE_CLIP_H = page1LegendY() + 22;

/** Single short PDF — only the page-1 block we are tuning vs Mantas template. */
export function buildSurveyPdfPage1HeaderPreview(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [LAYOUT.pageW, PAGE1_HEADER_PREVIEW_H], margin: 0 });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageW = LAYOUT.contentW;
    const pattern = input.patternLabel?.trim() || "—";
    const m = input.meta;
    const surveyId = redesignSurveyId(m.surveyDisplayId, input.completedAt);

    drawPage1BrandHeader(doc, pageW);
    drawProfilePatternBadge(doc, pattern, pageW);
    drawPage1Identity(doc, input);
    const legendY = drawBorderedMetaGrid(doc, input, m, surveyId);
    drawPage1Legend(doc, legendY);

    doc.end();
  });
}