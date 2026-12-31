import { fallbackJobBehaviorSummary } from "./fallbackJob";
import { fallbackTraitsSummary } from "./fallbackTraits";
import { fallbackTextForPlanParagraph, type NarrativePlan } from "./narrativePlan";
import type { NarrativeSummary, SummaryPayload } from "./types";

export type { NarrativeSummary };

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function sentences(text: string): string[] {
  return text.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
}

function shortenParagraph(text: string, max: number): string {
  const parts = sentences(text);
  while (parts.length > 2 && wordCount(parts.join(" ")) > max) parts.pop();
  return parts.join(" ");
}

function firstTwo(text: string): string {
  return text.trim().split(/\s+/).slice(0, 2).join(" ");
}

const THEY_VERB: Record<string, string> = {
  is: "are",
  does: "do",
  has: "have",
  feels: "feel",
  shows: "show",
  pays: "pay",
  follows: "follow",
  engages: "engage",
  balances: "balance",
  adapts: "adapt",
  prefers: "prefer",
  brings: "bring",
  appears: "appear",
  can: "can",
  may: "may",
  would: "would",
};

function startWithThey(text: string): string {
  if (!/^This person\b/.test(text)) return text;
  const rest = text.replace(/^This person\s+/, "");
  const verb = rest.split(/\s+/)[0] ?? "";
  const mapped = THEY_VERB[verb] ?? verb;
  let out = `They ${mapped}${rest.slice(verb.length)}`;
  const stop = out.search(/[.!?]/);
  const head = stop >= 0 ? out.slice(0, stop) : out;
  const tail = stop >= 0 ? out.slice(stop) : "";
  return (
    head.replace(
      /\b(and|or) (likes|pays|prefers|shows|feels|follows|values|wants|needs|takes|makes|keeps|finds)\b/g,
      (_, conj: string, v: string) => `${conj} ${v.slice(0, -1)}`,
    ) + tail
  );
}

function varyOpenings(paras: string[]): string[] {
  const seen = new Map<string, number>();
  return paras.map((para) => {
    let text = para;
    let key = firstTwo(text);
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    if (n > 2 && /^This person\b/.test(text)) text = startWithThey(text);
    else if (n > 2 && /^They are\b/.test(text)) text = text.replace(/^They are\b/, "This person is");
    key = firstTwo(text);
    seen.set(key, Math.max(seen.get(key) ?? 0, 1));
    return text;
  });
}

/** V22 §4 — readable fallback: full overall sentences, shorter long paragraphs, varied openings. */
export function polishFallbackSummary(summary: NarrativeSummary): NarrativeSummary {
  const polishPage = (paras: string[], autonomyMax: number) =>
    varyOpenings(
      paras.map((p, i) => shortenParagraph(p, i === 0 ? autonomyMax : 70)),
    );
  return {
    traitsSummary: polishPage(summary.traitsSummary, 60),
    jobBehaviorSummary: polishPage(summary.jobBehaviorSummary, 70),
  };
}

export function fallbackSummary(p: SummaryPayload): NarrativeSummary {
  return polishFallbackSummary({
    traitsSummary: fallbackTraitsSummary(p),
    jobBehaviorSummary: fallbackJobBehaviorSummary(p),
  });
}

/** V19 §3 — plan-aligned fallback so Page 3/4 counts and the overall paragraph stay intact. */
export function fallbackSummaryForPlan(plan: NarrativePlan, payload: SummaryPayload): NarrativeSummary {
  return polishFallbackSummary({
    traitsSummary: plan.traitsSummary.map((p) =>
      fallbackTextForPlanParagraph(p, payload, "traitsSummary"),
    ),
    jobBehaviorSummary: plan.jobBehaviorSummary.map((p) =>
      fallbackTextForPlanParagraph(p, payload, "jobBehaviorSummary"),
    ),
  });
}
