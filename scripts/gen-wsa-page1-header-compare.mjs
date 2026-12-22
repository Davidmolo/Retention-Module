/**
 * Page-1 header preview (meta + legend only) — current build.
 *   pnpm culture:wsa-header-compare
 *
 * Open scripts/wsa-page1-preview.html (ours only). Mantas PDF with inner grid is optional in compare file.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildSurveyPdfPage1HeaderPreview,
  PAGE1_HEADER_PREVIEW_H,
  PAGE1_HEADER_COMPARE_CLIP_H,
} from "../lib/culture/pdf/page1HeaderPreview.ts";

const templatePdf =
  process.env.WSA_TEMPLATE_PDF ||
  "C:/Users/123/Downloads/XXII_Culture_Survey_Report_Redesign_v2.pdf";

const sampleInput = {
  name: "BetaTestV2 R11T2",
  email: "candidate@example.com",
  phone: null,
  jobTitle: null,
  completedAt: "2026-12-21T12:00:00Z",
  patternLabel: "Persuader",
  patternKey: "persuader",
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
};

const outDir = "scripts";
const oursPdf = join(outDir, "wsa-page1-header-preview.pdf");
const oursPng = join(outDir, "wsa-page1-header-ours.png");
const templatePng = join(outDir, "wsa-page1-header-template.png");
const previewHtml = join(outDir, "wsa-page1-preview.html");
const compareHtml = join(outDir, "wsa-page1-header-compare.html");

const buf = await buildSurveyPdfPage1HeaderPreview(sampleInput);
writeFileSync(oursPdf, buf);
console.log(`Wrote ${oursPdf} (${PAGE1_HEADER_PREVIEW_H}pt, no inner meta grid lines)`);

const { spawnSync } = await import("node:child_process");
const py = spawnSync(
  "python",
  [
    "-c",
    `
import sys
import fitz
h = float(sys.argv[1])
clip = fitz.Rect(0, 0, 612, h)
m = fitz.Matrix(2, 2)
fitz.open(sys.argv[2])[0].get_pixmap(matrix=m, clip=clip).save(sys.argv[3])
try:
    fitz.open(sys.argv[4])[0].get_pixmap(matrix=m, clip=clip).save(sys.argv[5])
    print("template_ok")
except Exception as e:
    print("template_skip", e)
`,
    String(PAGE1_HEADER_COMPARE_CLIP_H),
    oursPdf,
    oursPng,
    templatePdf,
    templatePng,
  ],
  { encoding: "utf8" },
);
if (py.status !== 0) {
  console.error(py.stderr || py.stdout);
  process.exit(py.status ?? 1);
}
const templateOk = (py.stdout || "").includes("template_ok");
console.log(`Wrote ${oursPng}`);

const previewPage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Page 1 header — current build</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; background: #f1f5f9; max-width: 680px; }
    h1 { font-size: 1.1rem; }
    p { color: #475569; font-size: 0.9rem; }
    img { display: block; width: 100%; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; }
  </style>
</head>
<body>
  <h1>Page 1 header (current build)</h1>
  <p>Meta box only (no Survey Traits chart). For the light pill (profile name, e.g. <strong>Persuader</strong>) + ENERGY UNITS band, open
     <a href="wsa-survey-traits-preview.html"><code>scripts/wsa-survey-traits-preview.html</code></a> or page 1 of
     <a href="work-style-assessment-preview.pdf"><code>scripts/work-style-assessment-preview.pdf</code></a>.</p>
  <img src="wsa-page1-header-ours.png" alt="Current page 1 header" />
  <p><a href="wsa-page1-header-preview.pdf">wsa-page1-header-preview.pdf</a></p>
</body>
</html>`;

writeFileSync(previewHtml, previewPage);
console.log(`Wrote ${previewHtml} — open this for preview (ours only)`);

writeFileSync(
  compareHtml,
  `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>WSA header optional compare</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; background: #f1f5f9; }
    figure { margin: 0 0 20px; background: #fff; padding: 12px; border-radius: 8px; }
    figcaption { font-weight: 600; margin-bottom: 8px; }
    img { max-width: 100%; border: 1px solid #e2e8f0; }
    details { margin-top: 24px; color: #475569; }
  </style>
</head>
<body>
  <h1>Current build</h1>
  <figure>
    <figcaption>No inner meta grid lines</figcaption>
    <img src="wsa-page1-header-ours.png" alt="Ours" />
  </figure>
  ${
    templateOk
      ? `<details>
    <summary>Mantas reference PDF (has inner grid — not what we ship)</summary>
    <figure><img src="wsa-page1-header-template.png" alt="Template reference" /></figure>
  </details>`
      : ""
  }
</body>
</html>`,
);