import type PDFDocument from "pdfkit";
import type { SurveyPdfInput } from "../surveyPdf";
import { pillBoxYForBaselineText, textBaselineCenteredInBox } from "./pdfTextMetrics";
import {
  LAYOUT,
  PAGE1,
  RUNNING_HEADER,
  runningHeaderContentY,
  runningHeaderRuleY,
} from "./reportLayout";
import { redesignCopy } from "./reportRedesignCopy";

const NAVY = "#0f2d45";
const GOLD = "#e0a526";
const SLATE = "#94a3b8";
const BADGE = "#0f3d3e";
const BADGE_LABEL = "#b8d4d8";
const META_FILL = "#f7f9fb";
const META_STROKE = "#e3e9ef";
const LABEL_MUTED = "#9ca3af";
const RULE = "#e8ecf0";
const TEXT = "#111827";
const TEAL = "#1f7a6b";
const GRAY_BAR = "#b9c6cc";
const GOLD_LINE = "#e0a526";

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "Not provided";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not provided";
  return d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
}

export function drawBrandRow(doc: InstanceType<typeof PDFDocument>, pageW: number, y: number) {
  const x = LAYOUT.margin;
  const primarySize = 17;
  const secondarySize = 9;
  const rightSize = 8.6;
  const rowH = primarySize;
  const rightBaseline = y + (rowH - rightSize) / 2 + 1;

  doc.fontSize(primarySize).font("Helvetica-Bold").fillColor(NAVY).text(redesignCopy.brandPrimary, x, y, {
    lineBreak: false,
  });
  const wBrand = doc.widthOfString(redesignCopy.brandPrimary);
  doc.circle(x + wBrand + 8, y + 7, 2.8).fill(GOLD);
  doc.fontSize(secondarySize).font("Helvetica-Bold").fillColor(SLATE);
  doc.text(redesignCopy.brandSecondary, x + wBrand + 14, y + 3, { lineBreak: false });

  doc.fontSize(rightSize).font("Helvetica-Bold").fillColor(SLATE);
  doc.text(redesignCopy.page1TopRight, LAYOUT.margin, rightBaseline, {
    width: pageW,
    align: "right",
    lineBreak: false,
  });
}

export function drawPage1BrandHeader(doc: InstanceType<typeof PDFDocument>, pageW: number) {
  drawBrandRow(doc, pageW, PAGE1.brandY);
  doc
    .strokeColor(RULE)
    .lineWidth(0.75)
    .moveTo(LAYOUT.margin, PAGE1.headerRuleY)
    .lineTo(LAYOUT.margin + pageW, PAGE1.headerRuleY)
    .stroke();
}

/** Inner pages: compact header (template) — no large brand row over the candidate name. */
export function drawRunningPageHeader(doc: InstanceType<typeof PDFDocument>, input: SurveyPdfInput, pageW: number): number {
  const h = RUNNING_HEADER;

  doc.fontSize(8.6).font("Helvetica-Bold").fillColor(SLATE);
  doc.text(redesignCopy.runningHeaderLabel, LAYOUT.margin, h.pageTop, { width: pageW, align: "right", lineBreak: false });

  doc.fontSize(9).font("Helvetica-Bold").fillColor(NAVY).text(input.name || "—", LAYOUT.margin, h.nameY, {
    lineBreak: false,
  });
  doc.font("Helvetica").fontSize(8).fillColor(SLATE);
  doc.text(
    `${input.meta.companyName} · ${fmtDate(input.completedAt)} · Survey Type: ${input.meta.surveyType}`,
    LAYOUT.margin,
    h.metaY,
    { width: pageW, lineBreak: false },
  );

  const ruleY = runningHeaderRuleY();
  doc
    .strokeColor(RULE)
    .lineWidth(0.5)
    .moveTo(LAYOUT.margin, ruleY)
    .lineTo(LAYOUT.margin + pageW, ruleY)
    .stroke();

  return runningHeaderContentY();
}

