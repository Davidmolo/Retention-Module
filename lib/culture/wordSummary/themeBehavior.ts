/** V20 §2.3 — theme id → behavior phrase used in plan meaning. */
export const THEME_BEHAVIOR: Record<string, string> = {
  "warm and easy to like": "puts people at ease quickly",
  "talkative and expressive": "talks openly and shows feeling when speaking",
  "playful and entertaining": "brings humor and energy to a group",
  "enjoys being around groups of people": "seeks out group work and group settings",
  "keeps pushing until the goal is reached": "stays with a task until it is finished",
  "willing to take risks": "takes on challenges without waiting for certainty",
  "holds firm convictions": "stands by a decision once it is made",
  "comfortable directing others": "is at ease telling others what to do",
  "calm and even-tempered": "stays calm when pressure rises",
  "relaxed and easygoing": "stays relaxed and does not rush",
  "patient and unhurried": "takes the time a task needs",
  "precise and exacting": "checks that every detail is exactly right",
  "thorough and careful": "checks work from start to finish",
  "organized and orderly": "keeps work organized and in order",
  "respects rules and discipline": "follows rules and set procedures",
  "prefers established, traditional ways": "prefers methods that have been used before",
  "careful about risk and resources": "weighs risks and uses resources carefully",
  "enjoys inventing and trying new ideas": "likes to invent and test new ideas",
  "curious and perceptive": "asks questions and notices what others miss",
  "quick and resourceful in solving problems": "finds a workable solution quickly",
  "analytical and well informed": "breaks a problem down and checks the facts",
  "can feel unsettled when things are unclear": "feels unsettled when things are unclear",
  "their mood can change quickly": "has moods that can change quickly",
  "feelings can shift quickly": "has moods that can change quickly",
  "cares how others see them": "cares how others see them",
  "confident and self-reliant": "relies on their own judgment and stays sure of their decisions",
  "quick to spot and act on opportunity": "spots an opening and acts on it quickly",
  "attentive to and supportive of others": "notices what others need and supports them",
  "steady and predictable": "keeps a steady, predictable approach",
  "accepting and modest": "accepts others and stays modest",
  "emotionally responsive": "responds with feeling when people are involved",
  "can feel uneasy or discouraged": "can feel uneasy or discouraged",
  "can be doubtful or slow to commit": "can be doubtful or slow to commit",
  "focused on their own preferences": "focuses on their own preferences",
};

const THEY_TAIL: Record<string, string> = {
  "puts people at ease quickly": "put people at ease quickly",
  "talks openly and shows feeling when speaking": "talk openly and show feeling when speaking",
  "brings humor and energy to a group": "bring humor and energy to a group",
  "seeks out group work and group settings": "seek out group work and group settings",
  "stays with a task until it is finished": "stay with a task until it is finished",
  "takes on challenges without waiting for certainty": "take on challenges without waiting for certainty",
  "stands by a decision once it is made": "stand by a decision once it is made",
  "is at ease telling others what to do": "are at ease telling others what to do",
  "stays calm when pressure rises": "stay calm when pressure rises",
  "stays relaxed and does not rush": "stay relaxed and do not rush",
  "takes the time a task needs": "take the time a task needs",
  "checks that every detail is exactly right": "check that every detail is exactly right",
  "checks work from start to finish": "check work from start to finish",
  "keeps work organized and in order": "keep work organized and in order",
  "follows rules and set procedures": "follow rules and set procedures",
  "prefers methods that have been used before": "prefer methods that have been used before",
  "weighs risks and uses resources carefully": "weigh risks and use resources carefully",
  "likes to invent and test new ideas": "like to invent and test new ideas",
  "asks questions and notices what others miss": "ask questions and notice what others miss",
  "finds a workable solution quickly": "find a workable solution quickly",
  "breaks a problem down and checks the facts": "break a problem down and check the facts",
  "feels unsettled when things are unclear": "feel unsettled when things are unclear",
  "has moods that can change quickly": "have moods that can change quickly",
  "cares how others see them": "care how others see them",
  "relies on their own judgment and stays sure of their decisions":
    "rely on their own judgment and stay sure of their decisions",
  "spots an opening and acts on it quickly": "spot an opening and act on it quickly",
  "notices what others need and supports them": "notice what others need and support them",
  "keeps a steady, predictable approach": "keep a steady, predictable approach",
  "accepts others and stays modest": "accept others and stay modest",
  "responds with feeling when people are involved": "respond with feeling when people are involved",
  "can feel uneasy or discouraged": "can feel uneasy or discouraged",
  "can be doubtful or slow to commit": "can be doubtful or slow to commit",
  "focuses on their own preferences": "focus on their own preferences",
};

