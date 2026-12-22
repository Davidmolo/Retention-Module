/**
 * Local Work Style Assessment PDF (no DB).
 *   pnpm culture:wsa-preview
 * Output: scripts/work-style-assessment-preview.pdf
 */
import { writeFileSync } from "node:fs";
import { buildSurveyPdf } from "../lib/culture/surveyPdf.ts";
import { buildWordDrivenNarrativeFallback } from "../lib/culture/wordSummary/generate.ts";

const traitScores = { A: 6.2, B: 4.1, C: 3.8, D: 2.1, I: 5.4, L: 0.3, EU: 34 };
const jobScores = { A: 2, B: 1, C: 5, D: 3, L: 2, I: 2, EU: 25 };

const narrative = buildWordDrivenNarrativeFallback({
  profilePattern: "Persuader",
  traitScores,
  jobScores,
  section1WordIds: [],
  section2WordIds: [],
});

const buf = await buildSurveyPdf({
  name: "BetaTestV2 R11T2",
  email: "candidate@example.com",
  phone: null,
  jobTitle: null,
  completedAt: "2026-12-21T12:00:00Z",
  patternLabel: "Persuader",
  patternKey: "persuader",
  jobPatternLabel: "Persuader",
  jobPatternKey: "persuader",
  traitScores,
  jobScores,
  traitArrow: 3.5,
  jobArrow: 2.75,
  hasResume: false,
  meta: {
    companyName: "XXII Century, Inc.",
    administeredBy: "Hiring Team",
    surveyType: "General",
    locationLabel: "Not provided",
    logoPath: "public/logos/azfs.png",
    referrer: "Careers Page",
    surveyDisplayId: "R11T2",
  },
  matches: [],
  traitsSummaryParagraphs: narrative.traitsSummary,
  jobBehaviorSummaryParagraphs: narrative.jobBehaviorSummary,
});

const out = "scripts/work-style-assessment-preview.pdf";
writeFileSync(out, buf);
console.log(`Wrote ${out} (${buf.length} bytes)`);
console.log("Survey ID on PDF: WSA-2026-1102 (from display id R11T2)");