export function drawProfilePatternBadge(doc: InstanceType<typeof PDFDocument>, pattern: string, pageW: number) {
  const bw = PAGE1.patternBadgeW;
  const bh = PAGE1.patternBadgeH;
  const bx = PAGE1.patternBadgeX;
  const by = PAGE1.patternBadgeY;
  doc.roundedRect(bx, by, bw, bh, 8).fill(BADGE);
  doc.fontSize(7.1).font("Helvetica-Bold").fillColor(BADGE_LABEL);
  doc.text(redesignCopy.profilePatternLabel, bx, by + 10, { width: bw, align: "center", lineBreak: false });
  doc.fontSize(12).font("Helvetica-Bold").fillColor("#ffffff");
  doc.text(pattern, bx, by + 22, { width: bw, align: "center", lineBreak: false });
}

function drawDarkPatternPill(
  doc: InstanceType<typeof PDFDocument>,
  pillX: number,
  pillY: number,
  pw: number,
  pillH: number,
  label: string,
) {
  doc.save();
  doc.fillColor(BADGE).roundedRect(pillX, pillY, pw, pillH, pillH / 2).fill();
  doc.restore();
  doc.save();
  doc.fontSize(8).font("Helvetica").fillColor("#e8f4f4");
  const textY = textBaselineCenteredInBox(doc, label, pillY, pillH, pw);
  doc.text(label, pillX, textY, { width: pw, align: "center" });
  doc.restore();
}

/** Page 3 Traits Summary — title, subtitle, dark “Pattern: …” pill (Mantas v2). */
export function drawTraitsSummaryPageHeader(
  doc: InstanceType<typeof PDFDocument>,
  pageW: number,
  y: number,
  pattern: string,
): number {
  const x = LAYOUT.margin;
  const titleSize = 14;
  const pillText = `${redesignCopy.patternPillPrefix} ${pattern}`;
  const pillH = 20;
  const pillPadX = 12;

  doc.fontSize(titleSize).font("Helvetica-Bold").fillColor(TEXT);
  doc.text(redesignCopy.traitsPageTitle, x, y, { lineBreak: false });

  doc.fontSize(8).font("Helvetica");
  const pw = doc.widthOfString(pillText) + pillPadX * 2;
  const pillX = x + pageW - pw;
  doc.fontSize(titleSize).font("Helvetica-Bold");
  const pillY = pillBoxYForBaselineText(doc, redesignCopy.traitsPageTitle, y, pillH, pageW);
  drawDarkPatternPill(doc, pillX, pillY, pw, pillH, pillText);

  const subtitleY = y + 18;
  doc.fontSize(9).font("Helvetica").fillColor(SLATE);
  doc.text(redesignCopy.traitsPageSubtitle, x, subtitleY, { width: pageW, align: "left", lineBreak: false });

  return y + 36;
}

export function drawPage1Identity(doc: InstanceType<typeof PDFDocument>, input: SurveyPdfInput) {
  doc.fontSize(16.5).font("Helvetica-Bold").fillColor(NAVY).text(input.name || "—", LAYOUT.margin, PAGE1.nameY, {
    lineBreak: false,
  });
  doc.fontSize(9.4).font("Helvetica").fillColor(SLATE).text(redesignCopy.surveyTraitsLine, LAYOUT.margin, PAGE1.sublineY, {
    lineBreak: false,
  });
}

