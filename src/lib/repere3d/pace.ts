// Split a long main-thread stretch so the browser can paint.
// A cancelled 3D load reports "idle". That is not "still loading".

/** Hand the thread back. scheduler.yield when the browser has it, otherwise a timer turn. */
export function yieldMain(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (typeof scheduler?.yield === "function") return scheduler.yield();
  return new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Yield once `budgetMs` has passed since the last yield.
 * Returns whether this call actually yielded.
 */
export async function pace(
  clock: { at: number },
  budgetMs = 40,
  now: () => number = () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
  wait: () => Promise<void> = yieldMain,
): Promise<boolean> {
  if (now() - clock.at < budgetMs) return false;
  await wait();
  clock.at = now();
  return true;
}

/** Ignore a cancelled load. Mapping "idle" back to "loading" leaves the overlay up. */
export function phaseFromLoad<T extends string>(state: T): T | null {
  if (state === "idle") return null;
  return state;
}
