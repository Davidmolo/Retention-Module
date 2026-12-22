import type PDFDocument from "pdfkit";
import { redesignCopy } from "./reportRedesignCopy";
import { LAYOUT } from "./reportLayout";

const BADGE = "#0f3d3e";
const RULE = "#e5eaef";
const TEXT = "#111827";

export function drawCharacteristicsTable(
  doc: InstanceType<typeof PDFDocument>,
  y: number,
): number {
  const x = LAYOUT.margin;
  const w = LAYOUT.contentW;
  let cy = y;

  doc.strokeColor(RULE).lineWidth(1);
  doc.moveTo(x, cy).lineTo(x + w, cy).stroke();

  for (const row of redesignCopy.characteristics) {
    cy += 10;
    const rowTop = cy;

    if (row.key !== "Profile Pattern") {
      const showBadge = row.key === "EU";
      const labelX = showBadge ? 26 : 2;
      if (showBadge) {
        const badgeW = 18;
        doc.roundedRect(x + 1.7, rowTop, badgeW, 15, 3.5).fill(BADGE);
        doc.fontSize(7.5).font("Helvetica-Bold").fillColor("#ffffff");
        doc.text(row.key, x + 1.7, rowTop + 3.5, { width: badgeW, align: "center", lineBreak: false });
      }
      doc.fontSize(9).font("Helvetica-Bold").fillColor(TEXT);
      doc.text(row.label, x + labelX, rowTop + 2, { lineBreak: false });
      doc.font("Helvetica").fontSize(9).fillColor(TEXT);
      doc.text(row.body, x + 92, rowTop, { width: w - 92, lineGap: 1.5 });
    } else {
      doc.fontSize(9).font("Helvetica-Bold").fillColor(TEXT).text(row.key, x + 2, rowTop + 2, { lineBreak: false });
      doc.font("Helvetica").fontSize(9).text(row.body, x + 92, rowTop, { width: w - 92, lineGap: 1.5 });
    }

    const bodyH = doc.heightOfString(row.body, { width: w - 92, lineGap: 1.5 });
    cy = rowTop + Math.max(22, bodyH + 4);
    doc.moveTo(x, cy).lineTo(x + w, cy).stroke();
  }

  return cy + 4;
}