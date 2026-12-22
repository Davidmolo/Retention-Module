/**
 * Crops page 2 header from scripts/work-style-assessment-preview.pdf for visual QA (no PDF embed cache).
 */
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pdf = resolve(root, "scripts/work-style-assessment-preview.pdf");
const out = resolve(root, "scripts/wsa-inner-page-header.png");

if (!existsSync(pdf)) {
  console.error("Missing work-style-assessment-preview.pdf");
  process.exit(1);
}

const pyPath = join(tmpdir(), `wsa-inner-header-${Date.now()}.py`);
const py = `import fitz
doc = fitz.open(r"${pdf.replace(/\\/g, "\\\\")}")
page = doc[1]
clip = fitz.Rect(0, 0, page.rect.width, 145)
pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip, alpha=False)
pix.save(r"${out.replace(/\\/g, "\\\\")}")
print("Wrote", r"${out.replace(/\\/g, "\\\\")}")
`;
writeFileSync(pyPath, py);
try {
  execFileSync("python", [pyPath], { stdio: "inherit", cwd: root });
} finally {
  try {
    unlinkSync(pyPath);
  } catch {
    /* ignore */
  }
}