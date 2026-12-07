import PDFDocument from "pdfkit";
import { TRAIT_AXES, type TraitScores } from "./types";

export type SurveyPdfInput = {
  name: string;
  email?: string | null;
  patternLabel?: string | null;
  traitScores?: TraitScores | null;
  jobScores?: TraitScores | null;
  matches?: { positionTitle: string; matchPercent: number }[];
};

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(18).text("XXII Culture Survey Report", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Name: ${input.name || "—"}`);
    if (input.email) doc.text(`Email: ${input.email}`);
    if (input.patternLabel) doc.text(`Pattern: ${input.patternLabel}`);
    doc.moveDown();

    const writeScores = (title: string, scores?: TraitScores | null) => {
      if (!scores) return;
      doc.fontSize(14).text(title, { underline: true });
      for (const axis of TRAIT_AXES) {
        doc.fontSize(11).text(`${axis}: ${scores[axis]} / 10`);
      }
      doc.text(`EU: ${scores.EU}`);
      doc.moveDown();
    };

    writeScores("Survey trait", input.traitScores);
    writeScores("Job behavior", input.jobScores);

    if (input.matches?.length) {
      doc.fontSize(14).text("Position match", { underline: true });
      for (const m of input.matches) {
        doc.fontSize(11).text(`${m.positionTitle}: ${m.matchPercent}%`);
      }
    }

    doc.moveDown();
    doc
      .fontSize(9)
      .fillColor("gray")
      .text("For internal hiring use only. Not a clinical assessment.");

    doc.end();
  });
}