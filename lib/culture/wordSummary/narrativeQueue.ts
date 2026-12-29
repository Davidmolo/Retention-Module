const GAP_MS = Math.max(500, Number(process.env.CULTURE_NARRATIVE_GAP_MS) || 2500);
const MAX_CONCURRENT = Math.min(5, Math.max(1, Number(process.env.CULTURE_NARRATIVE_CONCURRENCY) || 3));

let active = 0;
const waitQueue: Array<() => void> = [];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquire(): Promise<void> {
  if (active < MAX_CONCURRENT) {
    active += 1;
    return;
  }
  await new Promise<void>((resolve) => waitQueue.push(resolve));
  active += 1;
}

function release(): void {
  active -= 1;
  const next = waitQueue.shift();
  if (next) next();
}

/** Queue Grok narrative jobs; at most N concurrent with a gap between completions (V11 §2.6). */
export function enqueueNarrativeJob<T>(fn: () => Promise<T>): Promise<T> {
  const run = (async () => {
    await acquire();
    try {
      return await fn();
    } finally {
      await delay(GAP_MS);
      release();
    }
  })();
  return run;
}