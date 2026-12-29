import assert from "node:assert/strict";
import { getCiInventory } from "../ciInventory";
import { themeForWord } from "./themeMap";

const inv = getCiInventory();
assert.ok(inv, "ci-inventory.json required");

const missing: string[] = [];
for (const w of inv.words) {
  if (!w.scale || w.scale === "X") continue;
  if (!themeForWord(w.label)) missing.push(w.label);
}

assert.equal(missing.length, 0, `scored words without §4.8 theme: ${missing.join(", ")}`);
console.log("scored word theme coverage (V12 §9.2): ok");