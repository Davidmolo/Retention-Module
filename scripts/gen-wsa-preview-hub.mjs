/**
 * Single local preview page (PDF link + traits crop). Run via pnpm culture:wsa-preview.
 */
import { existsSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const scriptsDir = resolve(root, "scripts");
const pdf = "work-style-assessment-preview.pdf";
const png = "wsa-survey-traits-metrics.png";
const innerPng = "wsa-inner-page-header.png";

for (const f of [pdf, png, innerPng]) {
  if (!existsSync(resolve(scriptsDir, f))) {
    console.error(`Missing scripts/${f} — run pnpm culture:wsa-preview first`);
    process.exit(1);
  }
}

const builtMs = statSync(resolve(scriptsDir, pdf)).mtimeMs;
const cacheV = String(Math.floor(builtMs));
const builtLabel = new Date(builtMs).toLocaleString();

const absScripts = scriptsDir.replace(/\\/g, "/");
const pdfHref = `${pdf}?v=${cacheV}`;
const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Cache-Control" content="no-cache" />
  <title>Work Style Assessment — local preview</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; max-width: 720px; line-height: 1.5; }
    .stamp { background: #fef3c7; border: 1px solid #f59e0b; padding: 12px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.95rem; }
    .box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; background: #fafbfc; }
    a.pdf { font-weight: 600; }
    img { width: 100%; border: 1px solid #e2e8f0; border-radius: 8px; margin-top: 8px; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
  </style>
</head>
<body>
  <h1>Work Style Assessment preview</h1>
  <p class="stamp"><strong>Built:</strong> ${builtLabel} (<code>v=${cacheV}</code>). If the PDF looks unchanged, use <strong>Open full PDF</strong> below or close the old PDF tab — browser embeds cache aggressively.</p>
  <div class="box">
    <p><a class="pdf" href="${pdfHref}" target="_blank" rel="noopener">Open full PDF</a> (4 pages) — prefer this over the embed.</p>
    <embed src="${pdfHref}" type="application/pdf" width="100%" height="640" />
    <p>Folder: <code>${absScripts}</code></p>
  </div>
  <h2>Page 2 — header (fresh PNG, not cached)</h2>
  <p>No large “Work Style” row over the name; equal space above/below the rule line.</p>
  <img src="${innerPng}?v=${cacheV}" alt="Page 2 header crop" width="640" height="200" />
  <h2>Page 1 — Survey Traits band</h2>
  <p>Light pill = profile name (Persuader), not the word “Pattern”.</p>
  <img src="${png}?v=${cacheV}" alt="Survey Traits metrics band" width="640" height="200" />
  <p class="box">Wrong file? <code>wsa-page1-preview.html</code> is meta/legend only. App portal PDF needs dev server <strong>restart</strong> after code changes.</p>
</body>
</html>`;

writeFileSync(resolve(scriptsDir, "wsa-preview.html"), html);
console.log("Wrote scripts/wsa-preview.html");
console.log(`Open: file:///${absScripts}/wsa-preview.html`);