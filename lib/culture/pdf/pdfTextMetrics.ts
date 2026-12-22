import type PDFDocument from "pdfkit";

/**
 * PDFKit draws single-line Helvetica with baseline at `y`; glyph ink sits higher than
 * classic ascent/descent math predicts. Measured on pill output (PyMuPDF ink vs box).
 */
const PILL_BASELINE_FROM_MID = 0.35;

/** Baseline Y so label ink is vertically centered in [boxY, boxY + boxH]. Set font/size first. */
export function textBaselineCenteredInBox(
  doc: InstanceType<typeof PDFDocument>,
  _text: string,
  boxY: number,
  boxH: number,
  _boxW: number,
): number {
  const size = doc._fontSize as number;
  return boxY + boxH / 2 - size * PILL_BASELINE_FROM_MID;
}

/** Center a pill on text drawn at baselineY (works for titles / lowercase body). */
export function pillBoxYForBaselineText(
  doc: InstanceType<typeof PDFDocument>,
  sampleText: string,
  textBaselineY: number,
  pillH: number,
  measureWidth: number,
): number {
  const h = doc.heightOfString(sampleText, { width: measureWidth });
  return textBaselineY + h / 2 - pillH / 2;
}