const PAGE4_GERUND: Record<string, string> = {
  "puts people at ease quickly": "putting people at ease quickly",
  "talks openly and shows feeling when speaking": "talking openly and showing feeling when speaking",
  "brings humor and energy to a group": "bringing humor and energy to a group",
  "seeks out group work and group settings": "seeking out group work and group settings",
  "stays with a task until it is finished": "staying with a task until it is finished",
  "takes on challenges without waiting for certainty": "taking on challenges without waiting for certainty",
  "stands by a decision once it is made": "standing by a decision once it is made",
  "is at ease telling others what to do": "being at ease telling others what to do",
  "stays calm when pressure rises": "staying calm when pressure rises",
  "stays relaxed and does not rush": "staying relaxed and not rushing",
  "takes the time a task needs": "taking the time a task needs",
  "checks that every detail is exactly right": "checking that every detail is exactly right",
  "checks work from start to finish": "checking work from start to finish",
  "keeps work organized and in order": "keeping work organized and in order",
  "follows rules and set procedures": "following rules and set procedures",
  "prefers methods that have been used before": "preferring methods that have been used before",
  "weighs risks and uses resources carefully": "weighing risks and using resources carefully",
  "likes to invent and test new ideas": "liking to invent and test new ideas",
  "asks questions and notices what others miss": "asking questions and noticing what others miss",
  "finds a workable solution quickly": "finding a workable solution quickly",
  "breaks a problem down and checks the facts": "breaking a problem down and checking the facts",
  "feels unsettled when things are unclear": "feeling unsettled when things are unclear",
  "has moods that can change quickly": "having moods that can change quickly",
  "cares how others see them": "caring how others see them",
  "relies on their own judgment and stays sure of their decisions":
    "relying on their own judgment and staying sure of their decisions",
  "spots an opening and acts on it quickly": "spotting an opening and acting on it quickly",
  "notices what others need and supports them": "noticing what others need and supporting them",
  "keeps a steady, predictable approach": "keeping a steady, predictable approach",
  "accepts others and stays modest": "accepting others and staying modest",
  "responds with feeling when people are involved": "responding with feeling when people are involved",
  "can feel uneasy or discouraged": "feeling uneasy or discouraged",
  "can be doubtful or slow to commit": "being doubtful or slow to commit",
  "focuses on their own preferences": "focusing on their own preferences",
};

export function themeBehaviorPhrase(theme: string): string {
  return THEME_BEHAVIOR[theme] ?? theme;
}

export function themeTheyTail(theme: string): string {
  const phrase = themeBehaviorPhrase(theme);
  return THEY_TAIL[phrase] ?? phrase;
}

export function themePage4Gerund(theme: string): string {
  const phrase = themeBehaviorPhrase(theme);
  return PAGE4_GERUND[phrase] ?? phrase;
}

const GERUND_INFINITIVE: Record<string, string> = {
  putting: "put",
  talking: "talk",
  bringing: "bring",
  seeking: "seek",
  staying: "stay",
  taking: "take",
  standing: "stand",
  being: "be",
  checking: "check",
  keeping: "keep",
  following: "follow",
  preferring: "prefer",
  weighing: "weigh",
  liking: "like",
  asking: "ask",
  finding: "find",
  breaking: "break",
  feeling: "feel",
  having: "have",
  caring: "care",
  relying: "rely",
  spotting: "spot",
  noticing: "notice",
  accepting: "accept",
  responding: "respond",
  focusing: "focus",
};

/** V24 §2.3.1 — gerund after "and" becomes a "to" phrase. */
export function themePage4ToPhrase(theme: string): string {
  const gerund = themePage4Gerund(theme);
  if (/^liking to /i.test(gerund)) return gerund.replace(/^liking to /i, "to ");
  const [first, ...rest] = gerund.split(/\s+/);
  const inf = GERUND_INFINITIVE[first.toLowerCase()] ?? first.replace(/ing$/i, "");
  return `to ${inf}${rest.length ? ` ${rest.join(" ")}` : ""}`;
}