export function drawBorderedMetaGrid(
  doc: InstanceType<typeof PDFDocument>,
  input: SurveyPdfInput,
  m: SurveyPdfInput["meta"],
  surveyId: string,
): number {
  const left = LAYOUT.margin;
  const top = PAGE1.metaTop;
  const totalW = LAYOUT.contentW;
  const pad = LAYOUT.metaPad;
  const inset = LAYOUT.metaCellInset;

  const val = (v: string | null | undefined) => {
    const t = v?.trim();
    return t && t !== "Not provided" ? t : null;
  };
  const cells: [string, string][] = [
    ["SURVEY ID", surveyId],
    ["COMPANY", m.companyName],
    ["DATE", fmtDate(input.completedAt)],
    ["SURVEY TYPE", m.surveyType],
  ];
  const email = val(input.email);
  if (email) cells.push(["EMAIL", email]);
  const phone = val(input.phone);
  if (phone) cells.push(["PHONE", phone]);
  const job = val(input.jobTitle);
  if (job) cells.push(["JOB TITLE", job]);
  const loc = val(m.locationLabel);
  if (loc) cells.push(["LOCATION", loc]);
  const admin = val(m.administeredBy);
  if (admin) cells.push(["ADMINISTERED BY", admin]);
  const ref = val(m.referrer);
  if (ref) cells.push(["REFERRER", ref]);

  const rows: [string, string][][] = [];
  for (let i = 0; i < cells.length; i += 3) {
    const row = cells.slice(i, i + 3);
    while (row.length < 3) row.push(["", ""]);
    rows.push(row as [string, string][]);
  }

  const rowH = LAYOUT.metaBoxH / 3;
  const rowCount = rows.length;
  const totalH = pad * 2 + rowCount * rowH;
  const innerW = totalW - pad * 2;
  const colW = innerW / 3;
  const valueW = colW - inset * 2;

  doc.roundedRect(left, top, totalW, totalH, 9).fill(META_FILL);
  doc.roundedRect(left, top, totalW, totalH, 9).lineWidth(1).strokeColor(META_STROKE).stroke();

  const drawMetaValue = (value: string, x: number, y: number, w: number) => {
    const muted = !value || value === "Not provided";
    doc.font("Helvetica").fillColor(muted ? LABEL_MUTED : TEXT);
    const sizes = [8.2, 7.6, 7] as const;
    for (const size of sizes) {
      doc.fontSize(size);
      if (doc.widthOfString(value) <= w) {
        doc.text(value, x, y, { width: w, lineBreak: false });
        return;
      }
    }
    doc.fontSize(sizes[sizes.length - 1]);
    doc.text(value, x, y, { width: w, lineBreak: false });
  };

  let rowTop = top + pad;
  for (let r = 0; r < rows.length; r++) {
    const labelY = rowTop + 3;
    const valueY = rowTop + 3 + LAYOUT.metaLabelToValue;
    for (let c = 0; c < 3; c++) {
      const [label, value] = rows[r][c];
      if (!label) continue;
      const x = left + pad + c * colW + inset;
      doc.fontSize(LAYOUT.metaLabelSizes[0]).font("Helvetica-Bold").fillColor(LABEL_MUTED).text(label, x, labelY, {
        width: valueW,
        lineBreak: false,
      });
      drawMetaValue(value, x, valueY, valueW);
    }
    rowTop += rowH;
  }

  return top + totalH + PAGE1.legendGap;
}

/** Legend spans at y=187 in Mantas v2. */
export function drawPage1Legend(doc: InstanceType<typeof PDFDocument>, y: number) {
  const textY = y;
  const swatchY = y + 1;

  doc.roundedRect(50.2, swatchY, 13.6, 6, 2).fill(TEAL);
  doc.fontSize(7.9).font("Helvetica").fillColor(TEXT).text(redesignCopy.legendAbove, 69, textY, { lineBreak: false });

  doc.roundedRect(164.2, swatchY, 13.6, 6, 2).fill(GRAY_BAR);
  doc.text(redesignCopy.legendBelow, 183, textY, { lineBreak: false });

  doc.strokeColor(GOLD_LINE).lineWidth(1.25).dash(4, { space: 3 }).moveTo(275, y + 4).lineTo(291, y + 4).stroke();
  doc.undash();
  doc.text(redesignCopy.legendCenter, 295, textY, { lineBreak: false });
}