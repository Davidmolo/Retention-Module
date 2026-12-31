/** V17 §1.3 — discomfort themes Grok must not negate. */
const DISCOMFORT_THEMES = new Set([
  "can feel unsettled when things are unclear",
  "feeling unsettled when things are unclear",
  "feels unsettled when things are unclear",
  "can feel uneasy or discouraged",
  "can be doubtful or slow to commit",
]);

const THEME_NEGATION: Record<string, RegExp> = {
  "can feel unsettled when things are unclear":
    /\b(without discomfort|handle uncertainty without|comfortable with (uncertainty|ambiguity)|at ease with (uncertainty|ambiguity)|not unsettled|no longer unsettled|without feeling unsettled)\b/i,
  "feeling unsettled when things are unclear":
    /\b(without discomfort|handle uncertainty without|comfortable with (uncertainty|ambiguity)|at ease with (uncertainty|ambiguity)|not unsettled|no longer unsettled|without feeling unsettled)\b/i,
  "feels unsettled when things are unclear":
    /\b(without discomfort|handle uncertainty without|comfortable with (uncertainty|ambiguity)|at ease with (uncertainty|ambiguity)|not unsettled|no longer unsettled|without feeling unsettled)\b/i,
  "can feel uneasy or discouraged":
    /\b(without unease|not uneasy|no longer uneasy|without discouragement|not discouraged)\b/i,
  "can be doubtful or slow to commit":
    /\b(without doubt|not doubtful|no longer doubtful|quick to commit when unsure)\b/i,
};

export function themeReversalErrors(text: string, themes: string[] | undefined): string[] {
  if (!themes?.length) return [];
  const errors: string[] = [];
  for (const theme of themes) {
    if (!DISCOMFORT_THEMES.has(theme)) continue;
    const re = THEME_NEGATION[theme];
    if (re?.test(text)) {
      errors.push(`Theme reversed: keep the meaning of '${theme}'.`);
    }
  }
  return errors;
}