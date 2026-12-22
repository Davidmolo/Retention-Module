/** Pattern-level traits copy aligned with Mantas redesign v2 (starting with reference Persuader). */
const PERSUADER_TRAITS: string[] = [
  "Confident and self-assured, this person approaches problems head-on and is willing to take calculated risks, accepting responsibility for how those risks turn out. When several paths are available, they see the options clearly and tend to choose decisively, without getting caught up in the finer details.",
  "Challenges energize them, and they are comfortable stepping into a position of authority when action is needed. They may find it difficult to thrive in an environment governed by rigid rules or close supervision. Although they are open to hearing other viewpoints, they hold firm convictions that others will find hard to change.",
  "This person prefers to start and complete tasks in quick succession. They enjoy variety, work well under pressure, and are comfortable with tight timelines. Being placed in a role that demands slow, methodical work is likely to frustrate them and may lead to restlessness or resistance. They perform best when priorities are clear, whether set for them or by them, and they enjoy solving a problem and then moving on to the next one.",
  "Personable and engaging, they communicate mainly through persuasion and broad concepts, though they can be specific when the situation calls for it. They like variety in their work, yet they can stay focused on repetitive tasks for short stretches without losing interest. They may appear cooperative in most situations, but they can act with greater speed and urgency when the work calls for it.",
  "They would rather hand off the completion of tasks to others, though they are capable of giving detail some limited attention. At times stubborn, they stay focused on their own priorities and may push back against anything that stands in the way. They prefer a flexible, loosely structured setting to one that is tightly organized.",
  "Their behavioral flexibility is moderate. They tend to gravitate toward roles that draw on their natural strengths, and they can step outside their usual style for brief periods. If they must keep up that adjustment for a long time, especially when several pressures are present at once, it is likely to wear on them.",
  "This person does not readily share their feelings and prefers to reason with their head rather than their heart. Keeping some emotional distance does not mean they are unaware of what is happening or of how others feel; rather, they set emotions aside so they can think more clearly.",
  "They are capable of imaginative thinking and are open to new ideas and approaches. This ability should be encouraged, as otherwise they may fall back on familiar or routine responses. Their ingenuity tends to grow with experience and education.",
  "Overall, this person is a generalist who may steer clear of detail by delegating it to others. Naturally decisive, they can come across as impulsive or fearless. Because finishing and closing out every detail is not a consistent priority for them, they benefit from working alongside someone with stronger follow-through.",
];

const BY_PATTERN_KEY: Record<string, string[]> = {
  persuader: PERSUADER_TRAITS,
};

export function redesignTraitsParagraphs(patternKey: string | null | undefined, patternLabel: string): string[] | null {
  const key = (patternKey ?? patternLabel).toLowerCase().replace(/\s+/g, "_");
  return BY_PATTERN_KEY[key] ?? null;
}