import type { DetentionPartyRow } from "@/lib/detention/types";

const EXTRA = new Set([
  "logistics",
  "freight",
  "transport",
  "transportation",
  "solutions",
  "services",
  "group",
  "companies",
  "company",
  "global",
  "multimodal",
]);

/** Lowercase name with Inc/LLC and punctuation removed. */
export function customerKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(
      /\b(l\.?l\.?c\.?|inc\.?|incorporated|corp\.?|corporation|co\.?|ltd\.?|limited)\b/g,
      " "
    )
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sameCustomer(a: string, b: string): boolean {
  if (a === b) return true;
  const at = a.split(" ").filter(Boolean);
  const bt = b.split(" ").filter(Boolean);
  const [short, long] = at.length <= bt.length ? [at, bt] : [bt, at];
  if (!short.length || (short.length === 1 && short[0].length < 3)) return false;
  let i = 0;
  const extras: string[] = [];
  for (const word of long) {
    if (i < short.length && word === short[i]) i += 1;
    else extras.push(word);
  }
  return i === short.length && extras.every((word) => EXTRA.has(word));
}

type RawCustomer = {
  name: string;
  detentions: number;
  paidDetentions: number;
  hours: number;
  billed: number;
  received: number;
};

export type DetentionCustomerClaimRow = {
  customer: string | null;
  customerEmail: string | null;
  status: string;
  detentionMins: number;
  amount: number | null;
  settledAmount: number | null;
};

function normCustomerEmail(value: string | null | undefined): string {
  const s = String(value || "").trim().toLowerCase();
  return s.includes("@") ? s : "";
}

function pickBetterName(a: string, b: string): string {
  if (!a || a === "Unknown") return b;
  if (!b || b === "Unknown") return a;
  return b.length > a.length ? b : a;
}

/** Resolve customer label on each claim (board names + bill-to email). */
function resolveCustomerNames(rows: DetentionCustomerClaimRow[]): string[] {
  const emailBest = new Map<string, string>();
  for (const r of rows) {
    const email = normCustomerEmail(r.customerEmail);
    const name = String(r.customer || "").trim();
    if (!email || !name) continue;
    emailBest.set(email, pickBetterName(emailBest.get(email) || "", name));
  }

  const names = rows.map((r) => {
    let name = String(r.customer || "").trim();
    const email = normCustomerEmail(r.customerEmail);
    if (!name && email) name = emailBest.get(email) || "";
    return name || "Unknown";
  });

  const emailResolved = new Map<string, string>();
  rows.forEach((r, i) => {
    const email = normCustomerEmail(r.customerEmail);
    if (!email) return;
    emailResolved.set(email, pickBetterName(emailResolved.get(email) || "", names[i]));
  });

  return rows.map((r, i) => {
    const email = normCustomerEmail(r.customerEmail);
    if (email && emailResolved.has(email)) return emailResolved.get(email)!;
    return names[i];
  });
}

function money(n: unknown): number {
  const v = Number(n || 0);
  return Number.isFinite(v) ? v : 0;
}

/** One row per approved (non-denied) claim, merged by customer name / email. */
export function rollupDetentionsByCustomer(
  rows: DetentionCustomerClaimRow[]
): DetentionPartyRow[] {
  const names = resolveCustomerNames(rows);
  const byName = new Map<string, RawCustomer>();

  rows.forEach((r, i) => {
    const name = names[i];
    const status = String(r.status || "");
    const amt = money(r.amount);
    const received =
      status === "Paid" ? money(r.settledAmount ?? r.amount) : 0;
    const prev = byName.get(name) || {
      name,
      detentions: 0,
      paidDetentions: 0,
      hours: 0,
      billed: 0,
      received: 0,
    };
    prev.detentions += 1;
    if (status === "Paid") prev.paidDetentions += 1;
    prev.hours += money(r.detentionMins) / 60;
    prev.billed += amt;
    prev.received += received;
    byName.set(name, prev);
  });

  const raw = [...byName.values()].map((r) => ({
    ...r,
    hours: Math.round(r.hours * 10) / 10,
    billed: Math.round(r.billed * 100) / 100,
    received: Math.round(r.received * 100) / 100,
  }));
  return mergeCustomerBilled(raw);
}

/** Combine the same customer when the saved name only differs by Inc, LLC, or Logistics. */
export function mergeCustomerBilled(rows: RawCustomer[]): DetentionPartyRow[] {
  const groups: { key: string; keys: string[]; rows: RawCustomer[] }[] = [];
  for (const row of rows) {
    const key = customerKey(row.name) || "unknown";
    const found = groups.find((g) =>
      g.keys.some((existing) => sameCustomer(existing, key))
    );
    if (found) {
      found.rows.push(row);
      found.keys.push(key);
    } else groups.push({ key, keys: [key], rows: [row] });
  }

  const merged = groups.map((g) => {
    const name = [...g.rows].sort(
      (a, b) => b.detentions - a.detentions || b.name.length - a.name.length
    )[0].name;
    const detentions = g.rows.reduce((n, r) => n + r.detentions, 0);
    const paidDetentions = g.rows.reduce((n, r) => n + r.paidDetentions, 0);
    const hours = Math.round(g.rows.reduce((n, r) => n + r.hours, 0) * 10) / 10;
    const billed = Math.round(g.rows.reduce((n, r) => n + r.billed, 0) * 100) / 100;
    const received =
      Math.round(g.rows.reduce((n, r) => n + r.received, 0) * 100) / 100;
    return {
      name,
      detentions,
      paidDetentions,
      hours,
      billed,
      received,
      rate: billed > 0 ? Math.round((received / billed) * 1000) / 10 : 0,
    };
  });

  const attention = [...merged]
    .map((row) => ({ name: row.name, gap: row.billed - row.received }))
    .filter((row) => row.gap > 0)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 3)
    .map((row) => row.name);

  return merged
    .map((row) => ({
      ...row,
      needsAttention: attention.includes(row.name),
    }))
    .sort((a, b) => b.billed - a.billed || a.name.localeCompare(b.name));
}
