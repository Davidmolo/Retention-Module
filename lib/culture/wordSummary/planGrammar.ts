/** V16 §1.3 — grammatical "They …" tail for each theme label (after base meaning). */
export const PAGE3_THEY_TAIL: Record<string, string> = {
  "willing to take risks": "are willing to take risks",
  "holds firm convictions": "hold firm convictions",
  "keeps pushing until the goal is reached": "keep pushing until the goal is reached",
  "comfortable directing others": "are comfortable directing others",
  "confident and self-reliant": "are confident and self-reliant",
  "quick to spot and act on opportunity": "are quick to spot and act on opportunity",
  "warm and easy to like": "are warm and easy to like",
  "talkative and expressive": "are talkative and expressive",
  "enjoys being around groups of people": "enjoy being around groups of people",
  "playful and entertaining": "are playful and entertaining",
  "attentive to and supportive of others": "are attentive to and supportive of others",
  "relaxed and easygoing": "are relaxed and easygoing",
  "calm and even-tempered": "are calm and even-tempered",
  "patient and unhurried": "are patient and unhurried",
  "steady and predictable": "are steady and predictable",
  "accepting and modest": "are accepting and modest",
  "precise and exacting": "are precise and exacting",
  "thorough and careful": "are thorough and careful",
  "organized and orderly": "are organized and orderly",
  "respects rules and discipline": "respect rules and discipline",
  "prefers established, traditional ways": "prefer established, traditional ways",
  "careful about risk and resources": "are careful about risk and resources",
  "emotionally responsive": "are emotionally responsive",
  "their mood can change quickly": "notice their mood can change quickly and they respond strongly to emotions",
  "can feel uneasy or discouraged": "can feel uneasy or discouraged",
  "can feel unsettled when things are unclear": "can feel unsettled when things are unclear",
  "cares how others see them": "care how others see them",
  "can be doubtful or slow to commit": "can be doubtful or slow to commit",
  "focused on their own preferences": "are focused on their own preferences",
  "enjoys inventing and trying new ideas": "enjoy inventing and trying new ideas",
  "curious and perceptive": "are curious and perceptive",
  "quick and resourceful in solving problems": "are quick and resourceful in solving problems",
  "analytical and well informed": "are analytical and well informed",
};

export function page3TheyTail(theme: string): string {
  const mapped = PAGE3_THEY_TAIL[theme];
  if (mapped) return mapped;
  if (theme.startsWith("their ")) return `notice ${theme}`;
  if (/^(can |are )/.test(theme)) return theme;
  return `are ${theme}`;
}

export function joinPage3TheyTails(tails: string[]): string {
  if (!tails.length) return "";
  if (tails.length === 1) return `They ${tails[0]}.`;
  const [a, b] = tails;
  if (a.startsWith("are ") && b.startsWith("are ")) {
    return `They ${a.slice(4)} and ${b.slice(4)}.`;
  }
  return `They ${a} and ${b}.`;
}

/** V16 §1.5 — plan meanings Grok must not inherit broken grammar from. */
export function plannedMeaningGrammarErrors(meaning: string): string[] {
  const errors: string[] = [];
  const m = meaning.trim();
  if (/\.\./.test(m)) errors.push("double period");
  if (/\.\s+[a-z]/.test(m)) errors.push("lowercase after sentence end");
  if (/They are \w+s\b/.test(m)) errors.push(`"They are" before third-person verb: ${m.slice(0, 80)}`);
  if (/including being \w+s\b/.test(m)) errors.push(`"including being" before bad verb: ${m.slice(0, 80)}`);
  if (/including not use\b/.test(m)) errors.push("including not use");
  if (/including stick with\b/.test(m)) errors.push("including stick with");
  if (/including check with\b/.test(m)) errors.push("including check with");
  if (/being prefers\b/.test(m)) errors.push("being prefers");
  if (/being respects\b/.test(m)) errors.push("being respects");
  if (/They are their\b/.test(m)) errors.push("They are their");
  return errors;
}