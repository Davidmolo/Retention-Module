const GAP_MS = Math.max(500, Number(process.env.CULTURE_NARRATIVE_GAP_MS) || 2500);

let tail: Promise<void> = Promise.resolve();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** One Grok narrative at a time per app instance (avoids xAI rate limits on burst submits). */
export function enqueueNarrativeJob<T>(fn: () => Promise<T>): Promise<T> {
  const run = tail.then(() => fn());
  tail = run
    .then(() => delay(GAP_MS))
    .catch(() => delay(GAP_MS));
  return run;
}