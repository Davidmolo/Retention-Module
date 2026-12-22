/**
 * Crop: Survey Traits metrics band (light pill = profile name, e.g. Persuader + ENERGY UNITS).
 *   pnpm culture:wsa-traits-preview
 * Open: scripts/wsa-survey-traits-preview.html (not wsa-page1-preview.html).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

const pdf = "scripts/work-style-assessment-preview.pdf";
if (!existsSync(pdf)) {
  const r = spawnSync("pnpm", ["culture:wsa-preview"], { stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const py = spawnSync(
  "python",
  [
    "-c",
    `
import fitz
clip = fitz.Rect(50, 200, 562, 285)
p = fitz.open(r"${pdf.replace(/\\/g, "/")}")[0]
p.get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip).save(r"scripts/wsa-survey-traits-metrics.png")
t = p.get_text()
import re
names = ("Persuader", "Technical Expert", "Operator", "Craftsman", "Enterpriser", "Community Builder")
found = next((n for n in names if n in t), None)
assert found, "missing profile name in Survey Traits pill (PDF text)"
print("profile_name:" + found)
`,
  ],
  { encoding: "utf8" },
);
if (py.status !== 0) {
  console.error(py.stderr || py.stdout);
  process.exit(1);
}
const pyOut = py.stdout.trim();
const profileMatch = pyOut.match(/^profile_name:(.+)$/m);
const profileName = profileMatch?.[1]?.trim() || "—";
console.log(`ok profile pill: ${profileName}`);

writeFileSync(
  "scripts/wsa-survey-traits-preview.html",
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><title>Survey Traits metrics — ${profileName}</title>
<style>body{font-family:system-ui;margin:24px;max-width:680px;line-height:1.45} code{background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:0.9em} img{width:100%;border:1px solid #e2e8f0;border-radius:8px;margin-top:12px}</style>
</head><body>
<h1>Survey Traits metrics band</h1>
<p>The light pill shows the <strong>profile name</strong> (<strong>${profileName}</strong> in this preview), not the word “Pattern”.</p>
<p><strong>Preview file (this page):</strong> <code>scripts/wsa-survey-traits-preview.html</code><br/>
<strong>Full page 1 PDF:</strong> <a href="work-style-assessment-preview.pdf"><code>scripts/work-style-assessment-preview.pdf</code></a></p>
<p><code>wsa-page1-preview.html</code> is meta + legend only — it does <strong>not</strong> include this band.</p>
<img src="wsa-survey-traits-metrics.png" alt="Survey Traits light pill ${profileName} with ENERGY UNITS"/>
</body></html>`,
);

console.log("Wrote scripts/wsa-survey-traits-preview.html");
console.log("Wrote scripts/wsa-survey-traits-metrics.png");