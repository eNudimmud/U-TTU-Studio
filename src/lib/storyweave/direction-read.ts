// Whether an online StoryWeave message posts the artistic text read.
// A greeting or a question does not: same split as the intention classifier.

import { readsDirection, storyweaveFailure } from "./talk.ts";

/** One text read, or none. The caller posts nothing when this returns null. */
export async function runDirectionRead<T>(
  text: string,
  online: boolean,
  complete: () => Promise<T>,
): Promise<T | null> {
  if (!online || !readsDirection(text)) return null;
  try { return await complete(); } catch { return null; }
}

/**
 * A Router 422 (`invalid`, nothing billed). The screen says so. A billed bad
 * answer is a different case: the ledger already holds it.
 */
export function directionRefusal(read: { text?: string | null; code?: string | null; billed?: boolean } | null): string | null {
  if (!read || read.billed || read.text) return null;
  if (read.code !== "invalid") return null;
  return storyweaveFailure("direction", read.code);
}
