import assert from "node:assert/strict";
import { buildSurveyPdf } from "../surveyPdf";
import { text } from "@/src/constants/text";

async function run(): Promise<void> {
  const pendingPara = text.culture.surveyReport.pdfSummaryPendingParagraph;
  const buf = await buildSurveyPdf({
    name: "Acceptance Test",
    patternLabel: "Persuader",
    traitScores: { A: 5, B: 5, C: 2, D: 2, L: 9, I: 6, EU: 34 },
    jobScores: { A: 2, B: 1, C: 5, D: 3, L: 2, I: 2, EU: 25 },
    hasResume: false,
    meta: {
      companyName: "XXII",
      surveyType: "General",
      surveyDisplayId: "acc",
      referrer: "",
      locationLabel: "",
      administeredBy: "",
    },
    traitsSummaryParagraphs: [pendingPara],
    jobBehaviorSummaryParagraphs: [pendingPara],
  });

  const raw = buf.toString("latin1");
  const pageCount = (raw.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  assert.ok(pageCount >= 4, `expected >=4 pages, got ${pageCount}`);
  assert.ok(buf.length > 10_000, "PDF should include chart + narrative pages");
  console.log("survey PDF acceptance (§7.7): ok", { pageCount, bytes: buf.length });
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});