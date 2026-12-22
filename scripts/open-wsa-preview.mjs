import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = resolve(dirname(fileURLToPath(import.meta.url)));
const html = resolve(scriptsDir, "wsa-preview.html");
const pdf = resolve(scriptsDir, "work-style-assessment-preview.pdf");

if (!existsSync(html) || !existsSync(pdf)) {
  console.error("Run pnpm culture:wsa-preview first.");
  process.exit(1);
}

const built = statSync(pdf).mtime.toLocaleString();
const open = (target) => {
  if (process.platform === "win32") {
    spawn("cmd", ["/c", "start", "", target], { detached: true, stdio: "ignore" }).unref();
  } else {
    spawn("xdg-open", [target], { detached: true, stdio: "ignore" }).unref();
  }
};

// PDF in default viewer reloads reliably; HTML hub shows PNG crops + embed with cache-buster.
open(pdf);
open(html);

console.log(`PDF built ${built}`);
console.log(pdf);
console.log(html);