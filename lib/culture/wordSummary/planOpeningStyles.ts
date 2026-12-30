/** V14 §5.2 — rotate opening hints so Grok does not start every paragraph the same way. */
const STYLES = [
  'Start with "This person."',
  'Start with "They."',
  'Start with "Their."',
  "Start with the behavior, such as \"Reserved and task-focused, they...\"",
  'Start with a situation, such as "When making decisions, they..."',
] as const;

export function openingHintForIndex(index: number): string {
  return STYLES[index % STYLES.length];
}