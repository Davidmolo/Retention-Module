import PDFDocument from "pdfkit";
import type { TraitScores } from "./types";

const PRIMARY = ["A", "B", "C", "D"] as const;

export type SurveyPdfInput = {
  name: string;
  email?: string | null;
  patternLabel?: string | null;
  jobPatternLabel?: string | null;
  traitScores?: TraitScores | null;
  jobScores?: TraitScores | null;
  traitArrow?: number | null;
  jobArrow?: number | null;
  matches?: { positionTitle: string; matchPercent: number }[];
};

function drawTraitBars(
  doc: InstanceType<typeof PDFDocument>,
  scores: TraitScores,
  arrow: number | null | undefined,
  originX: number,
  originY: number,
  width: number,
) {
  const axes = [...PRIMARY, "L", "I"] as const;
  const barW = width / axes.length - 4;
  const chartH = 72;
  doc.fontSize(8).fillColor("#334155");
  for (let i = 0; i < axes.length; i++) {
    const axis = axes[i]!;
    const val = scores[axis];
    const x = originX + i * (barW + 4);
    const h = (val / 10) * chartH;
    doc.rect(x, originY + chartH - h, barW, h).fill("#2f6fed");
    doc.fillColor("#334155").text(axis, x, originY + chartH + 4, {
      width: barW,
      align: "center",
    });
    doc.fontSize(7).text(String(val), x, originY + chartH - h - 10, {
      width: barW,
      align: "center",
    });
    doc.fontSize(8);
  }
  if (arrow != null && Number.isFinite(arrow)) {
    const y = originY + chartH - (arrow / 10) * chartH;
    doc
      .strokeColor("#c2410c")
      .lineWidth(1.5)
      .moveTo(originX, y)
      .lineTo(originX + width, y)
      .stroke();
    doc.fontSize(7).fillColor("#c2410c").text(`Arrow ${arrow.toFixed(1)}`, originX, y - 12);
  }
  doc.fillColor("#334155").fontSize(9).text(`EU (words selected): ${scores.EU}`, originX, originY + chartH + 18);
}

export function buildSurveyPdf(input: SurveyPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(18).fillColor("#0f172a").text("XXII Culture Survey Report", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Name: ${input.name || "—"}`);
    if (input.email) doc.text(`Email: ${input.email}`);
    if (input.patternLabel) doc.text(`Trait pattern: ${input.patternLabel}`);
    if (input.jobPatternLabel) doc.text(`Job behavior pattern: ${input.jobPatternLabel}`);
    doc.moveDown();

    if (input.traitScores) {
      doc.fontSize(13).text("Survey trait profile", { underline: true });
      doc.moveDown(0.5);
      drawTraitBars(
        doc,
        input.traitScores,
        input.traitArrow,
        doc.x,
        doc.y,
        480,
      );
      doc.y += 100;
      doc.moveDown();
    }

    if (input.jobScores) {
      doc.fontSize(13).text("Job behavior profile", { underline: true });
      doc.moveDown(0.5);
      drawTraitBars(doc, input.jobScores, input.jobArrow, doc.x, doc.y, 480);
      doc.y += 100;
      doc.moveDown();
    }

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