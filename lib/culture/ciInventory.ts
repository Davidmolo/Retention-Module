import { existsSync, readFileSync } from "fs";
import path from "path";
import type { TraitAxis } from "./types";

export type CiInventoryWord = {
  id: string;
  label: string;
  scale: TraitAxis | null;
  eu?: boolean;
};

type CiLayoutCell = { id: string; wordId: string; label: string };

type CiInventory = {
  section1Layout: CiLayoutCell[];
  section2Layout: CiLayoutCell[];
  words: CiInventoryWord[];
};

let cache: CiInventory | null | undefined;

function inventoryPath() {
  if (process.env.CULTURE_CI_INVENTORY_PATH?.trim()) {
    return process.env.CULTURE_CI_INVENTORY_PATH.trim();
  }
  return path.join(process.cwd(), "data", "culture", "ci-inventory.json");
}

export function ciInventoryEnabled(): boolean {
  return existsSync(inventoryPath());
}

export function getCiInventory(): CiInventory | null {
  if (cache !== undefined) return cache;
  const file = inventoryPath();
  if (!existsSync(file)) {
    cache = null;
    return cache;
  }
  cache = JSON.parse(readFileSync(file, "utf8")) as CiInventory;
  return cache;
}

const wordById = () => {
  const inv = getCiInventory();
  if (!inv) return new Map<string, CiInventoryWord>();
  return new Map(inv.words.map((w) => [w.id, w]));
};

export function getCiWordById(id: string): CiInventoryWord | undefined {
  return wordById().get(id);
}

/** Map grid slot id (s1-42) or legacy word id to scoring word. */
export function getCiWordForSelection(id: string): CiInventoryWord | undefined {
  const inv = getCiInventory();
  if (!inv) return getCiWordById(id);
  const cell =
    inv.section1Layout.find((c) => c.id === id) ??
    inv.section2Layout.find((c) => c.id === id);
  if (cell) return getCiWordById(cell.wordId);
  return getCiWordById(id);
}

export function getCiSectionLayout(section: 1 | 2) {
  const inv = getCiInventory();
  if (!inv) return [];
  return section === 1 ? inv.section1Layout : inv.section2Layout;
}

/** Column-down order: cols 1–8 × 20 rows, then col 9 × 14 rows. */
export function getCiSectionColumns(section: 1 | 2) {
  const flat = getCiSectionLayout(section);
  const cols: CiLayoutCell[][] = [];
  let i = 0;
  for (let c = 0; c < 9; c++) {
    const n = c === 8 ? Math.max(0, flat.length - i) : 20;
    cols.push(flat.slice(i, i + n));
    i += n;
  }
  return cols.filter((col) => col.length > 0);
}